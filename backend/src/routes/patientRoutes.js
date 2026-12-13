import express from "express";
import mongoose from "mongoose";
import Appointment from "../models/Appointment.js";
import AssignedPlan from "../models/AssignedPlan.js";
import DailyLog from "../models/DailyLog.js";
import DailyCheckIn from "../models/DailyCheckIn.js";
import User from "../models/User.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = express.Router();

router.get("/", requireAuth, requireRole("doctor"), async (req, res, next) => {
  try {
    const patients = await User.find({ role: "patient" }).select("name").sort({ name: 1 });
    const patientIds = patients.map((patient) => patient._id);
    const plans = await AssignedPlan.find({
      patientId: { $in: patientIds },
      startDate: { $lte: new Date() },
      endDate: { $gte: new Date() }
    })
      .sort({ createdAt: -1 })
      .populate("templateId", "title specialty instructions tasks");
    const checkInGroups = await DailyCheckIn.aggregate([
      { $match: { patientId: { $in: patientIds } } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: "$patientId",
          checkIns: {
            $push: {
              _id: "$_id",
              date: "$date",
              status: "$status",
              notes: "$notes"
            }
          }
        }
      },
      { $project: { checkIns: { $slice: ["$checkIns", 5] } } }
    ]);

    const latestPlans = new Map();
    for (const plan of plans) {
      const patientId = String(plan.patientId);
      if (!latestPlans.has(patientId)) latestPlans.set(patientId, plan);
    }
    const checkInsByPatient = new Map(
      checkInGroups.map((group) => [String(group._id), group.checkIns])
    );

    res.json(patients.map((patient) => {
      const plan = latestPlans.get(String(patient._id));
      return {
        id: String(patient._id),
        name: patient.name,
        diagnosis: plan?.templateId?.specialty || "General Clinical Care",
        checkIns: (checkInsByPatient.get(String(patient._id)) || []).map((checkIn) => ({
          id: String(checkIn._id),
          date: checkIn.date,
          status: checkIn.status,
          notes: checkIn.notes
        })),
        activePlan: plan
          ? {
              id: String(plan._id),
              title: plan.templateId?.title || "Treatment plan",
              instructions: plan.templateId?.instructions || "",
              adherence: 0,
              tasks: plan.templateId?.tasks || []
            }
          : null
      };
    }));
  } catch (error) {
    next(error);
  }
});

router.get(
  "/me/history",
  requireAuth,
  requireRole("patient"),
  async (req, res, next) => {
    try {
      const [appointments, plans, completedLogs, checkIns] = await Promise.all([
        Appointment.find({ patientId: req.userId })
          .populate("doctorId", "name")
          .sort({ date: -1, time: -1 }),
        AssignedPlan.find({ patientId: req.userId })
          .populate("doctorId", "name")
          .populate("templateId", "title specialty instructions tasks")
          .sort({ createdAt: -1 }),
        DailyLog.find({ patientId: req.userId, done: true }).sort({ date: -1 }),
        DailyCheckIn.find({ patientId: req.userId }).sort({ date: -1 })
      ]);

      const records = [
        ...appointments.map((appointment) => ({
          id: String(appointment._id),
          type: "Visit",
          title: appointment.reason,
          provider: appointment.doctorId?.name || "CareTracker",
          summary: `${appointment.department} appointment`,
          details: `Appointment status: ${appointment.status}`,
          date: appointment.date
        })),
        ...plans.map((plan) => ({
          id: String(plan._id),
          type: "Prescription",
          title: plan.templateId?.title || "Treatment plan",
          provider: plan.doctorId?.name || "CareTracker doctor",
          summary: (plan.templateId?.tasks || []).join("; "),
          details: plan.templateId?.specialty || "Assigned treatment plan",
          date: plan.startDate.toISOString().slice(0, 10)
        })),
        ...completedLogs.map((log) => ({
          id: String(log._id),
          type: "Visit",
          title: log.task,
          provider: "CareTracker",
          summary: "Daily care task completed.",
          details: "Recorded in your treatment checklist.",
          date: log.date
        })),
        ...checkIns.map((checkIn) => ({
          id: String(checkIn._id),
          type: "Visit",
          title: "Daily treatment check-in",
          provider: "CareTracker",
          summary: checkIn.notes,
          details: checkIn.status,
          date: checkIn.date
        }))
      ];

      records.sort((a, b) => b.date.localeCompare(a.date));
      res.json(records);
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/:id/history",
  requireAuth,
  requireRole("doctor"),
  async (req, res, next) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ message: "Invalid patient ID" });
      }

      const patient = await User.findOne({ _id: req.params.id, role: "patient" }).select("_id");
      if (!patient) return res.status(404).json({ message: "Patient not found" });

      const [appointments, plans, completedLogs, checkIns] = await Promise.all([
        Appointment.find({ patientId: patient._id })
          .populate("doctorId", "name")
          .sort({ date: -1, time: -1 }),
        AssignedPlan.find({ patientId: patient._id })
          .populate("doctorId", "name")
          .populate("templateId", "title specialty instructions tasks")
          .sort({ createdAt: -1 }),
        DailyLog.find({ patientId: patient._id, done: true }).sort({ date: -1 }),
        DailyCheckIn.find({ patientId: patient._id }).sort({ date: -1 })
      ]);

      const records = [
        ...appointments.map((appointment) => ({
          id: String(appointment._id),
          type: "Appointment",
          date: appointment.date,
          reason: appointment.reason,
          notes: `${appointment.department} with ${appointment.doctorId?.name || "doctor"}`,
          status: appointment.status
        })),
        ...plans.map((plan) => ({
          id: String(plan._id),
          type: "Treatment Plan",
          date: plan.startDate.toISOString().slice(0, 10),
          reason: plan.templateId?.title || "Treatment plan",
          notes: (plan.templateId?.tasks || []).join("; "),
          status: plan.endDate >= new Date() ? "Active" : "Completed"
        })),
        ...completedLogs.map((log) => ({
          id: String(log._id),
          type: "Completed Care Task",
          date: log.date,
          reason: log.task,
          notes: "Daily care checklist task completed.",
          status: "Completed"
        })),
        ...checkIns.map((checkIn) => ({
          id: String(checkIn._id),
          type: "Daily Check-in",
          date: checkIn.date,
          reason: "Daily treatment check-in",
          notes: `${checkIn.status}: ${checkIn.notes}`,
          status: "Recorded"
        }))
      ];

      records.sort((a, b) => b.date.localeCompare(a.date));
      res.json(records);
    } catch (error) {
      next(error);
    }
  }
);

export default router;
