import mongoose from "mongoose"

const fileRefSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    originalName: { type: String, default: "" },
    mimeType: { type: String, default: "" },
    fileSize: { type: Number, default: 0 },
    storage: { type: String, enum: ["cloudinary", "local", "link"], default: "local" },
  },
  { _id: true }
)

const evaluationEntrySchema = new mongoose.Schema(
  {
    marks: { type: Number, default: null },
    status: {
      type: String,
      enum: ["under_review", "approved", "rejected", "resubmission_required"],
      required: true,
    },
    comments: { type: String, default: "", trim: true, maxlength: 2000 },
    suggestions: { type: String, default: "", trim: true, maxlength: 2000 },
    resubmissionInstructions: { type: String, default: "", trim: true, maxlength: 1000 },
    evaluatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    evaluatedAt: { type: Date, default: Date.now },
  },
  { _id: true }
)

const assignmentSubmissionSchema = new mongoose.Schema(
  {
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: "Assignment", required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    attemptNumber: { type: Number, default: 1 },
    format: { type: String, enum: ["notes", "video", "document", "code", "assessment"], required: true },
    textNote: { type: String, default: "", trim: true, maxlength: 2000 },

    // Video / Document uploads
    files: [fileRefSchema],

    // Code submission
    code: { type: String, default: "" },
    language: { type: String, default: "javascript" },
    repoUrl: { type: String, default: "", trim: true },
    judgeVerdict: { type: String, default: null },
    judgePassedCount: { type: Number, default: 0 },
    judgeTotalCount: { type: Number, default: 0 },
    judgeResults: [
      {
        isSample: Boolean,
        passed: Boolean,
        actualOutput: String,
        verdict: String,
        error: String,
      },
    ],

    // Online assessment submission
    assessmentAnswers: [
      {
        questionId: { type: mongoose.Schema.Types.ObjectId },
        selectedIndices: [{ type: Number }],
        code: { type: String, default: "" },
        language: { type: String, default: "javascript" },
        autoMarks: { type: Number, default: 0 },
        maxMarks: { type: Number, default: 0 },
        correct: { type: Boolean, default: false },
      },
    ],
    autoScore: { type: Number, default: null },

    // Current evaluation snapshot
    status: {
      type: String,
      enum: ["submitted", "under_review", "approved", "rejected", "resubmission_required"],
      default: "submitted",
      index: true,
    },
    marksObtained: { type: Number, default: null },
    mentorComments: { type: String, default: "", trim: true, maxlength: 2000 },
    improvementSuggestions: { type: String, default: "", trim: true, maxlength: 2000 },
    resubmissionInstructions: { type: String, default: "", trim: true, maxlength: 1000 },
    evaluatedAt: { type: Date, default: null },
    evaluatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    evaluationHistory: [evaluationEntrySchema],
  },
  { timestamps: true }
)

const AssignmentSubmission = mongoose.model("AssignmentSubmission", assignmentSubmissionSchema)

export default AssignmentSubmission
