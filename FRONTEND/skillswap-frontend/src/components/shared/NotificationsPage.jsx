import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Bell, CheckCheck, Megaphone } from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../ui/StatusBadge.jsx"

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  const load = async () => {
    setLoading(true)
    try {
      const [notifRes, annRes] = await Promise.all([
        api.get("/notifications?limit=50"),
        api.get("/announcements"),
      ])
      setNotifications(notifRes.data.notifications || [])
      setAnnouncements(annRes.data.announcements || [])
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const markAllRead = async () => {
    await api.put("/notifications/read-all")
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  const openNotification = async (n) => {
    if (!n.read) {
      await api.put(`/notifications/${n._id}/read`).catch(() => {})
      setNotifications((prev) => prev.map((x) => (x._id === n._id ? { ...x, read: true } : x)))
    }
    if (n.link) navigate(n.link)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-ink">Notifications</h1>
          <p className="font-body text-sm text-moss">Updates on bookings, classes, assignments, chat, and announcements.</p>
        </div>
        {notifications.some((n) => !n.read) && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-paper-dim bg-white text-sm font-body text-deep hover:border-coral"
          >
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        )}
      </div>

      {announcements.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-mono text-xs uppercase tracking-wider text-moss">Platform Announcements</h2>
          {announcements.map((a) => (
            <div key={a._id} className="bg-deep text-paper rounded-2xl p-5 flex items-start gap-3">
              <Megaphone className="w-5 h-5 text-coral shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-display text-base text-white">{a.title}</p>
                  <StatusBadge status={a.priority === "maintenance" ? "late" : a.priority === "important" ? "pending" : "ongoing"} label={a.priority} />
                </div>
                <p className="font-body text-sm text-paper/80">{a.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white border border-paper-dim rounded-2xl overflow-hidden">
        {loading ? (
          <p className="p-8 text-sm text-moss">Loading notifications…</p>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center text-moss">
            <Bell className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="font-body text-sm">You're all caught up!</p>
          </div>
        ) : (
          <div className="divide-y divide-paper-dim">
            {notifications.map((n) => (
              <div
                key={n._id}
                role="button"
                tabIndex={0}
                onClick={() => openNotification(n)}
                onKeyDown={(e) => { if (e.key === "Enter") openNotification(n) }}
                className={`w-full text-left p-4 sm:p-5 flex items-start justify-between gap-4 hover:bg-paper transition-colors cursor-pointer ${
                  !n.read ? "bg-coral/5" : ""
                }`}
              >
                <div className="min-w-0">
                  <p className="font-body text-sm font-semibold text-ink">{n.title}</p>
                  {n.message && <p className="font-body text-xs text-moss mt-1">{n.message}</p>}
                  <p className="font-mono text-[10px] text-moss/70 mt-1.5">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {n.type === "class_started" && n.link && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); openNotification(n) }}
                      className="px-3.5 py-1.5 rounded-xl bg-coral hover:bg-coral-dim text-white text-xs font-semibold"
                    >
                      Join
                    </button>
                  )}
                  {!n.read && <span className="w-2.5 h-2.5 rounded-full bg-coral shrink-0" />}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default NotificationsPage
