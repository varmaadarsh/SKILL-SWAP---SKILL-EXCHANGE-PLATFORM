import mongoose from "mongoose"
import bcrypt from "bcryptjs"

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "Username is required"],
      trim: true,
      minlength: 3,
      maxlength: 30,
      unique: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Enter a valid email address"],
    },
    // Not required at the schema level because Google-auth users never set one,
    // and local users only set it after email verification (complete-signup step).
    password: {
      type: String,
      select: false, // never return password by default
    },
    googleId: {
      type: String,
      default: null,
    },
    avatar: {
      type: String,
      default: null,
    },
    fullName: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },
    role: {
      type: String,
      enum: ["learner", "mentor", "admin"],
      default: "learner",
      index: true,
    },
    accountStatus: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
      index: true,
    },
    suspendedReason: {
      type: String,
      default: "",
      trim: true,
    },
    suspendedAt: {
      type: Date,
      default: null,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    acceptedTermsAt: {
      type: Date,
      default: null,
    },
    // --- Phase A: profile fields ---
    bio: {
      type: String,
      default: "",
      maxlength: [280, "Bio can't be longer than 280 characters"],
      trim: true,
    },
    location: {
      type: String,
      default: "",
      trim: true,
    },
    timezone: {
      type: String,
      default: "",
      trim: true,
    },
    education: {
      type: String,
      default: "",
      trim: true,
      maxlength: [300, "Education can't be longer than 300 characters"],
    },
    teachingInterests: {
      type: String,
      default: "",
      trim: true,
      maxlength: [400, "Teaching interests can't be longer than 400 characters"],
    },
    learningInterests: [{ type: String, trim: true, maxlength: 60 }],
    knownSkills: [{ type: String, trim: true, maxlength: 60 }],
    wantedSkillNames: [{ type: String, trim: true, maxlength: 60 }],
    experience: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Experience can't be longer than 500 characters"],
    },
    achievements: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Achievements can't be longer than 500 characters"],
    },
    skillsAttained: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Skills Attained can't be longer than 500 characters"],
    },
    savedCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: "Course" }],
    recentlyViewedCourses: [
      {
        course: { type: mongoose.Schema.Types.ObjectId, ref: "Course" },
        viewedAt: { type: Date, default: Date.now },
      },
    ],
    notificationPrefs: {
      email: { type: Boolean, default: true },
      bookings: { type: Boolean, default: true },
      classes: { type: Boolean, default: true },
      assignments: { type: Boolean, default: true },
      chat: { type: Boolean, default: true },
      announcements: { type: Boolean, default: true },
    },
    // Kept in sync by skillController.js whenever a skill is added/removed
    skillsOffered: [{ type: mongoose.Schema.Types.ObjectId, ref: "Skill" }],
    skillsWanted: [{ type: mongoose.Schema.Types.ObjectId, ref: "Skill" }],
    isVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: {
      type: String,
      select: false,
    },
    emailVerificationExpires: {
      type: Date,
      select: false,
    },
    signupCompletionToken: {
      type: String,
      select: false,
    },
    signupCompletionExpires: {
      type: Date,
      select: false,
    },
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
    },
  },
  { timestamps: true }
)

// Hash password before saving, only if it was modified
userSchema.pre("save", async function () {
  if (!this.isModified("password") || !this.password) return
  const salt = await bcrypt.genSalt(10)
  this.password = await bcrypt.hash(this.password, salt)
})

userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false
  return bcrypt.compare(enteredPassword, this.password)
}

userSchema.methods.toSafeObject = function () {
  return {
    id: this._id,
    username: this.username,
    fullName: this.fullName || this.username,
    email: this.email,
    role: this.role || "learner",
    accountStatus: this.accountStatus || "active",
    avatar: this.avatar,
    bio: this.bio,
    location: this.location,
    timezone: this.timezone,
    education: this.education,
    teachingInterests: this.teachingInterests,
    learningInterests: this.learningInterests || [],
    knownSkills: this.knownSkills || [],
    wantedSkillNames: this.wantedSkillNames || [],
    experience: this.experience,
    achievements: this.achievements,
    skillsAttained: this.skillsAttained,
    savedCourses: this.savedCourses || [],
    notificationPrefs: this.notificationPrefs,
    isVerified: this.isVerified,
    hasPassword: Boolean(this.password),
    createdAt: this.createdAt,
  }
}

const User = mongoose.model("User", userSchema)

export default User