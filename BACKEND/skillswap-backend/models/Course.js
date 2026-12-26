import mongoose from "mongoose"

const topicSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, default: "", trim: true, maxlength: 500 },
    durationMinutes: { type: Number, default: 45, min: 5, max: 600 },
    order: { type: Number, default: 0 },
  },
  { _id: true }
)

const moduleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, default: "", trim: true, maxlength: 800 },
    learningOutcomes: [{ type: String, trim: true, maxlength: 200 }],
    plannedClasses: { type: Number, default: 1, min: 1, max: 100 },
    estimatedDurationMinutes: { type: Number, default: 60, min: 10 },
    durationDays: { type: Number, default: 7, min: 1, max: 365 },
    order: { type: Number, default: 0 },
    topics: [topicSchema],
  },
  { _id: true }
)

const classPlanSchema = new mongoose.Schema(
  {
    sessionNumber: { type: Number, required: true },
    topic: { type: String, required: true, trim: true, maxlength: 160 },
    durationMinutes: { type: Number, default: 60, min: 15, max: 300 },
    teachingMethod: { type: String, default: "Interactive live session", trim: true, maxlength: 120 },
  },
  { _id: true }
)

const courseSchema = new mongoose.Schema(
  {
    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    skill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Skill",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Course title is required"],
      trim: true,
      maxlength: 140,
    },
    shortDescription: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 5000,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
      index: true,
    },
    level: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
      index: true,
    },
    thumbnail: {
      type: String,
      default: "",
      trim: true,
    },
    prerequisites: [{ type: String, trim: true, maxlength: 200 }],
    objectives: [{ type: String, trim: true, maxlength: 250 }],
    outcomes: [{ type: String, trim: true, maxlength: 250 }],
    skillsGained: [{ type: String, trim: true, maxlength: 100 }],

    learningModel: {
      type: String,
      enum: ["one_way", "mutual", "both"],
      default: "both",
    },
    exchangeExpectation: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },

    durationWeeks: { type: Number, default: 4, min: 1, max: 52 },
    plannedLiveClasses: { type: Number, default: 4, min: 1, max: 200 },
    classDurationMinutes: { type: Number, default: 60, min: 15, max: 300 },
    expectedSchedule: { type: String, default: "", trim: true, maxlength: 200 },
    teachingMethod: { type: String, default: "Live 1:1 sessions & hands-on practice", trim: true, maxlength: 200 },

    modules: [moduleSchema],
    classPlan: [classPlanSchema],

    completionRules: {
      requireAllAssignments: { type: Boolean, default: false },
      requireAllModules: { type: Boolean, default: true },
    },

    status: {
      type: String,
      enum: ["draft", "published", "unpublished", "suspended", "archived"],
      default: "draft",
      index: true,
    },
    suspensionReason: { type: String, default: "", trim: true },
    version: { type: Number, default: 1 },
    enrolledCount: { type: Number, default: 0 },
    averageRating: { type: Number, default: null },
    ratingCount: { type: Number, default: 0 },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true }
)

courseSchema.index({ title: "text", shortDescription: "text", description: "text", category: "text" })

const Course = mongoose.model("Course", courseSchema)

export default Course
