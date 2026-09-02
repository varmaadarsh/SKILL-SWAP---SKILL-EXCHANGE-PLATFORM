import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import api from "../api/axios.js"

const timeAgo = (dateString) => {
  const seconds = Math.floor((Date.now() - new Date(dateString)) / 1000)
  if (seconds < 60) return "just now"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

const typeIcon = {
  booking_request: "📨",
  booking_confirmed: "✅",
  booking_declined: "🚫",
  booking_cancelled: "⚠️",
  session_completed: "🎉",
  task_assigned: "📋",
  task_submitted: "📤",
  task_reviewed: "📝",
  task_comment: "💬",
  peer_review_outcome: "🏅",
}

// Bell icon in the Navbar. Polls every 30s rather than a live socket push -
// notifications aren't time-critical the way an active session is, and this
// keeps the real-time layer scoped to just the live session rooms.
const NotificationBell = () => {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef(null)
  const navigate = useNavigate()

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get("/notifications")
      setNotifications(data.notifications)
      setUnreadCount(data.unreadCount)
    } catch {
      // Silent - a failed notification fetch shouldn't disrupt the rest of the app
    }
  }

  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, 30000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleOpen = () => setOpen((o) => !o)

  const handleNotificationClick = async (notification) => {
    if (!notification.read) {
      try {
        await api.put(`/notifications/${notification._id}/read`)
        setNotifications((ns) => ns.map((n) => (n._id === notification._id ? { ...n, read: true } : n)))
        setUnreadCount((c) => Math.max(0, c - 1))
      } catch {
        // non-critical
      }
    }
    setOpen(false)
    if (notification.link) navigate(notification.link)
  }

  const handleMarkAllRead = async () => {
    try {
      await api.put("/notifications/read-all")
      setNotifications((ns) => ns.map((n) => ({ ...n, read: true })))
      setUnreadCount(0)
    } catch {
      // non-critical
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={handleOpen}
        className="relative font-body text-sm text-ink hover:text-coral transition-colors"
        aria-label="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-2 bg-coral text-white text-[10px] font-mono font-semibold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-3 w-80 bg-white border border-paper-dim rounded-2xl shadow-lg z-20 max-h-96 overflow-y-auto">
          <div className="flex items-center justify-between px-4 py-3 border-b border-paper-dim">
            <p className="font-display text-sm text-ink">Notifications</p>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="font-body text-xs text-coral hover:text-coral-dim"
              >
                Mark all read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="font-body text-sm text-moss/70 italic px-4 py-6 text-center">
              Nothing yet
            </p>
          ) : (
            <div>
              {notifications.map((n) => (
                <button
                  key={n._id}
                  onClick={() => handleNotificationClick(n)}
                  className={`w-full text-left px-4 py-3 border-b border-paper-dim last:border-b-0 hover:bg-paper transition-colors
                    ${!n.read ? "bg-coral/5" : ""}`}
                >
                  <div className="flex items-start gap-2">
                    <span className="text-sm shrink-0">{typeIcon[n.type] || "🔔"}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-body text-sm text-ink font-medium">{n.title}</p>
                      {n.message && <p className="font-body text-xs text-moss mt-0.5">{n.message}</p>}
                      <p className="font-mono text-[10px] text-moss/60 mt-1">{timeAgo(n.createdAt)}</p>
                    </div>
                    {!n.read && <span className="w-2 h-2 rounded-full bg-coral shrink-0 mt-1" />}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default NotificationBell
