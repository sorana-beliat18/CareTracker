import express from "express";
import QueueEntry from "../models/QueueEntry.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { createNotification } from "../utils/notificationHelper.js";

const router = express.Router();
const DEFAULT_AVG_MINUTES = 15;

// Calculează media duratei consultațiilor anterioare (sau 15 min default)
async function getAverageMinutes() {
  const completed = await QueueEntry.find({
    status: "completed",
    completedAt: { $ne: null }
  })
    .sort({ completedAt: -1 })
    .limit(20);

  if (completed.length === 0) return DEFAULT_AVG_MINUTES;

  const totalMinutes = completed.reduce((sum, entry) => {
    const diff = (new Date(entry.completedAt) - new Date(entry.joinedAt)) / 60000;
    return sum + Math.max(diff, 1);
  }, 0);

  return Math.round(totalMinutes / completed.length) || DEFAULT_AVG_MINUTES;
}

// GET /api/queue/live
router.get(
  "/live",
  requireAuth,
  requireRole("patient", "doctor", "receptionist"),
  async (req, res, next) => {
    try {
      const activeQueue = await QueueEntry.find({
        status: { $in: ["in_progress", "waiting"] }
      }).sort({ joinedAt: 1 });
      const isStaff = req.user.role !== "patient";
      if (isStaff) await QueueEntry.populate(activeQueue, { path: "patientId", select: "name" });

      const avgMinutes = await getAverageMinutes();
      const waitingList = activeQueue.filter((entry) => entry.status === "waiting");
      const hasCurrentConsultation = activeQueue.some((entry) => entry.status === "in_progress");

      const visibleQueue = isStaff
        ? activeQueue
        : activeQueue.filter((entry) => String(entry.patientId) === String(req.userId));
      const queue = visibleQueue.map((entry) => {
        const waitIndex = waitingList.findIndex((waiting) => waiting._id.equals(entry._id));
        const position = entry.status === "in_progress" ? 0 : waitIndex + 1;
        const aheadIncludingCurrent = waitIndex + (hasCurrentConsultation ? 1 : 0);
        return {
          ...entry.toObject(),
          isMine: String(entry.patientId?._id || entry.patientId) === String(req.userId),
          position,
          estimatedWaitMinutes: entry.status === "in_progress" ? 0 : aheadIncludingCurrent * avgMinutes
        };
      });

      res.json({
        totalWaiting: waitingList.length,
        averageConsultationMinutes: avgMinutes,
        currentlyInProgress: hasCurrentConsultation,
        queue
      });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/queue/join (Patient)
router.post("/join", requireAuth, requireRole("patient"), async (req, res, next) => {
  try {
    const existing = await QueueEntry.findOne({
      patientId: req.userId,
      status: { $in: ["waiting", "in_progress"] }
    });
    if (existing) {
      return res.status(400).json({ message: "You are already in the queue" });
    }

    const entry = await QueueEntry.create({
      patientId: req.userId,
      status: "waiting",
      joinedAt: new Date()
    });

    res.status(201).json(entry);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/queue/leave (Patient)
router.delete("/leave", requireAuth, requireRole("patient"), async (req, res, next) => {
  try {
    const deleted = await QueueEntry.findOneAndDelete({
      patientId: req.userId,
      status: "waiting"
    });
    if (!deleted) {
      return res.status(404).json({ message: "No active waiting entry found" });
    }
    res.json({ message: "Removed from queue" });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/queue/next (Receptionist)
router.patch("/next", requireAuth, requireRole("receptionist"), async (req, res, next) => {
  try {
    // 1. Marchează pacientul curent ca finalizat
    await QueueEntry.findOneAndUpdate(
      { status: "in_progress" },
      { status: "completed", completedAt: new Date() }
    );

    // 2. Cheamă următorul pacient în cabinet
    const currentPatient = await QueueEntry.findOneAndUpdate(
      { status: "waiting" },
      { status: "in_progress" },
      { sort: { joinedAt: 1 }, new: true }
    ).populate("patientId", "name email");

    // 3. Notifică pacientul care a ajuns acum pe poziția #1 în așteptare
    const nextInLine = await QueueEntry.findOne({ status: "waiting" }).sort({ joinedAt: 1 });
    if (nextInLine) {
      await createNotification(
        nextInLine.patientId,
        "You are now #1 in the queue! Please get ready for your consultation."
      );
    }

    res.json({ message: "Queue advanced", currentPatient });
  } catch (error) {
    next(error);
  }
});

export default router;