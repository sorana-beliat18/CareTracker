import express from "express";
import mongoose from "mongoose";
import PlanTemplate from "../models/PlanTemplate.js";
import AssignedPlan from "../models/AssignedPlan.js";
import DailyLog from "../models/DailyLog.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { createNotification } from "../utils/notificationHelper.js";

const router = express.Router();

// POST /api/templates (Doctor)
router.post("/templates", requireAuth, requireRole("doctor"), async (req, res, next) => {
  try {
    const { title, specialty, tasks } = req.body;
    if (!title || !Array.isArray(tasks) || tasks.length === 0) {
      return res.status(400).json({ message: "Title and at least one task are required" });
    }

    const template = await PlanTemplate.create({
      doctorId: req.userId,
      title,
      specialty,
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
    const template = await PlanTemplate.findById(templateId);
    if (!template) {
      return res.status(404).json({ message: "Template not found" });
    }

    const start = new Date(startDate || Date.now());
    const end = new Date(start);
    end.setDate(start.getDate() + Number(days) - 1);

    const assignedPlan = await AssignedPlan.create({
      patientId,
      doctorId: req.userId,
      templateId,
      startDate: start,
      endDate: end
    });

    // Generează automat checklist-ul zilnic (daily_logs)
    const logsToInsert = [];
    for (let i = 0; i < Number(days); i++) {
      const current = new Date(start);
      current.setDate(start.getDate() + i);
      const dateStr = current.toISOString().split("T")[0];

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
    await DailyLog.insertMany(logsToInsert);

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
    const stats = await DailyLog.aggregate([
      { $match: { planId } },
      {
        $group: {
          _id: { $isoWeek: { $dateFromString: { dateString: "$date" } } },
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
      { $sort: { week: 1 } }
    ]);

    res.json(stats);
  } catch (error) {
    next(error);
  }
});

export default router;