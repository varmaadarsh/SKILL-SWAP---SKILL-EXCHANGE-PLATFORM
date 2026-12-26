import mongoose from "mongoose"

const liveClassSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    moduleId: { type: mongoose.Schema.Types.ObjectId, default: null },
    mentor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    learners: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    title: { type: String, required: true, trim: true, maxlength: 160 },
    topic: { type: String, default: "", trim: true, maxlength: 200 },
    description: { type: String, default: "", trim: true, maxlength: 1000 },
    scheduledDate: { type: Date, required: true, index: true },
    startTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "startTime must be HH:MM"],
    },
    durationMinutes: { type: Number, default: 60, min: 15, max: 300 },
    status: {
      type: String,
      enum: ["upcoming", "ongoing", "completed", "missed", "cancelled"],
      default: "upcoming",
      index: true,
    },
    recordingUrl: { type: String, default: "", trim: true },
    notes: { type: String, default: "" },
    chatLog: [
      {
        sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        text: { type: String, maxlength: 1000 },
        sentAt: { type: Date, default: Date.now },
      },
    ],
    board: [
      {
        points: [{ x: Number, y: Number }],
        color: { type: String, default: "#0B3D3D" },
        width: { type: Number, default: 3 },
        tool: { type: String, enum: ["pen", "eraser"], default: "pen" },
      },
    ],
    liveStartedAt: { type: Date, default: null },
    liveEndedAt: { type: Date, default: null },
  },
  { timestamps: true }
)

const LiveClass = mongoose.model("LiveClass", liveClassSchema)

export default LiveClass
