import mongoose from "mongoose"

const attendanceSchema = new mongoose.Schema(
  {
    liveClass: { type: mongoose.Schema.Types.ObjectId, ref: "LiveClass", required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: {
      type: String,
      enum: ["present", "absent", "late", "excused"],
      default: "absent",
    },
    joinedAt: { type: Date, default: null },
    leftAt: { type: Date, default: null },
    durationMinutes: { type: Number, default: 0, min: 0 },
    notes: { type: String, default: "", trim: true, maxlength: 300 },
    markedManuallyBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
)

attendanceSchema.index({ liveClass: 1, learner: 1 }, { unique: true })

const Attendance = mongoose.model("Attendance", attendanceSchema)

export default Attendance
