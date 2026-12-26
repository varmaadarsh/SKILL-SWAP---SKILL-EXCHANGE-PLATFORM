import mongoose from "mongoose"

const bookingSchema = new mongoose.Schema(
  {
    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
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
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null,
      index: true,
    },
    learningModel: {
      type: String,
      enum: ["one_way", "mutual"],
      default: "one_way",
    },
    offeredSkill: {
      type: String,
      default: "",
      trim: true,
      maxlength: 120,
    },
    // pending    - learner sent an enrollment request, mentor hasn't responded
    // accepted   - mentor accepted the request; learner still needs to pick a slot
    // confirmed  - learner picked a date/time from the mentor's availability
    // declined / completed / cancelled - terminal states
    status: {
      type: String,
      enum: ["pending", "accepted", "confirmed", "declined", "completed", "cancelled"],
      default: "pending",
      index: true,
    },
    // Not set until the booking reaches "confirmed" - the learner schedules
    // a specific date/time (from the mentor's weekly Availability) only
    // after the mentor has accepted the enrollment request.
    scheduledDate: {
      type: Date,
      default: null,
    },
    scheduledTime: {
      type: String,
      default: null,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "scheduledTime must be in HH:MM 24-hour format"],
    },
    learnerNote: {
      type: String,
      trim: true,
      maxlength: 400,
      default: "",
    },
    mentorResponse: {
      type: String,
      trim: true,
      maxlength: 400,
      default: "",
    },
    // Placeholder for Phase F (Live Session Core) - shared notes persist here
    // so they survive even if both participants leave and rejoin the session
    notes: {
      type: String,
      default: "",
    },
    // --- Phase F: Live Session Core ---
    liveStartedAt: { type: Date, default: null }, // first time anyone joined the live room
    liveEndedAt: { type: Date, default: null }, // when "End Session" was hit (mirrors status -> completed)
    chatLog: [
      {
        sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        text: { type: String, maxlength: 1000 },
        sentAt: { type: Date, default: Date.now },
      },
    ],
    // The shared whiteboard - mentor-only drawing, enforced in the socket
    // handler regardless of what the client sends. Stored as a flat list of
    // completed strokes so a late joiner / refresh can redraw the whole board.
    board: [
      {
        points: [{ x: Number, y: Number }],
        color: { type: String, default: "#0B3D3D" },
        width: { type: Number, default: 3 },
        tool: { type: String, enum: ["pen", "eraser"], default: "pen" },
      },
    ],
    // Post-session feedback, both directions - one entry per direction,
    // resubmitting replaces your own prior entry rather than duplicating it.
    feedback: [
      {
        from: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        to: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        rating: { type: Number, min: 1, max: 5, required: true },
        comment: { type: String, default: "", trim: true, maxlength: 600 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
)

bookingSchema.index({ learner: 1, status: 1 })
bookingSchema.index({ mentor: 1, status: 1 })
bookingSchema.index(
  { mentor: 1, scheduledDate: 1, scheduledTime: 1 },
  { unique: true, partialFilterExpression: { status: "confirmed" } }
)

const Booking = mongoose.model("Booking", bookingSchema)

export default Booking
