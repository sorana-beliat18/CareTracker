import express from "express";
import mongoose from "mongoose";
import Appointment from "../models/Appointment.js";
import User from "../models/User.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = express.Router();
const APPOINTMENT_STATUSES = ["Waiting", "Confirmed", "Completed", "Cancelled"];
const TIME_PATTERN = /^(0?[1-9]|1[0-2]):[0-5]\d (AM|PM)$/;

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function formatAppointment(appointment) {
  return {
    id: String(appointment._id),
    patientId: String(appointment.patientId?._id || appointment.patientId),
    patient: appointment.patientId?.name || "",
    doctorId: String(appointment.doctorId?._id || appointment.doctorId),
    doctor: appointment.doctorId?.name || "",
    department: appointment.department,
    date: appointment.date,
    time: appointment.time,
    reason: `${appointment.department}: ${appointment.reason}`,
    status: appointment.status
  };
}

router.get("/doctors", requireAuth, async (req, res, next) => {
  try {
    const doctors = await User.find({ role: "doctor" }).select("name").sort({ name: 1 });
    res.json(doctors.map((doctor) => ({ id: String(doctor._id), name: doctor.name })));
  } catch (error) {
    next(error);
  }
});

router.get(
  "/appointments",
  requireAuth,
  requireRole("patient", "doctor", "receptionist"),
  async (req, res, next) => {
    try {
      const filter = {};
      if (req.user.role === "patient") filter.patientId = req.userId;
      if (req.user.role === "doctor") filter.doctorId = req.userId;
      if (APPOINTMENT_STATUSES.includes(req.query.status)) filter.status = req.query.status;

      const appointments = await Appointment.find(filter)
        .populate("patientId", "name")
        .populate("doctorId", "name")
        .sort({ date: 1, time: 1 });
      res.json(appointments.map(formatAppointment));
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/appointments",
  requireAuth,
  requireRole("patient"),
  async (req, res, next) => {
    try {
      const { doctorId, department, date, time, reason } = req.body;
      if (
        !mongoose.Types.ObjectId.isValid(doctorId || "") ||
        typeof department !== "string" ||
        !department.trim() ||
        department.trim().length > 100 ||
        !isValidDate(date) ||
        date < new Date().toISOString().slice(0, 10) ||
        !TIME_PATTERN.test(time || "") ||
        typeof reason !== "string" ||
        !reason.trim() ||
        reason.trim().length > 500
      ) {
        return res.status(400).json({ message: "A valid doctor, department, date, time, and reason are required" });
      }

      const doctor = await User.findOne({ _id: doctorId, role: "doctor" }).select("_id");
      if (!doctor) return res.status(404).json({ message: "Doctor not found" });

      const appointment = await Appointment.create({
        patientId: req.userId,
        doctorId,
        department,
        date,
        time,
        reason
      });
      await appointment.populate([
        { path: "patientId", select: "name" },
        { path: "doctorId", select: "name" }
      ]);

      res.status(201).json(formatAppointment(appointment));
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/appointments/:id/status",
  requireAuth,
  requireRole("doctor", "receptionist"),
  async (req, res, next) => {
    try {
      const { status } = req.body;
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ message: "Invalid appointment ID" });
      }
      if (!APPOINTMENT_STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid appointment status" });
      }

      const filter = { _id: req.params.id };
      if (req.user.role === "doctor") filter.doctorId = req.userId;
      const appointment = await Appointment.findOneAndUpdate(
        filter,
        { status },
        { new: true, runValidators: true }
      )
        .populate("patientId", "name")
        .populate("doctorId", "name");

      if (!appointment) return res.status(404).json({ message: "Appointment not found" });
      res.json(formatAppointment(appointment));
    } catch (error) {
      next(error);
    }
  }
);

export default router;
