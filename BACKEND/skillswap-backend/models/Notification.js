import mongoose from "mongoose"

// In-app notifications. Kept deliberately simple - one flat collection,
// polled by the frontend bell every so often. No real-time push here (the
// project's existing Socket.io layer is scoped to live session rooms, not
// general app-wide events) - a good next step if this needs to feel more
// instant later.
const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "booking_request",
        "booking_accepted",
        "booking_confirmed",
        "booking_declined",
        "booking_cancelled",
        "session_completed",
        "task_assigned",
        "task_submitted",
        "task_reviewed",
        "task_comment",
        "peer_review_outcome",
        "verification_update",
        "course_update",
        "enrollment_update",
        "class_scheduled",
        "class_started",
        "class_ended",
        "class_rescheduled",
        "class_cancelled",
        "assignment_created",
        "assignment_submitted",
        "assignment_evaluated",
        "certificate_issued",
        "chat_message",
        "review_received",
        "announcement",
        "report_update",
      ],
      required: true,
    },
    relatedCourse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 400,
      default: "",
    },
    // Where clicking this notification should take the user, e.g. "/teach" or "/learn"
    link: {
      type: String,
      default: "",
    },
    relatedBooking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
    },
    relatedTask: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PracticeTask",
      default: null,
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
)

notificationSchema.index({ user: 1, read: 1, createdAt: -1 })

const Notification = mongoose.model("Notification", notificationSchema)

export default Notification
