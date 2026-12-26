import { useEffect, useState } from "react"
import { Plus, Trash2, Megaphone, Flag, History } from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"
import { useToast } from "../../components/ui/ToastProvider.jsx"

export const AdminCourses = () => {
  const toast = useToast()
  const [courses, setCourses] = useState([])
  const [categories, setCategories] = useState([])
  const [newCat, setNewCat] = useState("")

  const load = () => {
    Promise.all([api.get("/admin/courses"), api.get("/admin/categories")])
      .then(([cRes, catRes]) => {
        setCourses(cRes.data.courses || [])
        setCategories(catRes.data.categories || [])
      })
  }

  useEffect(() => { load() }, [])

  const moderate = async (id, status) => {
    try {
      await api.patch(`/admin/courses/${id}/moderate`, { status, reason: `Moderated by admin (${status})` })
      toast.success(`Course set to ${status}`)
      load()
    } catch {
      toast.error("Moderation failed")
    }
  }

  const addCategory = async (e) => {
    e.preventDefault()
    if (!newCat.trim()) return
    try {
      await api.post("/admin/categories", { name: newCat.trim() })
      setNewCat("")
      toast.success("Category added")
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not add category")
    }
  }

  const removeCategory = async (id) => {
    try {
      await api.delete(`/admin/categories/${id}`)
      load()
    } catch {
      toast.error("Could not delete category")
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">Courses &amp; Categories</h1>
        <p className="font-body text-sm text-moss mt-1">Moderate published courses and manage platform categories.</p>
      </div>

      {/* Categories */}
      <div className="bg-white border border-paper-dim rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-lg text-ink">Categories</h2>
        <form onSubmit={addCategory} className="flex gap-2 max-w-md">
          <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category name…" className="flex-1 px-3 py-2 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
          <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-deep text-paper text-xs font-semibold">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <span key={cat._id} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-paper border border-paper-dim text-xs font-body text-ink">
              {cat.name}
              <button onClick={() => removeCategory(cat._id)} className="text-red-400 hover:text-red-600"><Trash2 className="w-3 h-3" /></button>
            </span>
          ))}
        </div>
      </div>

      {/* Courses Table */}
      <div className="bg-white border border-paper-dim rounded-2xl overflow-x-auto">
        <table className="w-full text-left font-body text-sm">
          <thead>
            <tr className="border-b border-paper-dim bg-paper/50 font-mono text-[11px] uppercase text-moss">
              <th className="px-5 py-3">Course</th>
              <th className="px-5 py-3">Mentor</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Moderation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-paper-dim">
            {courses.map((c) => (
              <tr key={c._id}>
                <td className="px-5 py-3">
                  <p className="font-medium text-ink">{c.title}</p>
                  <p className="font-mono text-[11px] text-moss">{c.category} · {c.enrolledCount || 0} learners</p>
                </td>
                <td className="px-5 py-3 text-xs text-moss">{c.mentor?.fullName || c.mentor?.username}</td>
                <td className="px-5 py-3"><StatusBadge status={c.status} /></td>
                <td className="px-5 py-3 text-right space-x-2">
                  {c.status !== "suspended" ? (
                    <button onClick={() => moderate(c._id, "suspended")} className="px-3 py-1 rounded-lg bg-red-50 text-red-600 text-xs font-semibold">Suspend</button>
                  ) : (
                    <button onClick={() => moderate(c._id, "published")} className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold">Restore</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export const AdminReports = () => {
  const toast = useToast()
  const [reports, setReports] = useState([])
  const [notes, setNotes] = useState({})

  const load = () => { api.get("/admin/reports").then(({ data }) => setReports(data.reports || [])) }
  useEffect(() => { load() }, [])

  const update = async (id, status) => {
    try {
      await api.patch(`/admin/reports/${id}/resolve`, { status, adminNotes: notes[id] || "" })
      toast.success(`Report marked ${status}`)
      load()
    } catch {
      toast.error("Could not update report")
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">Reports &amp; Complaints</h1>
        <p className="font-body text-sm text-moss mt-1">Investigate and resolve user reports across courses, certificates, and conduct.</p>
      </div>
      {reports.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
          <Flag className="w-10 h-10 text-moss/40 mx-auto mb-3" />
          <p className="font-body text-sm text-moss">No reports submitted.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => (
            <div key={r._id} className="bg-white border border-paper-dim rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] uppercase text-coral">{r.targetType} · {r.reason}</span>
                  <p className="font-body text-xs text-moss">Reported by {r.reporter?.fullName || r.reporter?.username} ({r.reporter?.email})</p>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <p className="font-body text-sm text-ink bg-paper/50 p-3 rounded-xl">{r.details}</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={notes[r._id] || ""}
                  onChange={(e) => setNotes((p) => ({ ...p, [r._id]: e.target.value }))}
                  placeholder="Admin resolution notes…"
                  className="flex-1 px-3 py-2 rounded-xl border border-paper-dim text-xs"
                />
                <div className="flex gap-2">
                  <button onClick={() => update(r._id, "investigating")} className="px-3 py-2 rounded-xl bg-amber-100 text-amber-800 text-xs font-semibold">Investigate</button>
                  <button onClick={() => update(r._id, "resolved")} className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">Resolve</button>
                  <button onClick={() => update(r._id, "dismissed")} className="px-3 py-2 rounded-xl border border-paper-dim text-xs font-medium">Dismiss</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export const AdminAnnouncements = () => {
  const toast = useToast()
  const [announcements, setAnnouncements] = useState([])
  const [form, setForm] = useState({ title: "", message: "", audience: "all", priority: "info" })
  const [sending, setSending] = useState(false)

  const load = () => { api.get("/admin/announcements").then(({ data }) => setAnnouncements(data.announcements || [])) }
  useEffect(() => { load() }, [])

  const handlePublish = async (e) => {
    e.preventDefault()
    setSending(true)
    try {
      const { data } = await api.post("/admin/announcements", form)
      toast.success(`Announcement sent to ${data.recipientCount} active user(s)!`)
      setForm({ title: "", message: "", audience: "all", priority: "info" })
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to publish announcement")
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">Platform Announcements</h1>
        <p className="font-body text-sm text-moss mt-1">Broadcast announcements with live in-app notifications.</p>
      </div>
      <form onSubmit={handlePublish} className="bg-white border border-paper-dim rounded-2xl p-6 space-y-4">
        <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Announcement title" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
        <textarea required rows={3} value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} placeholder="Write the announcement message…" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
        <div className="flex flex-wrap gap-3 items-center">
          <select value={form.audience} onChange={(e) => setForm((f) => ({ ...f, audience: e.target.value }))} className="px-3 py-2 rounded-xl border border-paper-dim bg-paper/50 text-sm">
            <option value="all">All Users</option>
            <option value="learners">Learners Only</option>
            <option value="mentors">Mentors Only</option>
          </select>
          <select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))} className="px-3 py-2 rounded-xl border border-paper-dim bg-paper/50 text-sm">
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="urgent">Urgent</option>
          </select>
          <button type="submit" disabled={sending} className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-coral text-white text-sm font-semibold disabled:opacity-60">
            <Megaphone className="w-4 h-4" /> {sending ? "Publishing…" : "Publish"}
          </button>
        </div>
      </form>
      <div className="space-y-3">
        {announcements.map((a) => (
          <div key={a._id} className="bg-white border border-paper-dim rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
              <strong className="font-display text-lg text-ink">{a.title}</strong>
              <span className="font-mono text-[10px] uppercase text-coral">{a.audience} · {a.priority}</span>
            </div>
            <p className="font-body text-sm text-moss mt-1">{a.message}</p>
            <p className="font-mono text-[10px] text-moss/60 mt-2">{new Date(a.createdAt).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

export const AdminAuditLogs = () => {
  const [logs, setLogs] = useState([])
  useEffect(() => { api.get("/admin/audit-logs").then(({ data }) => setLogs(data.logs || [])) }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink flex items-center gap-2">
          <History className="w-6 h-6 text-coral" /> Audit Logs
        </h1>
        <p className="font-body text-sm text-moss mt-1">Immutable record of administrative actions across Skill Swap.</p>
      </div>
      <div className="bg-white border border-paper-dim rounded-2xl overflow-x-auto">
        <table className="w-full text-left font-body text-xs">
          <thead>
            <tr className="border-b border-paper-dim bg-paper/50 font-mono text-[10px] uppercase text-moss">
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-paper-dim">
            {logs.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-moss">No audit events recorded yet.</td></tr>
            ) : logs.map((l) => (
              <tr key={l._id}>
                <td className="px-4 py-3 font-mono text-moss whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                <td className="px-4 py-3 text-ink">{l.actor?.fullName || l.actor?.email || "System"}</td>
                <td className="px-4 py-3 font-mono text-deep">{l.action}</td>
                <td className="px-4 py-3 text-ink">{l.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
