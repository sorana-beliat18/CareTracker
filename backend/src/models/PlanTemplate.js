import mongoose from "mongoose";

const planTemplateSchema = new mongoose.Schema(
  {
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true },
    specialty: { type: String, default: "General", trim: true },
    tasks: [{ type: String, required: true, trim: true }]
  },
  { timestamps: true }
);

export default mongoose.model("PlanTemplate", planTemplateSchema);