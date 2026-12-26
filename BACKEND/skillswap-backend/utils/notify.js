import Notification from "../models/Notification.js"
import { emitToUser } from "./socketRegistry.js"

const notify = async ({
  user,
  type,
  title,
  message = "",
  link = "",
  relatedBooking = null,
  relatedTask = null,
  relatedCourse = null,
}) => {
  try {
    const doc = await Notification.create({
      user,
      type,
      title,
      message,
      link,
      relatedBooking,
      relatedTask,
      relatedCourse,
    })
    emitToUser(user, "notification:new", doc)
    return doc
  } catch (err) {
    console.error("Failed to create notification:", err.message)
    return null
  }
}

export default notify
