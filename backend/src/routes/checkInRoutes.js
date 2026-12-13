import express from "express";
import mongoose from "mongoose";
import DailyCheckIn from "../models/DailyCheckIn.js";
import User from "../models/User.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = express.Router();
const CHECK_IN_STATUSES = ["On Track", "Mild Side Effects", "Need Advice"];

router.use(requireAuth);

router.get("/", requireRole("patient", "doctor"), async (req, res, next) => {
  try {
    let patientId = req.userId;
    if (req.user.role === "doctor") {
      patientId = req.query.patientId;
      if (!mongoose.Types.ObjectId.isValid(patientId || "")) {
        return res.status(400).json({ message: "A valid patient ID is required" });
      }
      const patient = await User.findOne({ _id: patientId, role: "patient" }).select("_id");
      if (!patient) return res.status(404).json({ message: "Patient not found" });
    } else if (req.query.patientId && String(req.query.patientId) !== String(req.userId)) {
      return res.status(403).json({ message: "You can only view your own check-ins" });
    }

    const checkIns = await DailyCheckIn.find({ patientId })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(checkIns);
  } catch (error) {
    next(error);
  }
});

router.post("/", requireRole("patient"), async (req, res, next) => {
  try {
    const { status, notes } = req.body;
    if (
      !CHECK_IN_STATUSES.includes(status) ||
      typeof notes !== "string" ||
      !notes.trim() ||
      notes.trim().length > 2000
    ) {
      return res.status(400).json({ message: "A valid status and notes are required" });
    }

    const checkIn = await DailyCheckIn.create({
      patientId: req.userId,
      date: new Date().toISOString().slice(0, 10),
      status,
      notes: notes.trim()
    });
    res.status(201).json(checkIn);
  } catch (error) {
    next(error);
  }
});

export default router;
