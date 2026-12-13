import express from "express";
import mongoose from "mongoose";
import PlanTemplate from "../models/PlanTemplate.js";
import AssignedPlan from "../models/AssignedPlan.js";
import DailyLog from "../models/DailyLog.js";
import User from "../models/User.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { createNotification } from "../utils/notificationHelper.js";

const router = express.Router();

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// POST /api/templates (Doctor)
router.post("/templates", requireAuth, requireRole("doctor"), async (req, res, next) => {
  try {
    const { title, specialty, instructions, tasks } = req.body;
    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 120 ||
      (specialty !== undefined && (typeof specialty !== "string" || specialty.trim().length > 100)) ||
      (instructions !== undefined && (typeof instructions !== "string" || instructions.trim().length > 2000)) ||
      !Array.isArray(tasks) ||
      tasks.length === 0 ||
      tasks.length > 50 ||
      tasks.some((task) => typeof task !== "string" || !task.trim() || task.trim().length > 500)
    ) {
      return res.status(400).json({ message: "Title and at least one task are required" });
    }

    const template = await PlanTemplate.create({
      doctorId: req.userId,
      title,
      specialty,
      instructions,
      tasks
    });
    res.status(201).json(template);
  } catch (error) {
    next(error);
  }
});

// GET /api/templates (Doctor)
router.get("/templates", requireAuth, requireRole("doctor"), async (req, res, next) => {
  try {
    const templates = await PlanTemplate.find({ doctorId: req.userId }).sort({ createdAt: -1 });
    res.json(templates);
  } catch (error) {
    next(error);
  }
});

// POST /api/plans/assign (Doctor)
router.post("/plans/assign", requireAuth, requireRole("doctor"), async (req, res, next) => {
  try {
    const { patientId, templateId, startDate, days = 7 } = req.body;
    const duration = Number(days);
    if (
      !mongoose.Types.ObjectId.isValid(patientId || "") ||
      !mongoose.Types.ObjectId.isValid(templateId || "") ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > 365
    ) {
      return res.status(400).json({ message: "A valid patient, template, and duration between 1 and 365 days are required" });
    }

    const startDateValue = startDate || new Date().toISOString().slice(0, 10);
    if (!isValidDate(startDateValue)) {
      return res.status(400).json({ message: "Start date must be a valid YYYY-MM-DD date" });
    }

    const [patient, template] = await Promise.all([
      User.findOne({ _id: patientId, role: "patient" }).select("_id"),
      PlanTemplate.findOne({ _id: templateId, doctorId: req.userId })
    ]);
    if (!patient) return res.status(404).json({ message: "Patient not found" });
    if (!template) {
      return res.status(404).json({ message: "Template not found or unavailable" });
    }

    const start = new Date(`${startDateValue}T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCDate(start.getUTCDate() + duration - 1);

    const session = await mongoose.startSession();
    let assignedPlan;
    try {
      await session.withTransaction(async () => {
        [assignedPlan] = await AssignedPlan.create([{
          patientId,
          doctorId: req.userId,
          templateId,
          startDate: start,
          endDate: end
        }], { session });
        const logsToInsert = [];
        for (let i = 0; i < duration; i++) {
          const current = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
          const dateStr = current.toISOString().slice(0, 10);
          for (const task of template.tasks) {
            logsToInsert.push({
              planId: assignedPlan._id,
              patientId,
              date: dateStr,
              task,
              done: false
            });
          }
        }
        await DailyLog.insertMany(logsToInsert, { session });
      });
    } finally {
      await session.endSession();
    }

    await createNotification(
      patientId,
      `Your doctor assigned you a new treatment plan: ${template.title}`
    );

    res.status(201).json(assignedPlan);
  } catch (error) {
    next(error);
  }
});

// GET /api/logs/today (Patient)
router.get("/logs/today", requireAuth, requireRole("patient"), async (req, res, next) => {
  try {
    const today = new Date().toISOString().split("T")[0];
    const logs = await DailyLog.find({ patientId: req.userId, date: today });
    res.json(logs);
  } catch (error) {
    next(error);
  }
});

router.get("/plans/mine", requireAuth, requireRole("patient"), async (req, res, next) => {
  try {
    const plans = await AssignedPlan.find({ patientId: req.userId })
      .sort({ startDate: -1 })
      .populate("doctorId", "name")
      .populate("templateId", "title specialty instructions tasks");

    res.json(plans.map((plan) => ({
      id: String(plan._id),
      title: plan.templateId?.title || "Treatment plan",
      specialty: plan.templateId?.specialty || "General",
      instructions: plan.templateId?.instructions || "",
      doctor: plan.doctorId?.name || "Your doctor",
      startDate: plan.startDate.toISOString().slice(0, 10),
      endDate: plan.endDate.toISOString().slice(0, 10),
      tasks: plan.templateId?.tasks || []
    })));
  } catch (error) {
    next(error);
  }
});

// PATCH /api/logs/:id/toggle (Patient)
router.patch("/logs/:id/toggle", requireAuth, requireRole("patient"), async (req, res, next) => {
  try {
    const log = await DailyLog.findOne({ _id: req.params.id, patientId: req.userId });
    if (!log) {
      return res.status(404).json({ message: "Daily task not found" });
    }

    log.done = !log.done;
    await log.save();
    res.json(log);
  } catch (error) {
    next(error);
  }
});

// GET /api/plans/:id/adherence (Doctor & Patient)
router.get("/plans/:id/adherence", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid plan ID" });
    }

    const planId = new mongoose.Types.ObjectId(req.params.id);
    const plan = await AssignedPlan.findById(planId).select("doctorId patientId");
    if (!plan) return res.status(404).json({ message: "Treatment plan not found" });
    if (
      String(plan.doctorId) !== String(req.userId) &&
      String(plan.patientId) !== String(req.userId)
    ) {
      return res.status(403).json({ message: "You do not have permission to view this plan" });
    }

    const stats = await DailyLog.aggregate([
      { $match: { planId } },
      {
        $group: {
          _id: {
            year: { $isoWeekYear: { $dateFromString: { dateString: "$date" } } },
            week: { $isoWeek: { $dateFromString: { dateString: "$date" } } }
          },
          totalTasks: { $sum: 1 },
          completedTasks: { $sum: { $cond: ["$done", 1, 0] } }
        }
      },
      {
        $project: {
          _id: 0,
          week: "$_id",
          totalTasks: 1,
          completedTasks: 1,
          adherencePercentage: {
            $round: [{ $multiply: [{ $divide: ["$completedTasks", "$totalTasks"] }, 100] }, 1]
          }
        }
      },
      { $sort: { "week.year": 1, "week.week": 1 } }
    ]);

    res.json(stats);
  } catch (error) {
    next(error);
  }
});

export default router;