import mongoose from "mongoose"

// ---------------------------------------------------------------------------
// Coding Assessment Model
// Created automatically when mentor selects AI-generated questions.
// ---------------------------------------------------------------------------

const codingAssessmentSchema = new mongoose.Schema(
  {
    mentor:      { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    skill:       { type: mongoose.Schema.Types.ObjectId, ref: "Skill", required: true },
    title:       { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, default: "", trim: true },

    difficulty:  { type: String, enum: ["easy", "medium", "hard"], default: "easy" },
    durationMinutes: { type: Number, required: true, min: 5, max: 300 },
    passingMarks:    { type: Number, required: true, default: 60 },
    totalMarks:      { type: Number, default: 100 },

    deadline:    { type: Date, default: null },
    allowedLanguages: [{ type: String, default: ["javascript", "python", "cpp", "java"] }],

    questions: [{ type: mongoose.Schema.Types.ObjectId, ref: "CodingQuestion" }],

    // Learners assigned (or empty array if open to all enrolled learners)
    assignedLearners: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    status: {
      type: String,
      enum: ["draft", "published", "closed"],
      default: "published",
    },
  },
  { timestamps: true }
)

const CodingAssessment = mongoose.model("CodingAssessment", codingAssessmentSchema)

export default CodingAssessment
