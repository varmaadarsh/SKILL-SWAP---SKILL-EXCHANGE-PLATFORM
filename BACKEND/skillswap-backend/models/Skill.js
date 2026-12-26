import mongoose from "mongoose"

const skillSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // "teach" = this user can teach this skill (shows up in Explore Skills)
    // "learn" = this user wants to learn this skill (their personal learning list)
    type: {
      type: String,
      enum: ["teach", "learn"],
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Skill title is required"],
      trim: true,
      maxlength: 60,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      maxlength: 40,
      index: true,
    },
    level: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    // --- Course details (set by the mentor when adding a "teach" skill) ---
    // How long the whole course runs and how often - shown on the skill
    // detail page so a learner knows the commitment before enrolling.
    durationWeeks: {
      type: Number,
      min: 1,
      default: null,
    },
    daysPerWeek: {
      type: Number,
      min: 1,
      max: 7,
      default: null,
    },
    totalClasses: {
      type: Number,
      min: 1,
      default: null,
    },
    // The mentor's full curriculum, in order. Shown as a table on the skill
    // detail page, right above the Enroll button.
    syllabus: [
      {
        week: { type: Number, required: true },
        topic: { type: String, required: true, trim: true, maxlength: 120 },
        description: { type: String, trim: true, maxlength: 300, default: "" },
      },
    ],
    // --- Phase C: Skill Verification (Trust Layer) ---
    // Only ever meaningful for "teach" skills - a "learn" skill has nothing to verify.

    // Step 1 of the verification flow: decides which path (coding test vs
    // proof+quiz+peer review) the teacher goes through. Null until they choose.
    skillType: {
      type: String,
      enum: ["technical", "non-technical", null],
      default: null,
    },

    verificationStatus: {
      type: String,
      enum: ["unverified", "pending", "verified", "rejected"],
      default: "unverified",
    },

    // The level actually granted after verification. Can be lower than the
    // claimed `level` above (e.g. claimed "advanced", only proved "intermediate").
    verifiedLevel: {
      type: String,
      enum: ["beginner", "intermediate", "advanced", null],
      default: null,
    },

    // Blocks retries after a failed attempt, per the cooldown rule.
    cooldownUntil: {
      type: Date,
      default: null,
    },

    // --- Technical path: sandboxed coding test ---
    codeTest: {
      lastScore: { type: Number, default: null }, // 0-100
      lastLevel: { type: String, default: null }, // level the last attempt was taken at
      lastPassed: { type: Boolean, default: null },
      startedAt: { type: Date, default: null }, // when the current in-progress attempt began
      attempts: [
        {
          level: String,
          score: Number,
          passed: Boolean,
          verifiedLevel: { type: String, default: null },
          submittedAt: { type: Date, default: Date.now },
        },
      ],
    },

    // --- Non-technical path: proof-of-work + optional quiz + peer review ---
    proof: {
      type: {
        type: String,
        enum: ["video", "audio", "image", "document", null],
        default: null,
      },
      url: { type: String, default: "", trim: true },
      submittedAt: { type: Date, default: null },
    },
    quiz: {
      score: { type: Number, default: null },
      passed: { type: Boolean, default: null },
      submittedAt: { type: Date, default: null },
      // The AI-generated MCQ set currently in progress, INCLUDING the
      // correct answer for each question - this is the server-side answer
      // key used to grade submitKnowledgeQuiz, so it must never be sent to
      // the client as-is. getKnowledgeQuiz strips correctIndex before
      // responding; getVerificationMeta omits this field entirely. Cleared
      // out once graded - a retry generates a fresh set.
      questions: [
        {
          question: { type: String, trim: true },
          options: [{ type: String, trim: true }],
          correctIndex: { type: Number },
        },
      ],
    },
    reviewsNeeded: {
      type: Number,
      default: 2,
    },
    peerReviews: [
      {
        reviewer: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        decision: { type: String, enum: ["approve", "reject"] },
        level: { type: String, enum: ["beginner", "intermediate", "advanced"] },
        comment: { type: String, default: "", trim: true, maxlength: 400 },
        createdAt: { type: Date, default: Date.now },
      },
    ],

    // Legacy fields kept for backward compatibility with any old data / clients.
    proofUrl: { type: String, default: "", trim: true },
    proofType: { type: String, enum: ["video", "document", "quiz", null], default: null },
    quizScore: { type: Number, default: null },

    // --- Master Spec: Full Per-Skill Mentor Verification Pipeline ---
    certificate: {
      url: { type: String, default: "", trim: true },
      originalName: { type: String, default: "" },
      mimeType: { type: String, default: "" },
      fileSize: { type: Number, default: 0 },
      storage: { type: String, enum: ["cloudinary", "local", null], default: null },
      uploadedAt: { type: Date, default: null },
    },
    aiAnalysis: {
      status: {
        type: String,
        enum: ["not_run", "processing", "verification_successful", "verification_failed", "manual_review_required"],
        default: "not_run",
      },
      holderName: { type: String, default: "" },
      certificateTitle: { type: String, default: "" },
      issuingOrganization: { type: String, default: "" },
      relevantSkill: { type: String, default: "" },
      issueDate: { type: String, default: "" },
      expiryDate: { type: String, default: "" },
      readability: { type: String, default: "" },
      inconsistencies: [{ type: String }],
      confidence: { type: Number, default: null },
      summary: { type: String, default: "" },
      disclaimer: {
        type: String,
        default: "AI-assisted document analysis is NOT definitive proof of authenticity. Human admin review is required.",
      },
      provider: { type: String, default: "" },
      analyzedAt: { type: Date, default: null },
    },
    demoVideo: {
      url: { type: String, default: "", trim: true },
      originalName: { type: String, default: "" },
      mimeType: { type: String, default: "" },
      fileSize: { type: Number, default: 0 },
      storage: { type: String, enum: ["cloudinary", "local", null], default: null },
      isPublic: { type: Boolean, default: false },
      uploadedAt: { type: Date, default: null },
    },
    adminReviews: [
      {
        reviewer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        decision: { type: String, enum: ["approve", "reject", "needs_info"], required: true },
        approvedLevel: { type: String, enum: ["beginner", "intermediate", "advanced", null], default: null },
        comment: { type: String, default: "", trim: true, maxlength: 1000 },
        reviewedAt: { type: Date, default: Date.now },
      },
    ],
    approvalState: {
      type: String,
      enum: ["draft", "pending", "needs_info", "approved", "rejected"],
      default: "draft",
      index: true,
    },
    verificationSubmittedAt: { type: Date, default: null },
  },
  { timestamps: true }
)

// Powers the search box on Explore Skills (title/category/description)
skillSchema.index({ title: "text", category: "text", description: "text" })

const Skill = mongoose.model("Skill", skillSchema)

export default Skill
