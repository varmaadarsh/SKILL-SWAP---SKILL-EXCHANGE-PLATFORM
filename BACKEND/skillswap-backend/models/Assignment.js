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

const testCaseSchema = new mongoose.Schema(
  {
    input: { type: String, default: "" },
    expectedOutput: { type: String, required: true },
    isSample: { type: Boolean, default: false },
    explanation: { type: String, default: "" },
  },
  { _id: true }
)

const assignmentSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    moduleId: { type: mongoose.Schema.Types.ObjectId, default: null },
    topicTitle: { type: String, default: "", trim: true },
    mentor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    assignedLearners: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // empty = all enrolled
    title: { type: String, required: true, trim: true, maxlength: 160 },
    question: { type: String, default: "", trim: true, maxlength: 4000 },
    description: { type: String, default: "", trim: true, maxlength: 3000 },
    instructions: { type: String, default: "", trim: true, maxlength: 5000 },
    dueDate: { type: Date, default: null, index: true },
    maxMarks: { type: Number, default: 100, min: 1, max: 1000 },
    // New types: notes, video, code ("document" kept only for legacy reads)
    allowedFormats: {
      type: [{ type: String, enum: ["notes", "document", "video", "code"] }],
      default: ["notes"],
    },
    allowMultipleFiles: { type: Boolean, default: true },
    referenceFiles: [fileRefSchema],
    codeConfig: {
      problemStatement: { type: String, default: "", maxlength: 10000 },
      inputFormat: { type: String, default: "", maxlength: 2000 },
      outputFormat: { type: String, default: "", maxlength: 2000 },
      constraints: [{ type: String, trim: true, maxlength: 400 }],
      examples: [
        {
          input: { type: String, default: "" },
          output: { type: String, default: "" },
          explanation: { type: String, default: "" },
        },
      ],
      supportedLanguages: {
        type: [String],
        default: ["c", "cpp", "java", "python", "javascript"],
      },
      starterCodes: [{ language: String, code: String }],
      testCases: [testCaseSchema],
      mode: { type: String, enum: ["stdio", "function"], default: "stdio" },
      timeLimitSeconds: { type: Number, default: 2, min: 1, max: 15 },
      memoryLimitMb: { type: Number, default: 256, min: 32, max: 1024 },
      referenceSolution: { type: String, default: "" },
      referenceLanguage: { type: String, default: "python" },
      testCasesValidated: { type: Boolean, default: false },
    },
    isRequired: { type: Boolean, default: true },
  },
  { timestamps: true }
)

const Assignment = mongoose.model("Assignment", assignmentSchema)

export default Assignment
