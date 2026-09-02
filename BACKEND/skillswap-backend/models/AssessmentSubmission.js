import mongoose from "mongoose"

// ---------------------------------------------------------------------------
// Assessment Submission Model
// Stores learner's attempt on a CodingAssessment, individual question solutions,
// score, evaluation results, and overall pass/fail status.
// ---------------------------------------------------------------------------

const questionSubmissionSchema = new mongoose.Schema(
  {
    question: { type: mongoose.Schema.Types.ObjectId, ref: "CodingQuestion", required: true },
    code:     { type: String, default: "" },
    language: { type: String, default: "javascript" },
    verdict:  { type: String, default: "Pending" }, // Accepted | Wrong Answer | Compilation Error | Runtime Error | TLE
    score:    { type: Number, default: 0 },
    passedCount: { type: Number, default: 0 },
    totalCount:  { type: Number, default: 0 },
    runtime:     { type: Number, default: null }, // ms
    memory:      { type: Number, default: null }, // KB
    testResults: [
      {
        isSample:       Boolean,
        passed:         Boolean,
        actualOutput:   String,
        compileOutput:  String,
        stderr:         String,
        verdict:        String,
      },
    ],
  },
  { _id: true }
)

const assessmentSubmissionSchema = new mongoose.Schema(
  {
    assessment: { type: mongoose.Schema.Types.ObjectId, ref: "CodingAssessment", required: true, index: true },
    learner:    { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

    questionSubmissions: [questionSubmissionSchema],

    totalScore: { type: Number, default: 0 },
    maxScore:   { type: Number, default: 100 },
    passed:     { type: Boolean, default: false },

    startedAt:   { type: Date, default: Date.now },
    submittedAt: { type: Date, default: null },
    status:      { type: String, enum: ["in_progress", "submitted", "evaluated"], default: "in_progress" },
  },
  { timestamps: true }
)

const AssessmentSubmission = mongoose.model("AssessmentSubmission", assessmentSubmissionSchema)

export default AssessmentSubmission
