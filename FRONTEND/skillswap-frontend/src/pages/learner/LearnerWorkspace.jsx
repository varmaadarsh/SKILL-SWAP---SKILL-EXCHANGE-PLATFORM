import { useEffect, useState } from "react"
import { useParams, Link } from "react-router-dom"
import {
  ArrowLeft, CheckCircle2, Circle, Video, ClipboardList, FolderOpen,
  Award, Star, ExternalLink, Eye, Download, FileText,
} from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"
import VerifiedBadge from "../../components/ui/VerifiedBadge.jsx"
import Modal from "../../components/ui/Modal.jsx"
import { useToast } from "../../components/ui/ToastProvider.jsx"

const TABS = [
  { id: "roadmap", label: "Roadmap" },
  { id: "classes", label: "Live Classes" },
  { id: "assignments", label: "Assignments" },
  { id: "materials", label: "Resources" },
]

const LearnerWorkspace = () => {
  const { courseId } = useParams()
  const toast = useToast()
  const [data, setData] = useState(null)
  const [tab, setTab] = useState("roadmap")
  const [loading, setLoading] = useState(true)
  const [issuing, setIssuing] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState("")
  const [suggestions, setSuggestions] = useState("")
  const [savingReview, setSavingReview] = useState(false)
  const [matPreview, setMatPreview] = useState(null)
  const [loadingMatPreview, setLoadingMatPreview] = useState(false)

  useEffect(() => {
    return () => { if (matPreview?.blobUrl) URL.revokeObjectURL(matPreview.blobUrl) }
  }, [matPreview])

  const handleOpenMaterial = async (m) => {
    if (m.storage === "link") {
      window.open(m.url, "_blank", "noopener,noreferrer")
      return
    }
    setLoadingMatPreview(true)
    setMatPreview({ mat: m, blobUrl: null, mimeType: m.mimeType || "" })
    try {
      const res = await api.get(`/learning/materials/${m._id}/view`, { responseType: "blob" })
      const mimeType = m.mimeType || res.headers["content-type"] || "application/octet-stream"
      const blobUrl = URL.createObjectURL(new Blob([res.data], { type: mimeType }))
      setMatPreview({ mat: m, blobUrl, mimeType })
    } catch {
      toast.error("Could not open preview. Try downloading instead.")
      setMatPreview(null)
    } finally {
      setLoadingMatPreview(false)
    }
  }

  const handleDownloadMaterial = async (m) => {
    try {
      const res = await api.get(`/learning/materials/${m._id}/download`, { responseType: "blob" })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement("a")
      a.href = url
      a.download = m.originalName || `${m.title || "material"}`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {
      toast.error("Download failed")
    }
  }

  const load = async () => {
    try {
      const res = await api.get(`/enrollments/workspace/${courseId}`)
      setData(res.data)
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not open workspace")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId])

  const handleToggleTopic = async (topicId) => {
    try {
      const res = await api.post(`/enrollments/workspace/${courseId}/topics/${topicId}/toggle`)
      setData((prev) => ({
        ...prev,
        enrollment: res.data.enrollment,
      }))
      toast.success(`Progress updated: ${res.data.progressPct}%`)
    } catch {
      toast.error("Could not update topic")
    }
  }

  const handleClaimCertificate = async () => {
    setIssuing(true)
    try {
      const res = await api.post(`/certificates/course/${courseId}/issue`)
      toast.success(
        res.data.alreadyIssued
          ? `Certificate already issued: ${res.data.certificate.certificateCode}`
          : `Certificate issued! ID: ${res.data.certificate.certificateCode}`
      )
      load()
    } catch (err) {
      const missing = err.response?.data?.missingRequirements
      toast.error(missing?.length ? missing[0] : err.response?.data?.message || "Not yet eligible")
    } finally {
      setIssuing(false)
    }
  }

  const handleSubmitReview = async (e) => {
    e.preventDefault()
    setSavingReview(true)
    try {
      await api.post("/reviews", { courseId, rating, comment, suggestions })
      toast.success("Thank you for your review!")
      setReviewOpen(false)
      setComment("")
      setSuggestions("")
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not submit review")
    } finally {
      setSavingReview(false)
    }
  }

  if (loading) return <div className="h-64 bg-white border border-paper-dim rounded-2xl animate-pulse" />
  if (!data?.course) return <div className="font-body text-moss">Workspace not found.</div>

  const { course, enrollment, classes = [], assignments = [], materials = [], submissions = [], attendance = [] } = data
  const completedSet = new Set((enrollment?.completedTopics || []).map((id) => String(id)))
  const progress = enrollment?.progressPct || 0
  const presentCount = attendance.filter((a) => a.status === "present" || a.status === "late").length
  const attPct = attendance.length ? Math.round((presentCount / attendance.length) * 100) : null

  return (
    <div className="space-y-6">
      <Link to="/learner/enrolled" className="inline-flex items-center gap-1.5 text-sm font-body text-moss hover:text-coral">
        <ArrowLeft className="w-4 h-4" /> Back to Enrolled Courses
      </Link>

      {/* Header */}
      <div className="bg-deep text-paper rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-coral">{course.category}</span>
            <StatusBadge status={enrollment?.status || "active"} />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl text-white">{course.title}</h1>
          <p className="font-body text-sm text-paper/80 flex flex-wrap items-center gap-2">
            <span>Mentor: <strong className="text-white">{course.mentor?.fullName || course.mentor?.username}</strong></span>
            <VerifiedBadge compact label="Verified Mentor" />
            {attPct !== null && <span>· Attendance: {attPct}%</span>}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
          <div className="w-56">
            <div className="flex justify-between font-mono text-xs mb-1">
              <span className="text-paper/70">Completion</span>
              <span className="text-white font-semibold">{progress}%</span>
            </div>
            <div className="h-2.5 bg-white/15 rounded-full overflow-hidden">
              <div className="h-full bg-coral rounded-full transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleClaimCertificate}
              disabled={issuing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-coral hover:bg-coral-dim text-white text-xs font-semibold disabled:opacity-60"
            >
              <Award className="w-4 h-4" /> {issuing ? "Checking…" : "Claim Certificate"}
            </button>
            <button
              onClick={() => setReviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium"
            >
              <Star className="w-4 h-4" /> Rate Mentor
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-paper-dim pb-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl font-body text-sm font-medium transition-colors ${
              tab === t.id ? "bg-deep text-paper" : "text-moss hover:text-ink hover:bg-paper-dim/50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "roadmap" && (
        <div className="space-y-4">
          {(course.modules || []).length === 0 ? (
            <div className="bg-white border border-paper-dim rounded-2xl p-8 text-center font-body text-sm text-moss">
              No modules added yet.
            </div>
          ) : (
            course.modules.map((mod, mi) => (
              <div key={mod._id || mi} className="bg-white border border-paper-dim rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <span className="font-mono text-[10px] uppercase text-coral">Module {mi + 1}</span>
                    <h3 className="font-display text-lg text-ink">{mod.title}</h3>
                    {mod.description && <p className="font-body text-xs text-moss mt-0.5">{mod.description}</p>}
                  </div>
                  <span className="font-mono text-[11px] text-moss shrink-0">
                    {mod.durationDays ? `${mod.durationDays}d · ` : ""}{mod.plannedClasses} class{mod.plannedClasses === 1 ? "" : "es"}{mod.estimatedDurationMinutes ? ` · ${mod.estimatedDurationMinutes}m` : ""}
                  </span>
                </div>
                <div className="space-y-2">
                  {(mod.topics || []).map((t) => {
                    const done = completedSet.has(String(t._id))
                    return (
                      <button
                        key={t._id}
                        type="button"
                        onClick={() => handleToggleTopic(t._id)}
                        className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-colors ${
                          done
                            ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                            : "bg-paper/40 border-paper-dim hover:border-coral/40 text-ink"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {done ? <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" /> : <Circle className="w-4.5 h-4.5 text-moss/50 shrink-0" />}
                          <span className={`font-body text-sm ${done ? "line-through opacity-80" : ""}`}>{t.title}</span>
                        </div>
                        <span className="font-mono text-[11px] text-moss shrink-0">{t.durationMinutes}m</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "classes" && (
        <div className="space-y-3">
          {classes.length === 0 ? (
            <div className="bg-white border border-paper-dim rounded-2xl p-8 text-center font-body text-sm text-moss">No live classes scheduled yet.</div>
          ) : classes.map((cls) => (
            <div key={cls._id} className="bg-white border border-paper-dim rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Video className="w-4 h-4 text-coral" />
                  <h3 className="font-display text-lg text-ink">{cls.title}</h3>
                  <StatusBadge status={cls.status} />
                </div>
                <p className="font-mono text-xs text-moss mt-1">
                  {new Date(cls.scheduledDate).toLocaleDateString()} · {cls.startTime} · {cls.durationMinutes} min
                </p>
              </div>
              <div className="flex items-center gap-2">
                {["upcoming", "ongoing"].includes(cls.status) && (
                  <Link to={`/session/class/${cls._id}`} className="px-4 py-2 rounded-xl bg-coral text-white text-xs font-semibold hover:bg-coral-dim">
                    {cls.status === "ongoing" ? "Join Live" : "Open Room"}
                  </Link>
                )}
                {cls.recordingUrl && (
                  <a href={cls.recordingUrl} target="_blank" rel="noreferrer" className="px-3 py-2 rounded-xl border border-paper-dim text-xs font-medium text-ink hover:bg-paper inline-flex items-center gap-1">
                    Recording <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "assignments" && (
        <div className="space-y-3">
          {assignments.length === 0 ? (
            <div className="bg-white border border-paper-dim rounded-2xl p-8 text-center font-body text-sm text-moss">No assignments posted yet.</div>
          ) : assignments.map((a) => {
            const latest = submissions.find((s) => String(s.assignment) === String(a._id))
            return (
              <Link key={a._id} to={`/learner/assignments/${a._id}`} className="block bg-white border border-paper-dim rounded-2xl p-5 hover:border-coral/40 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <ClipboardList className="w-4 h-4 text-deep" />
                    <span className="font-display text-lg text-ink">{a.title}</span>
                    <StatusBadge status={latest ? latest.status : "not_started"} />
                  </div>
                  <span className="font-mono text-xs text-moss">Max {a.maxMarks} marks</span>
                </div>
                <p className="font-body text-xs text-moss mt-1">
                  Formats: {(a.allowedFormats || []).join(", ")}
                  {a.dueDate && ` · Due ${new Date(a.dueDate).toLocaleDateString()}`}
                </p>
              </Link>
            )
          })}
        </div>
      )}

      {tab === "materials" && (
        <div className="space-y-3">
          {materials.length === 0 ? (
            <div className="bg-white border border-paper-dim rounded-2xl p-8 text-center font-body text-sm text-moss">No learning materials uploaded yet.</div>
          ) : materials.map((m) => (
            <div key={m._id} className="bg-white border border-paper-dim rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <FolderOpen className="w-5 h-5 text-deep shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="font-body text-sm font-semibold text-ink truncate">{m.title}</p>
                  <p className="font-mono text-[11px] text-moss uppercase">
                    {m.type}{m.topic ? ` · ${m.topic}` : ""}{m.subtopic ? ` › ${m.subtopic}` : ""}
                  </p>
                  {m.description && <p className="font-body text-xs text-moss mt-0.5">{m.description}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenMaterial(m)}
                  className="px-3.5 py-2 rounded-xl bg-deep text-paper text-xs font-semibold hover:bg-deep-light inline-flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" /> Open
                </button>
                {m.storage !== "link" && (
                  <button
                    type="button"
                    onClick={() => handleDownloadMaterial(m)}
                    className="px-3.5 py-2 rounded-xl border border-paper-dim text-ink text-xs font-semibold hover:border-coral inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> Download
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(matPreview)}
        onClose={() => { if (matPreview?.blobUrl) URL.revokeObjectURL(matPreview.blobUrl); setMatPreview(null) }}
        title={matPreview?.mat?.title}
        subtitle={[matPreview?.mat?.topic, matPreview?.mat?.subtopic].filter(Boolean).join(" › ") || matPreview?.mat?.originalName}
        size="xl"
      >
        {loadingMatPreview ? (
          <p className="font-body text-sm text-moss py-12 text-center">Loading file preview…</p>
        ) : matPreview?.blobUrl ? (() => {
          const mm = matPreview.mimeType || ""
          const isPdf = mm.includes("pdf") || matPreview.mat.type === "pdf"
          const isImg = mm.startsWith("image/") || matPreview.mat.type === "image"
          const isVid = mm.startsWith("video/") || matPreview.mat.type === "video" || matPreview.mat.type === "recording"
          return (
            <div className="space-y-4">
              {isPdf && <iframe src={matPreview.blobUrl} title={matPreview.mat.title} className="w-full h-[65vh] rounded-xl border border-paper-dim" />}
              {isImg && <img src={matPreview.blobUrl} alt={matPreview.mat.title} className="max-h-[65vh] mx-auto rounded-xl border border-paper-dim object-contain" />}
              {isVid && <video src={matPreview.blobUrl} controls className="w-full max-h-[65vh] rounded-xl bg-black" />}
              {!isPdf && !isImg && !isVid && (
                <div className="p-8 text-center space-y-2 bg-paper/50 rounded-2xl border border-paper-dim">
                  <FileText className="w-10 h-10 text-deep mx-auto" />
                  <p className="font-body text-sm text-ink">Inline preview isn&apos;t supported for <strong>{matPreview.mat.originalName || mm}</strong>.</p>
                </div>
              )}
              <div className="flex justify-end">
                <button type="button" onClick={() => handleDownloadMaterial(matPreview.mat)} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim">
                  <Download className="w-4 h-4" /> Download ({matPreview.mat.originalName || matPreview.mat.title})
                </button>
              </div>
            </div>
          )
        })() : null}
      </Modal>

      <Modal open={reviewOpen} onClose={() => setReviewOpen(false)} title="Rate & Review Mentor" subtitle={course.title}>
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div>
            <label className="block font-body text-sm font-medium text-ink mb-2">Rating</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className="p-1.5 rounded-lg hover:bg-paper"
                >
                  <Star className={`w-7 h-7 ${n <= rating ? "text-amber-400 fill-amber-400" : "text-moss/30"}`} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block font-body text-sm font-medium text-ink mb-1">Your Review</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              required
              placeholder="Share what you learned and how the mentorship experience went…"
              className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-body focus:outline-none focus:border-coral"
            />
          </div>
          <div>
            <label className="block font-body text-sm font-medium text-ink mb-1">Suggestions (optional)</label>
            <textarea
              value={suggestions}
              onChange={(e) => setSuggestions(e.target.value)}
              rows={2}
              className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-body focus:outline-none focus:border-coral"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReviewOpen(false)} className="px-4 py-2 rounded-xl border border-paper-dim text-sm">Cancel</button>
            <button type="submit" disabled={savingReview} className="px-5 py-2 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim disabled:opacity-60">
              {savingReview ? "Submitting…" : "Submit Review"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default LearnerWorkspace
