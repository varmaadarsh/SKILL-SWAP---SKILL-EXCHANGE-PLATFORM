import Notification from "../models/Notification.js"

const raise = (res, status, message) => {
  res.status(status)
  throw new Error(message)
}

// ---------------------------------------------------------------------------
// @route   GET /api/notifications?limit=
// @desc    The logged-in user's most recent notifications, newest first,
//          plus a running unread count (so the bell badge doesn't need a
//          separate request).
// @access  Private
// ---------------------------------------------------------------------------
export const getMyNotifications = async (req, res, next) => {
  try {
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20))

    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(limit),
      Notification.countDocuments({ user: req.user._id, read: false }),
    ])

    res.status(200).json({ success: true, notifications, unreadCount })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   PUT /api/notifications/:id/read
// @access  Private (owner only)
// ---------------------------------------------------------------------------
export const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id)
    if (!notification) raise(res, 404, "Notification not found")
    if (notification.user.toString() !== req.user._id.toString()) {
      raise(res, 403, "You don't have access to this notification")
    }
    notification.read = true
    await notification.save()
    res.status(200).json({ success: true, notification })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   PUT /api/notifications/read-all
// @access  Private
// ---------------------------------------------------------------------------
export const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } })
    res.status(200).json({ success: true, message: "All notifications marked as read" })
  } catch (error) {
    next(error)
  }
}
