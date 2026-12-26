import { useEffect, useRef, useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { io } from "socket.io-client"
import { Bell } from "lucide-react"
import api from "../api/axios.js"
import { useAuth } from "../context/AuthContext.jsx"
import { useToast } from "./ui/ToastProvider.jsx"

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
  booking_accepted: "🤝",
  booking_confirmed: "✅",
  booking_declined: "🚫",
  booking_cancelled: "⚠️",
  session_completed: "🎉",
  task_assigned: "📋",
  task_submitted: "📤",
  task_reviewed: "📝",
  task_comment: "💬",
  peer_review_outcome: "🏅",
  class_scheduled: "📅",
  class_started: "🔴",
  class_ended: "🏁",
  class_rescheduled: "🔄",
  class_cancelled: "❌",
  assignment_created: "📝",
  assignment_submitted: "📤",
  assignment_evaluated: "⭐",
  chat_message: "💬",
  certificate_issued: "🏆",
  review_received: "💬",
  verification_update: "🛡️",
  course_update: "📚",
  announcement: "📢",
  report_update: "⚖️",
}

const NotificationBell = () => {
  const { user } = useAuth()
  const toast = useToast()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef(null)
  const navigate = useNavigate()

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get("/notifications")
      setNotifications(data.notifications || [])
      setUnreadCount(data.unreadCount || 0)
    } catch {
      // Silent - a failed notification fetch shouldn't disrupt the rest of the app
    }
  }

  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, 60000)

    const token = localStorage.getItem("skillswap_token")
    let notifSocket = null
    if (token) {
      const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000/api"
      const socketBase = apiBase.replace(/\/api\/?$/, "")
      notifSocket = io(socketBase, {
        auth: { token },
        transports: ["websocket", "polling"],
      })
      notifSocket.on("notification:new", (item) => {
        if (!item) return
        setNotifications((prev) => [item, ...prev].slice(0, 30))
        setUnreadCount((c) => c + 1)
        if (item.type === "chat_message" || item.type === "class_started") {
          toast.info(item.title || "New notification")
        }
      })
    }

    return () => {
      clearInterval(interval)
      if (notifSocket) {
        notifSocket.removeAllListeners()
        notifSocket.disconnect()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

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

  const viewAllPath = user?.role === "mentor" ? "/mentor/notifications" : user?.role === "admin" ? "/admin" : "/learner/notifications"

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={handleOpen}
        className="relative p-1 text-ink hover:text-coral transition-colors flex items-center"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-1 bg-coral text-white text-[10px] font-mono font-semibold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-3 w-80 bg-white border border-paper-dim rounded-2xl shadow-lg z-40 max-h-[420px] flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-paper-dim shrink-0">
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

          <div className="overflow-y-auto flex-1">
            {notifications.length === 0 ? (
              <p className="font-body text-sm text-moss/70 italic px-4 py-6 text-center">
                Nothing yet
              </p>
            ) : (
              notifications.slice(0, 12).map((n) => (
                <div
                  key={n._id}
                  onClick={() => handleNotificationClick(n)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === "Enter") handleNotificationClick(n) }}
                  className={`w-full text-left px-4 py-3 border-b border-paper-dim last:border-b-0 hover:bg-paper transition-colors cursor-pointer ${
                    !n.read ? "bg-coral/5" : ""
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span className="text-sm shrink-0">{typeIcon[n.type] || "🔔"}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-body text-sm text-ink font-medium">{n.title}</p>
                      {n.message && <p className="font-body text-xs text-moss mt-0.5 line-clamp-2">{n.message}</p>}
                      <div className="flex items-center justify-between gap-2 mt-1.5">
                        <p className="font-mono text-[10px] text-moss/60">{timeAgo(n.createdAt)}</p>
                        {n.type === "class_started" && n.link && (
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleNotificationClick(n) }}
                            className="px-3 py-1 rounded-lg bg-coral hover:bg-coral-dim text-white text-[11px] font-semibold"
                          >
                            Join
                          </button>
                        )}
                      </div>
                    </div>
                    {!n.read && <span className="w-2 h-2 rounded-full bg-coral shrink-0 mt-1" />}
                  </div>
                </div>
              ))
            )}
          </div>

          <Link
            to={viewAllPath}
            onClick={() => setOpen(false)}
            className="block text-center py-2.5 border-t border-paper-dim text-xs font-body font-medium text-deep hover:bg-paper shrink-0"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  )
}

export default NotificationBell
