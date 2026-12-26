import { useEffect, useState } from "react"
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts"
import { Plus, Trash2, Star, Users, BookOpen, TrendingUp, CalendarCheck, Upload, Eye, Download, FileText } from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"
import StatCard from "../../components/ui/StatCard.jsx"
import Modal from "../../components/ui/Modal.jsx"
import { useToast } from "../../components/ui/ToastProvider.jsx"

export const MentorMaterials = () => {
  const toast = useToast()
  const [materials, setMaterials] = useState([])
  const [courses, setCourses] = useState([])
  const [open, setOpen] = useState(false)
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState("")
  const [uploadPct, setUploadPct] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [form, setForm] = useState({ courseId: "", title: "", topic: "", subtopic: "", description: "", type: "pdf", url: "" })

  const load = () => {
    Promise.all([api.get("/learning/materials?role=mentor"), api.get("/courses/mine")])
      .then(([mRes, cRes]) => {
        setMaterials(mRes.data.materials || [])
        setCourses(cRes.data.courses || [])
      })
  }

  useEffect(() => { load() }, [])
  useEffect(() => {
    return () => { if (previewUrl) URL.revokeObjectURL(previewUrl) }
  }, [previewUrl])

  const pickFile = (e) => {
    const f = e.target.files?.[0] || null
    setFile(f)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(f ? URL.createObjectURL(f) : "")
    if (f) {
      const m = f.type || ""
      setForm((prev) => ({
        ...prev,
        title: prev.title || f.name.replace(/\.[^.]+$/, ""),
        type: m.includes("pdf") ? "pdf" : m.startsWith("image/") ? "image" : m.startsWith("video/") ? "video" : "doc",
      }))
    }
  }

  const resetModal = () => {
    setOpen(false)
    setFile(null)
    setUploadPct(0)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl("")
    setForm({ courseId: "", title: "", topic: "", subtopic: "", description: "", type: "pdf", url: "" })
  }

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!file && !form.url.trim()) return toast.error("Choose a file or paste a valid URL")
    setUploading(true)
    setUploadPct(0)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => fd.append(k, v))
      if (file) fd.append("file", file)
      await api.post("/learning/materials", fd, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (evt) => {
          if (evt.total) setUploadPct(Math.round((evt.loaded / evt.total) * 100))
        },
      })
      toast.success("Learning material saved!")
      resetModal()
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed")
    } finally {
      setUploading(false)
    }
  }

  const handleDownload = async (m) => {
    try {
      const res = await api.get(`/learning/materials/${m._id}/download`, { responseType: "blob" })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement("a")
      a.href = url
      a.download = m.originalName || m.title
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {
      toast.error("Download failed")
    }
  }

  const handleDelete = async (id) => {
    try {
      await api.delete(`/learning/materials/${id}`)
      toast.success("Material removed")
      load()
    } catch {
      toast.error("Could not remove material")
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-ink">Learning Materials</h1>
          <p className="font-body text-sm text-moss mt-1">Upload notes, PDFs, slides, images, videos, and code organized by topic and subtopic.</p>
        </div>
        <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim">
          <Plus className="w-4 h-4" /> Upload Material
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {materials.length === 0 ? (
          <div className="md:col-span-2 bg-white border border-paper-dim rounded-2xl p-12 text-center font-body text-sm text-moss">No materials uploaded yet.</div>
        ) : materials.map((m) => (
          <div key={m._id} className="bg-white border border-paper-dim rounded-2xl p-5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="font-mono text-[10px] uppercase text-coral">{m.course?.title} · {m.type}</span>
              <p className="font-display text-lg text-ink truncate">{m.title}</p>
              {(m.topic || m.subtopic) && (
                <p className="font-mono text-[11px] text-deep">{[m.topic, m.subtopic].filter(Boolean).join(" › ")}</p>
              )}
              {m.description && <p className="font-body text-xs text-moss line-clamp-1 mt-0.5">{m.description}</p>}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {m.storage !== "link" ? (
                <button onClick={() => handleDownload(m)} className="p-2 rounded-lg border border-paper-dim hover:border-coral" title="Download">
                  <Download className="w-4 h-4" />
                </button>
              ) : (
                <a href={m.url} target="_blank" rel="noreferrer" className="p-2 rounded-lg border border-paper-dim hover:border-coral" title="Open link">
                  <Eye className="w-4 h-4" />
                </a>
              )}
              <button onClick={() => handleDelete(m._id)} className="p-2 rounded-lg text-red-500 hover:bg-red-50" title="Remove"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={resetModal} title="Upload Learning Material" subtitle="Preview your file before saving." size="lg">
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Course *</label>
            <select required value={form.courseId} onChange={(e) => setForm((f) => ({ ...f, courseId: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm">
              <option value="">Select course…</option>
              {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
            </select>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Title *</label>
              <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Collections Framework Cheat Sheet" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Resource Type</label>
              <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm">
                <option value="pdf">PDF</option>
                <option value="image">Image</option>
                <option value="video">Video</option>
                <option value="doc">Document (DOCX)</option>
                <option value="ppt">Presentation (PPT)</option>
                <option value="code">Code</option>
                <option value="link">External Link</option>
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Topic</label>
              <input value={form.topic} onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))} placeholder="e.g. Java Collections" className="w-full px-3.5 py-2 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Subtopic</label>
              <input value={form.subtopic} onChange={(e) => setForm((f) => ({ ...f, subtopic: e.target.value }))} placeholder="e.g. HashMap vs TreeMap" className="w-full px-3.5 py-2 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Write a short note explaining what learners should focus on…" className="w-full px-3.5 py-2 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
          </div>

          <div>
            <label className="block border-2 border-dashed border-paper-dim hover:border-coral rounded-2xl p-6 text-center cursor-pointer bg-paper/30 transition-colors">
              <Upload className="w-7 h-7 text-coral mx-auto mb-1.5" />
              <p className="font-body text-sm font-semibold text-ink">{file ? `Selected: ${file.name}` : "Choose File"}</p>
              <p className="font-mono text-[10px] text-moss mt-0.5">PDF, images, video, DOCX, PPTX, or code files</p>
              <input type="file" onChange={pickFile} className="sr-only" />
            </label>
          </div>

          {/* Live Pre-Save Preview */}
          {file && previewUrl && (
            <div className="p-4 rounded-2xl border border-paper-dim bg-paper/40 space-y-2">
              <p className="font-mono text-[10px] uppercase text-deep font-semibold">Preview Before Saving</p>
              {file.type.startsWith("image/") && <img src={previewUrl} alt="Preview" className="max-h-56 rounded-xl mx-auto object-contain" />}
              {file.type.startsWith("video/") && <video src={previewUrl} controls className="w-full max-h-56 rounded-xl bg-black" />}
              {file.type === "application/pdf" && <iframe src={previewUrl} title="PDF Preview" className="w-full h-56 rounded-xl border border-paper-dim" />}
              {!file.type.startsWith("image/") && !file.type.startsWith("video/") && file.type !== "application/pdf" && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-white border border-paper-dim">
                  <FileText className="w-6 h-6 text-deep shrink-0" />
                  <div className="text-xs font-body">
                    <p className="font-semibold text-ink">{file.name}</p>
                    <p className="text-moss">{Math.round(file.size / 1024)} KB · {file.type || "Document"}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Or External Reference URL (optional)</label>
            <input type="url" value={form.url} onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))} placeholder="https://docs.oracle.com/..." className="w-full px-3.5 py-2 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
          </div>

          {uploading && (
            <div className="space-y-1">
              <div className="h-2 bg-paper-dim rounded-full overflow-hidden">
                <div className="h-full bg-coral rounded-full transition-all" style={{ width: `${uploadPct}%` }} />
              </div>
              <p className="font-mono text-[11px] text-deep">Uploading… {uploadPct}%</p>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={resetModal} className="px-4 py-2 rounded-xl border border-paper-dim text-sm">Cancel</button>
            <button type="submit" disabled={uploading} className="px-5 py-2 rounded-xl bg-coral text-white text-sm font-semibold disabled:opacity-60">
              {uploading ? `Saving ${uploadPct}%…` : "Save Material"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export const MentorAttendance = () => {
  const toast = useToast()
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    api.get("/learning/attendance?role=mentor")
      .then(({ data }) => setRecords(data.records || []))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const update = async (rec, status) => {
    try {
      await api.post("/learning/attendance", { liveClassId: rec.liveClass?._id, learnerId: rec.learner?._id, status })
      toast.success("Attendance updated")
      load()
    } catch {
      toast.error("Update failed")
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">Attendance Reports</h1>
        <p className="font-body text-sm text-moss mt-1">Auto-recorded from live rooms, with manual mentor correction.</p>
      </div>
      {loading ? (
        <div className="h-48 bg-white border border-paper-dim rounded-2xl animate-pulse" />
      ) : records.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center font-body text-sm text-moss">No attendance records yet.</div>
      ) : (
        <div className="bg-white border border-paper-dim rounded-2xl overflow-x-auto">
          <table className="w-full text-left font-body text-sm">
            <thead>
              <tr className="border-b border-paper-dim bg-paper/50 font-mono text-[11px] uppercase text-moss">
                <th className="px-5 py-3">Learner</th>
                <th className="px-5 py-3">Class</th>
                <th className="px-5 py-3">Duration</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Override</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-paper-dim">
              {records.map((r) => (
                <tr key={r._id}>
                  <td className="px-5 py-3 text-ink font-medium">{r.learner?.fullName || r.learner?.username}</td>
                  <td className="px-5 py-3 text-xs text-moss">{r.liveClass?.title} · {r.course?.title}</td>
                  <td className="px-5 py-3 font-mono text-xs">{r.durationMinutes || 0} min</td>
                  <td className="px-5 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-5 py-3">
                    <select value={r.status} onChange={(e) => update(r, e.target.value)} className="px-2 py-1 rounded-lg border border-paper-dim text-xs bg-paper/50">
                      <option value="present">Present</option>
                      <option value="late">Late</option>
                      <option value="absent">Absent</option>
                      <option value="excused">Excused</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export const MentorAnalytics = () => {
  const [data, setData] = useState(null)
  useEffect(() => { api.get("/analytics/mentor").then((r) => setData(r.data)) }, [])
  const s = data?.summary || {}
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">Course Analytics</h1>
        <p className="font-body text-sm text-moss mt-1">Enrollment, completion, attendance, and learner satisfaction across your courses.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Learners" value={s.totalLearners ?? 0} icon={Users} accent="deep" />
        <StatCard label="Published Courses" value={s.publishedCourses ?? 0} icon={BookOpen} accent="coral" />
        <StatCard label="Avg Completion" value={`${s.avgCompletion ?? 0}%`} icon={TrendingUp} accent="emerald" />
        <StatCard label="Attendance Rate" value={s.attendanceRate !== null && s.attendanceRate !== undefined ? `${s.attendanceRate}%` : "—"} icon={CalendarCheck} accent="sky" />
      </div>
      <div className="bg-white border border-paper-dim rounded-2xl p-6">
        <h2 className="font-display text-lg text-ink mb-4">Learners per Course</h2>
        {(data?.courseStats || []).length === 0 ? (
          <p className="font-body text-sm text-moss py-12 text-center">No course data yet.</p>
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.courseStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7EDE4" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#5B7B76" }} />
                <YAxis tick={{ fontSize: 11, fill: "#5B7B76" }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="learners" fill="#0B3D3D" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  )
}

export const MentorReviews = () => {
  const toast = useToast()
  const [reviews, setReviews] = useState([])
  const [replyText, setReplyText] = useState({})

  const load = () => { api.get("/reviews?role=mentor").then(({ data }) => setReviews(data.reviews || [])) }
  useEffect(() => { load() }, [])

  const submitReply = async (id) => {
    const reply = replyText[id]?.trim()
    if (!reply) return
    try {
      await api.post(`/reviews/${id}/reply`, { reply })
      toast.success("Reply posted!")
      setReplyText((p) => ({ ...p, [id]: "" }))
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not post reply")
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">Reviews &amp; Feedback</h1>
        <p className="font-body text-sm text-moss mt-1">Read and respond to learner reviews.</p>
      </div>
      {reviews.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center font-body text-sm text-moss">No learner reviews yet.</div>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div key={r._id} className="bg-white border border-paper-dim rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <strong className="font-display text-lg text-ink">{r.course?.title}</strong>
                <span className="inline-flex items-center gap-1 font-mono text-sm text-amber-600 font-semibold">
                  <Star className="w-4 h-4 fill-amber-400" /> {r.rating}/5
                </span>
              </div>
              <p className="font-body text-xs text-moss">By {r.learner?.fullName || r.learner?.username} · {new Date(r.createdAt).toLocaleDateString()}</p>
              <p className="font-body text-sm text-ink">{r.comment}</p>
              {r.mentorReply ? (
                <p className="text-xs font-body bg-paper border border-paper-dim rounded-xl p-3"><strong className="text-deep">Your reply:</strong> {r.mentorReply}</p>
              ) : (
                <div className="flex gap-2 pt-1">
                  <input
                    value={replyText[r._id] || ""}
                    onChange={(e) => setReplyText((p) => ({ ...p, [r._id]: e.target.value }))}
                    placeholder="Write a reply…"
                    className="flex-1 px-3 py-2 rounded-xl border border-paper-dim bg-paper/40 text-xs"
                  />
                  <button onClick={() => submitReply(r._id)} className="px-4 py-2 rounded-xl bg-deep text-paper text-xs font-semibold">Reply</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
