import mongoose from "mongoose"

const certificateSchema = new mongoose.Schema(
  {
    certificateCode: { type: String, required: true, unique: true, index: true },
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    mentor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    enrollment: { type: mongoose.Schema.Types.ObjectId, ref: "Enrollment", required: true, unique: true },
    learnerName: { type: String, required: true },
    mentorName: { type: String, required: true },
    courseTitle: { type: String, required: true },
    issuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
)

const Certificate = mongoose.model("Certificate", certificateSchema)

export default Certificate
