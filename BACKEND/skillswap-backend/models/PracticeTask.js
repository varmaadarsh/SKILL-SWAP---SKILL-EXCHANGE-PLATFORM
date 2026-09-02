import mongoose from "mongoose"

// ---------------------------------------------------------------------------
// Phase C → Online Judge upgrade
// PracticeTask now supports multi-language judge-based assessment (LeetCode-style)
// in addition to the original code/submission task types.
// ---------------------------------------------------------------------------

const testCaseSchema = new mongoose.Schema(
  {
    input:          { type: String, required: true },  // raw stdin string
    expectedOutput: { type: String, required: true },  // raw expected stdout
    isSample:       { type: Boolean, default: false }, // visible to learner
    explanation:    { type: String, default: "" },     // shown only for sample cases
  },
  { _id: true }
)

const starterCodeSchema = new mongoose.Schema(
  {
    language: { type: String, required: true }, // "python", "javascript", etc.
    code:     { type: String, default: "" },
  },
  { _id: false }
)

const practiceTaskSchema = new mongoose.Schema(
  {
    mentor:  { type: mongoose.Schema.Types.ObjectId, ref: "User",    required: true, index: true },
    learner: { type: mongoose.Schema.Types.ObjectId, ref: "User",    required: true, index: true },
    skill:   { type: mongoose.Schema.Types.ObjectId, ref: "Skill",   required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", default: null },

    title:        { type: String, required: true, trim: true, maxlength: 120 },
    instructions: { type: String, required: true, trim: true, maxlength: 8000 },

    taskType: { type: String, enum: ["code", "submission"], required: true },

    // Provenance of a code task's question - purely informational (shown as
    // a small badge to the mentor while composing), doesn't affect grading.
    source: { type: String, enum: ["manual", "ai"], default: "manual" },

    // ── Judge / difficulty metadata ───────────────────────────────────────
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "easy",
    },
    tags: [{ type: String, trim: true, maxlength: 40 }],

    // Constraints / format description shown to learner
    constraints:   { type: String, default: "", trim: true, maxlength: 2000 },
    inputFormat:   { type: String, default: "", trim: true, maxlength: 1000 },
    outputFormat:  { type: String, default: "", trim: true, maxlength: 1000 },
    hints:         [{ type: String, trim: true, maxlength: 500 }],
    editorial:     { type: String, default: "", trim: true, maxlength: 5000 },

    // ── Grading ───────────────────────────────────────────────────────────
    totalMarks:   { type: Number, default: 100, min: 1 },
    timeLimit:    { type: Number, default: 2,   min: 1,  max: 15 },    // seconds
    memoryLimit:  { type: Number, default: 256, min: 32, max: 512 },   // MB

    // ── Language support ──────────────────────────────────────────────────
    // Which languages the learner can submit in.
    supportedLanguages: {
      type: [String],
      default: ["javascript", "python", "cpp", "java"],
    },
    // Per-language starter code shown in the editor when the lang is selected.
    starterCodes: [starterCodeSchema],

    // ── Test cases ────────────────────────────────────────────────────────
    // Both sample (visible) and hidden live together; the controller filters
    // before sending to the frontend so hidden ones never reach the client.
    testCases: [testCaseSchema],

    // Legacy field kept for backward compat with original single-lang tasks
    language:    { type: String, default: "javascript" },
    starterCode: { type: String, default: "" },

    dueDate: { type: Date, default: null },

    status: {
      type: String,
      enum: ["assigned", "submitted", "approved", "changes_requested"],
      default: "assigned",
    },
  },
  { timestamps: true }
)

const PracticeTask = mongoose.model("PracticeTask", practiceTaskSchema)

export default PracticeTask
