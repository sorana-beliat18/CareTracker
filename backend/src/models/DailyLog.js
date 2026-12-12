import mongoose from "mongoose";

const dailyLogSchema = new mongoose.Schema(
  {
    planId: { type: mongoose.Schema.Types.ObjectId, ref: "AssignedPlan", required: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // format YYYY-MM-DD
    task: { type: String, required: true },
    done: { type: Boolean, default: false }
  },
  { timestamps: true }
);

dailyLogSchema.index({ planId: 1, date: 1 });

export default mongoose.model("DailyLog", dailyLogSchema);