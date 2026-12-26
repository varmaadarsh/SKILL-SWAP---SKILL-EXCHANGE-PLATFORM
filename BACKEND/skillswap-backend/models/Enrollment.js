import mongoose from "mongoose"

const enrollmentSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    mentor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    bookingRequest: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", default: null },
    learningModel: { type: String, enum: ["one_way", "mutual"], default: "one_way" },
    offeredSkill: { type: String, default: "", trim: true, maxlength: 120 },
    status: { type: String, enum: ["active", "completed", "dropped"], default: "active", index: true },
    completedTopics: [{ type: mongoose.Schema.Types.ObjectId }],
    completedModules: [{ type: mongoose.Schema.Types.ObjectId }],
    progressPct: { type: Number, default: 0, min: 0, max: 100 },
    startedAt: { type: Date, default: Date.now },
    expectedCompletionDate: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
)

enrollmentSchema.index({ course: 1, learner: 1 }, { unique: true })

const Enrollment = mongoose.model("Enrollment", enrollmentSchema)

export default Enrollment
