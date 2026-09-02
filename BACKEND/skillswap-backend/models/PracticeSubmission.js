import mongoose from "mongoose"

// ---------------------------------------------------------------------------
// Online Judge upgrade — PracticeSubmission now stores Judge0-backed verdicts,
// runtime, memory, language, and attempt numbers for full submission history.
// ---------------------------------------------------------------------------
const practiceSubmissionSchema = new mongoose.Schema(
  {
    task:    { type: mongoose.Schema.Types.ObjectId, ref: "PracticeTask", required: true, index: true },
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "User",         required: true, index: true },

    // ── Code task fields ──────────────────────────────────────────────────
    code:     { type: String, default: "" },
    language: { type: String, default: "javascript" },

    // Judge0 verdict — one of:
    // Accepted | Wrong Answer | Compilation Error | Runtime Error |
    // Time Limit Exceeded | Memory Limit Exceeded | Internal Error
    verdict:  { type: String, default: null },

    // Per-test-case results (hidden test expectedOutput stripped before sending to learner)
    testResults: [
      {
        isSample:       Boolean,
        passed:         Boolean,
        input:          String,  // only shown to learner for sample cases
        expectedOutput: String,  // only shown to learner for sample cases
        actualOutput:   String,  // only shown for sample cases / accepted
        compileOutput:  String,
        stderr:         String,
        runtime:        Number,  // ms
        memory:         Number,  // KB
        verdict:        String,
        error:          { type: String, default: null },
      },
    ],

    score:       { type: Number, default: null },   // 0-100 or 0-totalMarks
    allPassed:   { type: Boolean, default: null },
    passedCount: { type: Number, default: 0 },
    totalCount:  { type: Number, default: 0 },

    // Aggregate runtime/memory across test cases
    runtime: { type: Number, default: null }, // ms (max across cases)
    memory:  { type: Number, default: null }, // KB (max across cases)

    // Attempt tracking
    attemptNumber: { type: Number, default: 1 },

    // ── Submission task fields ────────────────────────────────────────────
    proofUrl: { type: String, default: "", trim: true },

    // ── Mentor review ─────────────────────────────────────────────────────
    mentorDecision: {
      type:    String,
      enum:    ["pending", "approved", "changes_requested"],
      default: "pending",
    },
    mentorFeedback: { type: String, default: "", trim: true, maxlength: 1000 },
  },
  { timestamps: true }
)

const PracticeSubmission = mongoose.model("PracticeSubmission", practiceSubmissionSchema)

export default PracticeSubmission
