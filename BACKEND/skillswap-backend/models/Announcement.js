import mongoose from "mongoose"

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    audience: { type: String, enum: ["all", "learners", "mentors"], default: "all" },
    priority: { type: String, enum: ["info", "important", "maintenance"], default: "info" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
)

const Announcement = mongoose.model("Announcement", announcementSchema)

export default Announcement
