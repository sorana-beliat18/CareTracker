import mongoose from "mongoose";

const planTemplateSchema = new mongoose.Schema(
  {
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    specialty: { type: String, default: "General", trim: true, maxlength: 100 },
    instructions: { type: String, default: "", trim: true, maxlength: 2000 },
    tasks: [{ type: String, required: true, trim: true, maxlength: 500 }]
  },
  { timestamps: true }
);

export default mongoose.model("PlanTemplate", planTemplateSchema);