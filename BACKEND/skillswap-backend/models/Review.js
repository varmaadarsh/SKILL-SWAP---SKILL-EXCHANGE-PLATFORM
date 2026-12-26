import mongoose from "mongoose"

const reviewSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    enrollment: { type: mongoose.Schema.Types.ObjectId, ref: "Enrollment", required: true },
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    mentor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "", trim: true, maxlength: 1500 },
    suggestions: { type: String, default: "", trim: true, maxlength: 800 },
    mentorReply: { type: String, default: "", trim: true, maxlength: 1000 },
    mentorRepliedAt: { type: Date, default: null },
  },
  { timestamps: true }
)

reviewSchema.index({ enrollment: 1, learner: 1 }, { unique: true })

const Review = mongoose.model("Review", reviewSchema)

export default Review
