import mongoose from "mongoose";

const queueEntrySchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["waiting", "in_progress", "completed"],
      default: "waiting"
    },
    joinedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

queueEntrySchema.index({ status: 1, joinedAt: 1 });

export default mongoose.model("QueueEntry", queueEntrySchema);