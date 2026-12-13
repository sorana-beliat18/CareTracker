import mongoose from "mongoose";

const dailyCheckInSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    status: {
      type: String,
      enum: ["On Track", "Mild Side Effects", "Need Advice"],
      required: true
    },
    notes: { type: String, required: true, trim: true, maxlength: 2000 }
  },
  { timestamps: true }
);

dailyCheckInSchema.index({ patientId: 1, date: -1 });

export default mongoose.model("DailyCheckIn", dailyCheckInSchema);
