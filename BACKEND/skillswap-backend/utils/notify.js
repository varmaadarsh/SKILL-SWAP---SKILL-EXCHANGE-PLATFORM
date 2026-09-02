import Notification from "../models/Notification.js"

// Thin wrapper so every call site doesn't repeat the same Notification.create
// shape. Deliberately swallows its own errors - a failed notification should
// never take down the booking action that triggered it.
const notify = async ({ user, type, title, message = "", link = "", relatedBooking = null, relatedTask = null }) => {
  try {
    await Notification.create({ user, type, title, message, link, relatedBooking, relatedTask })
  } catch (err) {
    console.error("Failed to create notification:", err.message)
  }
}

export default notify
