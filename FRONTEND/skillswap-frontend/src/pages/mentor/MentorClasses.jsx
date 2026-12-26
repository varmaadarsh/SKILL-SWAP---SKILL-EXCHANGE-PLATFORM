import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Plus, Video, Calendar } from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"
import Modal from "../../components/ui/Modal.jsx"
import { useToast } from "../../components/ui/ToastProvider.jsx"

const TABS = ["upcoming", "ongoing", "completed", "cancelled"]

const MentorClasses = () => {
  const toast = useToast()
  const [tab, setTab] = useState("upcoming")
  const [classes, setClasses] = useState([])
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    courseId: "", title: "", topic: "", description: "", scheduledDate: "", startTime: "18:00", durationMinutes: 60,
  })
  const [editTarget, setEditTarget] = useState(null)
  const [recordingUrl, setRecordingUrl] = useState("")
  const [notes, setNotes] = useState("")

  const load = () => {
    setLoading(true)
    Promise.all([
      api.get(`/learning/classes?role=mentor&status=${tab}`),
      api.get("/courses/mine"),
    ])
      .then(([clsRes, cRes]) => {
        setClasses(clsRes.data.classes || [])
        setCourses(cRes.data.courses || [])
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  const handleSchedule = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post("/learning/classes", form)
      toast.success("Live class scheduled & enrolled learners notified!")
      setOpen(false)
      setForm({ courseId: "", title: "", topic: "", description: "", scheduledDate: "", startTime: "18:00", durationMinutes: 60 })
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not schedule class")
    } finally {
      setSaving(false)
    }
  }

  const updateStatus = async (id, status) => {
    try {
      await api.put(`/learning/classes/${id}`, { status })
      toast.success(`Class marked ${status}`)
      load()
    } catch {
      toast.error("Could not update class")
    }
  }

  const saveResources = async () => {
    try {
      await api.put(`/learning/classes/${editTarget._id}`, { recordingUrl, notes })
      toast.success("Recording & notes updated")
      setEditTarget(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || "Update failed")
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-ink">Scheduled Live Classes</h1>
          <p className="font-body text-sm text-moss mt-1">Schedule sessions with overlap protection and automatic attendance tracking.</p>
        </div>
        <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim">
          <Plus className="w-4 h-4" /> Schedule Class
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-xl text-xs font-body font-medium capitalize ${tab === t ? "bg-deep text-paper" : "bg-white border border-paper-dim text-moss hover:text-ink"}`}>
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-24 bg-white border border-paper-dim rounded-2xl animate-pulse" />)}</div>
      ) : classes.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
          <Video className="w-10 h-10 text-moss/40 mx-auto mb-3" />
          <p className="font-body text-sm text-moss">No {tab} classes.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {classes.map((cls) => (
            <div key={cls._id} className="bg-white border border-paper-dim rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-lg text-ink">{cls.title}</h3>
                  <StatusBadge status={cls.status} />
                </div>
                <p className="font-body text-xs text-moss mt-0.5">{cls.course?.title} · {cls.learners?.length || 0} learner(s)</p>
                <p className="font-mono text-xs text-deep mt-1 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-coral" /> {new Date(cls.scheduledDate).toLocaleDateString()} at {cls.startTime} ({cls.durationMinutes}m)
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                {(tab === "upcoming" || tab === "ongoing") && (
                  <>
                    <Link to={`/session/class/${cls._id}`} className="px-4 py-2 rounded-xl bg-coral text-white text-xs font-semibold hover:bg-coral-dim">
                      {tab === "ongoing" ? "Join Room" : "Start Class"}
                    </Link>
                    <button onClick={() => updateStatus(cls._id, "cancelled")} className="px-3 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-medium hover:bg-red-50">
                      Cancel
                    </button>
                  </>
                )}
                <button
                  onClick={() => { setEditTarget(cls); setRecordingUrl(cls.recordingUrl || ""); setNotes(cls.notes || "") }}
                  className="px-3 py-2 rounded-xl border border-paper-dim text-xs font-medium text-ink hover:bg-paper"
                >
                  Notes / Recording
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Schedule New Live Class">
        <form onSubmit={handleSchedule} className="space-y-4">
          <select required value={form.courseId} onChange={(e) => setForm((f) => ({ ...f, courseId: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm">
            <option value="">Select course…</option>
            {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
          </select>
          <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Class title (e.g. Week 2: OOP Deep Dive)" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
          <input value={form.topic} onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))} placeholder="Topic (optional)" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
          <div className="grid grid-cols-3 gap-3">
            <input required type="date" value={form.scheduledDate} onChange={(e) => setForm((f) => ({ ...f, scheduledDate: e.target.value }))} className="px-3 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
            <input required type="time" value={form.startTime} onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} className="px-3 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
            <input type="number" min={15} max={300} value={form.durationMinutes} onChange={(e) => setForm((f) => ({ ...f, durationMinutes: Number(e.target.value) }))} className="px-3 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-mono" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl border border-paper-dim text-sm">Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-coral text-white text-sm font-semibold disabled:opacity-60">
              {saving ? "Scheduling…" : "Schedule"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Class Notes & Recording" subtitle={editTarget?.title}>
        <div className="space-y-4">
          <input type="url" value={recordingUrl} onChange={(e) => setRecordingUrl(e.target.value)} placeholder="Recording URL (https://…)" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
          <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Summary notes for learners…" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
          <div className="flex justify-end gap-2">
            <button onClick={() => setEditTarget(null)} className="px-4 py-2 rounded-xl border border-paper-dim text-sm">Cancel</button>
            <button onClick={saveResources} className="px-5 py-2 rounded-xl bg-deep text-paper text-sm font-semibold">Save</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default MentorClasses
