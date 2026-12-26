import { useEffect, useState } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import {
  ArrowLeft, BookOpen, Users, Clock, Star, CheckCircle2, ChevronDown,
  ChevronRight, Flag, ArrowLeftRight,
  GraduationCap,
} from "lucide-react"
import api from "../api/axios.js"
import { useAuth } from "../context/AuthContext.jsx"
import Modal from "../components/ui/Modal.jsx"
import StatusBadge from "../components/ui/StatusBadge.jsx"
import VerifiedBadge from "../components/ui/VerifiedBadge.jsx"
import { useToast } from "../components/ui/ToastProvider.jsx"

const CourseDetailPage = ({ publicMode = false }) => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const toast = useToast()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [openModules, setOpenModules] = useState({})
  const [mentorOpen, setMentorOpen] = useState(false)
  const [bookOpen, setBookOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)

  const [bookForm, setBookForm] = useState({ learningModel: "one_way", offeredSkill: "", learnerNote: "" })
  const [booking, setBooking] = useState(false)
  const [reportForm, setReportForm] = useState({ reason: "misleading_course", details: "" })

  useEffect(() => {
    setLoading(true)
    const endpoint = publicMode && !user ? `/public/courses/${id}` : `/courses/${id}`
    api
      .get(endpoint)
      .then((res) => {
        setData(res.data)
        const firstMod = res.data.course?.modules?.[0]?._id
        if (firstMod) setOpenModules({ [firstMod]: true })
        const lm = res.data.course?.learningModel
        setBookForm((f) => ({ ...f, learningModel: lm === "mutual" ? "mutual" : "one_way" }))
      })
      .catch((err) => setError(err.response?.data?.message || "Could not load course"))
      .finally(() => setLoading(false))
  }, [id, publicMode, user])

  const handleBook = async (e) => {
    e.preventDefault()
    if (!user) return navigate("/login")
    setBooking(true)
    try {
      await api.post("/enrollments/requests", { courseId: id, ...bookForm })
      toast.success("Booking request sent! Track it in My Requests.")
      setBookOpen(false)
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not submit booking request")
    } finally {
      setBooking(false)
    }
  }

  const handleReport = async (e) => {
    e.preventDefault()
    try {
      await api.post("/reports", { targetType: "course", targetId: id, ...reportForm })
      toast.success("Report submitted for admin review.")
      setReportOpen(false)
      setReportForm({ reason: "misleading_course", details: "" })
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not submit report")
    }
  }

  if (loading) return <p className="font-body text-moss p-8">Loading course details…</p>
  if (error || !data?.course) {
    return (
      <div className="p-8 max-w-2xl mx-auto">
        <p className="text-red-600 font-body mb-4">{error || "Course not found"}</p>
        <Link to={publicMode ? "/courses" : "/learner/courses"} className="text-coral font-semibold text-sm hover:underline">
          ← Back to Courses
        </Link>
      </div>
    )
  }

  const { course, mentorVerifiedSkills = [], reviews = [], enrollment } = data
  const mentor = course.mentor

  return (
    <div className={publicMode && !user ? "max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6" : "space-y-6"}>
      <Link
        to={publicMode && !user ? "/courses" : "/learner/courses"}
        className="inline-flex items-center gap-1.5 text-sm font-body text-moss hover:text-coral"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Courses
      </Link>

      {/* A. Course Header */}
      <div className="bg-white border border-paper-dim rounded-2xl overflow-hidden grid lg:grid-cols-3">
        <div className="h-56 lg:h-auto bg-gradient-to-br from-deep to-deep-light flex items-center justify-center overflow-hidden">
          {course.thumbnail ? (
            <img src={course.thumbnail} alt={course.title} className="w-full h-full object-cover" />
          ) : (
            <BookOpen className="w-16 h-16 text-paper/60" />
          )}
        </div>
        <div className="lg:col-span-2 p-6 sm:p-8 flex flex-col justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="font-mono text-[11px] uppercase px-2.5 py-0.5 rounded-full bg-paper text-deep">
                {course.category}
              </span>
              <StatusBadge status="in_progress" label={course.level} />
              <StatusBadge
                status="approved"
                label={course.learningModel === "mutual" ? "Mutual Exchange" : course.learningModel === "one_way" ? "One-Way Mentorship" : "Mutual or One-Way"}
              />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl text-ink mb-2">{course.title}</h1>
            <p className="font-body text-sm text-moss mb-4">{course.shortDescription}</p>
            <div className="flex flex-wrap items-center gap-5 text-xs font-mono text-moss">
              <span className="inline-flex items-center gap-1.5"><Users className="w-4 h-4" /> {course.enrolledCount || 0} enrolled</span>
              <span className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4" /> {course.durationWeeks} weeks · {course.plannedLiveClasses} classes</span>
              {course.averageRating && (
                <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                  <Star className="w-4 h-4 fill-current" /> {course.averageRating} ({course.ratingCount})
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-paper-dim">
            {enrollment ? (
              <Link
                to={`/learner/enrolled/${course._id}`}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white font-body text-sm font-semibold hover:bg-emerald-700"
              >
                Continue Learning →
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => (user ? setBookOpen(true) : navigate("/login"))}
                className="px-6 py-2.5 rounded-xl bg-coral text-white font-body text-sm font-semibold hover:bg-coral-dim"
              >
                Book Course
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-body text-moss hover:text-red-600 ml-auto"
              >
                <Flag className="w-3.5 h-3.5" /> Report
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* B. About This Course */}
          <section className="bg-white border border-paper-dim rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl text-ink">About This Course</h2>
            <p className="font-body text-sm text-ink/85 whitespace-pre-line leading-relaxed">{course.description || course.shortDescription}</p>
            {course.objectives?.length > 0 && (
              <div>
                <h3 className="font-mono text-xs uppercase tracking-wider text-moss mb-2">Learning Objectives</h3>
                <ul className="grid sm:grid-cols-2 gap-2">
                  {course.objectives.map((o, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm font-body text-ink">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /> {o}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {course.prerequisites?.length > 0 && (
              <div>
                <h3 className="font-mono text-xs uppercase tracking-wider text-moss mb-2">Prerequisites</h3>
                <ul className="list-disc list-inside text-sm font-body text-moss space-y-1">
                  {course.prerequisites.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </div>
            )}
            {course.exchangeExpectation && (
              <div className="bg-coral/5 border border-coral/20 rounded-xl p-4">
                <p className="font-mono text-[11px] uppercase text-coral mb-1 inline-flex items-center gap-1">
                  <ArrowLeftRight className="w-3.5 h-3.5" /> Mutual Skill Exchange Expectation
                </p>
                <p className="font-body text-sm text-ink">{course.exchangeExpectation}</p>
              </div>
            )}
          </section>

          {/* C. Complete Learning Roadmap */}
          <section className="bg-white border border-paper-dim rounded-2xl p-6">
            <h2 className="font-display text-xl text-ink mb-4">Complete Learning Roadmap</h2>
            {course.modules?.length === 0 ? (
              <p className="font-body text-sm text-moss italic">Roadmap modules will appear here.</p>
            ) : (
              <div className="space-y-3">
                {course.modules.map((mod, idx) => {
                  const isOpen = Boolean(openModules[mod._id])
                  return (
                    <div key={mod._id || idx} className="border border-paper-dim rounded-xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenModules((m) => ({ ...m, [mod._id]: !m[mod._id] }))}
                        className="w-full px-4 py-3.5 bg-paper/50 flex items-center justify-between gap-3 text-left"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isOpen ? <ChevronDown className="w-4 h-4 text-coral shrink-0" /> : <ChevronRight className="w-4 h-4 text-moss shrink-0" />}
                          <span className="font-display text-base text-ink truncate">
                            Module {idx + 1}: {mod.title}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-moss shrink-0">
                          {mod.topics?.length || 0} topics · {mod.plannedClasses || 1} classes
                        </span>
                      </button>
                      {isOpen && (
                        <div className="p-4 space-y-2.5 bg-white border-t border-paper-dim">
                          {mod.description && <p className="font-body text-xs text-moss">{mod.description}</p>}
                          <ul className="space-y-1.5">
                            {(mod.topics || []).map((t, ti) => (
                              <li key={t._id || ti} className="flex items-center justify-between text-sm font-body text-ink py-1 px-2 rounded-lg hover:bg-paper/50">
                                <span>{ti + 1}. {t.title}</span>
                                <span className="font-mono text-[11px] text-moss">{t.durationMinutes} min</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Reviews */}
          {reviews.length > 0 && (
            <section className="bg-white border border-paper-dim rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl text-ink">Learner Reviews</h2>
              {reviews.map((r) => (
                <div key={r._id} className="border-b border-paper-dim pb-4 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-body text-sm font-semibold text-ink">{r.learner?.fullName || r.learner?.username}</p>
                    <span className="font-mono text-xs text-amber-600">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                  </div>
                  {r.comment && <p className="font-body text-sm text-moss">{r.comment}</p>}
                  {r.mentorReply && (
                    <p className="mt-2 text-xs font-body bg-paper rounded-lg p-2.5 text-ink">
                      <span className="font-semibold text-deep">Mentor reply:</span> {r.mentorReply}
                    </p>
                  )}
                </div>
              ))}
            </section>
          )}
        </div>

        {/* D. Mentor Information Sidebar Card */}
        <aside className="space-y-6">
          <div className="bg-white border border-paper-dim rounded-2xl p-6 sticky top-20">
            <p className="font-mono text-[11px] uppercase tracking-wider text-moss mb-3">Taught By</p>
            <div className="flex items-center gap-3 mb-4">
              {mentor?.avatar ? (
                <img src={mentor.avatar} alt="" referrerPolicy="no-referrer" className="w-14 h-14 rounded-full object-cover border border-paper-dim" />
              ) : (
                <div className="w-14 h-14 rounded-full bg-deep text-paper flex items-center justify-center font-display text-xl">
                  {(mentor?.fullName || mentor?.username || "?")[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="font-display text-lg text-ink truncate">{mentor?.fullName || mentor?.username}</p>
                <VerifiedBadge label="Verified Mentor" className="mt-0.5" />
              </div>
            </div>
            <p className="font-body text-xs text-moss mb-4 line-clamp-3">{mentor?.bio || "Verified mentor on Skill Swap."}</p>
            <div className="flex flex-wrap gap-1.5 mb-5">
              {mentorVerifiedSkills.slice(0, 4).map((s) => (
                <span key={s._id} className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {s.title}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setMentorOpen(true)}
              className="w-full py-2.5 rounded-xl border-2 border-deep text-deep font-body text-sm font-semibold hover:bg-deep hover:text-paper transition-colors"
            >
              View Mentor
            </button>
          </div>
        </aside>
      </div>

      {/* View Mentor Modal (preserves exact scroll position on course page!) */}
      <Modal
        open={mentorOpen}
        onClose={() => setMentorOpen(false)}
        title={mentor?.fullName || mentor?.username}
        subtitle="Verified Mentor Profile"
        size="lg"
      >
        <div className="space-y-5">
          <div className="flex items-start gap-4">
            {mentor?.avatar ? (
              <img src={mentor.avatar} alt="" referrerPolicy="no-referrer" className="w-16 h-16 rounded-full object-cover border border-paper-dim" />
            ) : (
              <div className="w-16 h-16 rounded-full bg-deep text-paper flex items-center justify-center font-display text-2xl shrink-0">
                {(mentor?.fullName || mentor?.username || "?")[0].toUpperCase()}
              </div>
            )}
            <div>
              <p className="font-body text-sm text-ink mb-1">{mentor?.bio || "No introduction added yet."}</p>
              {mentor?.location && <p className="font-mono text-xs text-moss">{mentor.location}</p>}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm font-body bg-paper/60 rounded-xl p-4">
            <div>
              <p className="font-mono text-[10px] uppercase text-moss mb-1">Experience</p>
              <p className="text-ink">{mentor?.experience || "Not provided"}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-moss mb-1">Education</p>
              <p className="text-ink">{mentor?.education || "Not provided"}</p>
            </div>
          </div>

          <div>
            <p className="font-mono text-xs uppercase text-moss mb-2">Verified Skills</p>
            <div className="flex flex-wrap gap-2">
              {mentorVerifiedSkills.map((s) => (
                <span key={s._id} className="inline-flex items-center gap-1 font-mono text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {s.title} ({s.verifiedLevel || s.level})
                </span>
              ))}
            </div>
          </div>

          {course.skill?.demoVideo?.isPublic && course.skill.demoVideo.url && (
            <div>
              <p className="font-mono text-xs uppercase text-moss mb-2">Public Teaching Demo</p>
              <video src={course.skill.demoVideo.url} controls className="w-full rounded-xl bg-black max-h-64" />
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setMentorOpen(false)}
              className="px-5 py-2 rounded-xl bg-deep text-paper text-sm font-semibold hover:bg-deep-light"
            >
              Close & Return to Course
            </button>
          </div>
        </div>
      </Modal>

      {/* Book Course Modal */}
      <Modal
        open={bookOpen}
        onClose={() => setBookOpen(false)}
        title={`Book "${course.title}"`}
        subtitle="Your enrollment activates after mentor approval."
      >
        <form onSubmit={handleBook} className="space-y-4">
          {course.learningModel === "both" && (
            <div className="grid grid-cols-2 gap-3">
              {[
                ["one_way", "One-Way Mentorship", GraduationCap],
                ["mutual", "Mutual Skill Exchange", ArrowLeftRight],
              ].map(([val, label, Icon]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setBookForm((f) => ({ ...f, learningModel: val }))}
                  className={`p-3 rounded-xl border-2 text-left transition-colors ${
                    bookForm.learningModel === val ? "border-coral bg-coral/5" : "border-paper-dim"
                  }`}
                >
                  <Icon className="w-4 h-4 text-deep mb-1" />
                  <p className="font-body text-xs font-semibold text-ink">{label}</p>
                </button>
              ))}
            </div>
          )}

          {bookForm.learningModel === "mutual" && (
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Skill you can offer in return *</label>
              <input
                required
                value={bookForm.offeredSkill}
                onChange={(e) => setBookForm((f) => ({ ...f, offeredSkill: e.target.value }))}
                placeholder="e.g. UI/UX Design, React, Public Speaking"
                className="w-full px-4 py-2.5 rounded-xl border border-paper-dim text-sm focus:outline-none focus:border-coral"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">Introduction & learning goals (optional)</label>
            <textarea
              rows={3}
              value={bookForm.learnerNote}
              onChange={(e) => setBookForm((f) => ({ ...f, learnerNote: e.target.value }))}
              placeholder="Tell the mentor why you want to join this course…"
              className="w-full px-4 py-2.5 rounded-xl border border-paper-dim text-sm focus:outline-none focus:border-coral"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setBookOpen(false)} className="px-4 py-2 rounded-xl border border-paper-dim text-sm">
              Cancel
            </button>
            <button type="submit" disabled={booking} className="px-6 py-2 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim disabled:opacity-50">
              {booking ? "Submitting…" : "Send Booking Request"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Report Modal */}
      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report Course" size="sm">
        <form onSubmit={handleReport} className="space-y-4">
          <select
            value={reportForm.reason}
            onChange={(e) => setReportForm((f) => ({ ...f, reason: e.target.value }))}
            className="w-full px-3 py-2.5 rounded-xl border border-paper-dim text-sm"
          >
            <option value="misleading_course">Misleading course description</option>
            <option value="fake_certificate">Suspected fake certificate</option>
            <option value="inappropriate_behaviour">Inappropriate behaviour</option>
            <option value="other">Other</option>
          </select>
          <textarea
            required
            rows={3}
            value={reportForm.details}
            onChange={(e) => setReportForm((f) => ({ ...f, details: e.target.value }))}
            placeholder="Describe the issue clearly for admin review…"
            className="w-full px-3 py-2.5 rounded-xl border border-paper-dim text-sm"
          />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700">
            Submit Report
          </button>
        </form>
      </Modal>
    </div>
  )
}

export default CourseDetailPage
