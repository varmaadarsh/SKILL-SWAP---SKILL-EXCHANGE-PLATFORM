import mongoose from "mongoose"

const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    targetType: {
      type: String,
      enum: ["user", "course", "certificate", "live_class", "assignment", "other"],
      required: true,
    },
    targetId: { type: mongoose.Schema.Types.ObjectId, default: null },
    reason: {
      type: String,
      enum: [
        "fake_certificate",
        "misleading_course",
        "inappropriate_behaviour",
        "harassment",
        "live_class_misconduct",
        "assignment_dispute",
        "suspicious_activity",
        "other",
      ],
      required: true,
    },
    details: { type: String, required: true, trim: true, maxlength: 2000 },
    evidenceUrls: [{ type: String, trim: true }],
    status: {
      type: String,
      enum: ["open", "investigating", "resolved", "dismissed"],
      default: "open",
      index: true,
    },
    adminNotes: { type: String, default: "", trim: true, maxlength: 2000 },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
)

const Report = mongoose.model("Report", reportSchema)

export default Report
