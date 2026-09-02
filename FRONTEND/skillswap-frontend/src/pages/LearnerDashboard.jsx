import { useEffect, useState, useCallback, useRef } from "react"
import { Link } from "react-router-dom"
import DashboardShell from "../components/DashboardShell.jsx"
import Tabs from "../components/Tabs.jsx"
import SkillCard from "../components/SkillCard.jsx"
import EmptyState from "../components/EmptyState.jsx"
import CodeEditor from "../components/CodeEditor.jsx"
import JudgeArena from "../components/JudgeArena.jsx"
import RecordUploadPanel from "../components/RecordUploadPanel.jsx"
import BookSessionForm from "../components/BookSessionForm.jsx"
import { Button, Banner } from "../components/FormField.jsx"
import api, { getServerOrigin } from "../api/axios.js"

// ── Session status live badge ────────────────────────────────────────────────
// Shows countdown to a scheduled session, "Live!" when ongoing, or "Completed".
const SessionStatusBadge = ({ scheduledDate, scheduledTime, status }) => {
  const [now, setNow] = useState(() => Date.now())
  const intervalRef = useRef(null)

  useEffect(() => {
    intervalRef.current = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(intervalRef.current)
  }, [])

  if (status === "completed") {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide rounded-full px-3 py-1 bg-deep/5 text-deep">
        ✅ Session Completed
      </span>
    )
  }

  if (status !== "confirmed" || !scheduledDate || !scheduledTime) return null

  // Build the session start datetime
  const [year, month, day] = new Date(scheduledDate).toISOString().split("T")[0].split("-").map(Number)
  const [hour, min] = scheduledTime.split(":").map(Number)
  const startMs = new Date(year, month - 1, day, hour, min, 0).getTime()
  const endMs = startMs + 60 * 60 * 1000 // assume 1-hour session

  const diff = startMs - now

  // During the session window
  if (now >= startMs && now <= endMs) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide rounded-full px-3 py-1 bg-red-500/10 text-red-500 ring-1 ring-red-500/30 animate-pulse">
        🔴 Session is Live!
      </span>
    )
  }

  // After session window passed (but not marked complete yet)
  if (now > endMs) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide rounded-full px-3 py-1 bg-amber-50 text-amber-700">
        ⏳ Session window passed
      </span>
    )
  }

  // Countdown before session
  const totalSec = Math.floor(diff / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  const label = h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${s}s` : `${s}s`

  const isImminent = diff < 15 * 60 * 1000 // within 15 min

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide rounded-full px-3 py-1 ${
        isImminent
          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-400/40"
          : "bg-sky-50 text-sky-700"
      }`}
    >
      {isImminent ? "⚡" : "🕐"} Starts in {label}
    </span>
  )
}

import LearnerAssessmentRunner from "../components/assessment/LearnerAssessmentRunner.jsx"

const TABS = [
  { id: "explore", label: "Explore Skills" },
  { id: "learning-list", label: "Enrolled Courses" },
  { id: "sessions", label: "My Learnings" },
  { id: "progress", label: "My Progress" },
  // { id: "coding-tests", label: "⚡ AI Coding Tests" },
  { id: "assignments", label: "My Assignments" },
]

const LearnerDashboard = () => {
  const [active, setActive] = useState("explore")

  return (
    <DashboardShell>
      <div className="mb-2">
        <h1 className="font-display text-3xl text-ink mb-1">Learner Hub</h1>
        <p className="font-body text-moss">Find people to learn from, and track what you're picking up.</p>
      </div>

      <Tabs tabs={TABS} active={active} onChange={setActive} />

      {active === "explore" && <ExploreSkills />}
      {active === "learning-list" && <EnrolledCourses />}
      {active === "sessions" && <MySessions />}
      {active === "progress" && <MyProgress />}
      {active === "coding-tests" && <MyCodingAssessments />}
      {active === "assignments" && <MyPracticeTasks />}
    </DashboardShell>
  )
}

const MyCodingAssessments = () => {
  const [assessments, setAssessments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [activeAssessmentId, setActiveAssessmentId] = useState(null)

  const fetchAssessments = async () => {
    setLoading(true)
    try {
      const { data } = await api.get("/assessments/learner")
      setAssessments(data.assessments)
    } catch (err) {
      setError(err.response?.data?.message || "Could not load AI coding tests")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAssessments()
  }, [])

  if (loading) return <p className="font-body text-moss">Loading AI Coding Tests…</p>
  if (error) return <Banner type="error">{error}</Banner>

  if (assessments.length === 0) {
    return (
      <EmptyState
        icon="⚡"
        title="No AI Coding Tests published yet"
        description="When your mentors publish AI-generated coding assessments, they will appear here for you to take."
      />
    )
  }

  return (
    <div className="space-y-4">
      <p className="font-body text-sm text-moss">
        AI-generated coding assessments published by mentors. Code is evaluated against hidden test cases using Judge0.
      </p>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {assessments.map((a) => {
          const sub = a.latestSubmission
          return (
            <div key={a._id} className="bg-white border border-paper-dim rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="font-display font-bold text-ink text-lg">{a.title}</h3>
                  <span className="font-mono text-[10px] uppercase font-bold px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                    {a.difficulty}
                  </span>
                </div>
                <p className="font-mono text-xs text-moss mb-2">{a.skill?.title} · Mentor: {a.mentor?.username}</p>
                <p className="font-body text-xs text-moss line-clamp-2 mb-4">{a.description || "No instructions specified."}</p>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-mono text-moss mb-4 pt-3 border-t border-paper-dim">
                  <span>{a.questions?.length || 0} Questions</span>
                  <span>⏱ {a.durationMinutes} min</span>
                  <span className="font-bold text-deep">{a.totalMarks} pts</span>
                </div>

                {sub ? (
                  <div className="flex items-center justify-between bg-paper/50 rounded-xl p-3 text-xs font-mono">
                    <span className="font-body text-moss">Completed</span>
                    <span className={`font-bold ${sub.passed ? "text-emerald-700" : "text-coral-dim"}`}>
                      {sub.totalScore}/{sub.maxScore} pts ({sub.passed ? "PASSED" : "FAILED"})
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveAssessmentId(a._id)}
                    className="w-full py-2.5 rounded-xl bg-deep text-paper font-body font-semibold text-sm hover:bg-deep-light transition-colors"
                  >
                    ⚡ Start Assessment
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {activeAssessmentId && (
        <LearnerAssessmentRunner
          assessmentId={activeAssessmentId}
          onClose={() => {
            setActiveAssessmentId(null)
            fetchAssessments()
          }}
        />
      )}
    </div>
  )
}

// -----------------------------------------------------------------------
// Explore Skills - real search/filter against the backend
// -----------------------------------------------------------------------
const ExploreSkills = () => {
  const [skills, setSkills] = useState([])
  const [categories, setCategories] = useState([])
  const [q, setQ] = useState("")
  const [category, setCategory] = useState("")
  const [level, setLevel] = useState("")
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const fetchSkills = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const { data } = await api.get("/skills/browse", {
        params: { q: q || undefined, category: category || undefined, level: level || undefined, page },
      })
      setSkills(data.skills)
      setPagination(data.pagination)
    } catch (err) {
      setError(err.response?.data?.message || "Could not load skills")
    } finally {
      setLoading(false)
    }
  }, [q, category, level, page])

  useEffect(() => {
    api.get("/skills/categories").then(({ data }) => setCategories(data.categories)).catch(() => {})
  }, [])

  useEffect(() => {
    fetchSkills()
  }, [fetchSkills])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setPage(1)
    fetchSkills()
  }

  return (
    <div>
      <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-3 mb-6">
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search skills — e.g. Python, guitar, pottery"
          className="flex-1 min-w-[220px] px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink
                     placeholder:text-moss/50 focus:outline-none focus:ring-2 focus:ring-coral/40 focus:border-coral"
        />
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value)
            setPage(1)
          }}
          className="px-3 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={level}
          onChange={(e) => {
            setLevel(e.target.value)
            setPage(1)
          }}
          className="px-3 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink"
        >
          <option value="">Any level</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
        <Button type="submit" className="w-auto px-6">
          Search
        </Button>
      </form>

      {error && <Banner type="error">{error}</Banner>}

      {loading ? (
        <p className="font-body text-moss">Loading skills…</p>
      ) : skills.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="No skills match yet"
          description="Nobody's listed a matching skill to teach yet — try a different search, or check back soon."
        />
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {skills.map((skill) => (
              <SkillCard key={skill._id} skill={skill} />
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-8">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="font-body text-sm text-ink disabled:opacity-40 hover:text-coral"
              >
                ← Previous
              </button>
              <span className="font-mono text-xs text-moss">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="font-body text-sm text-ink disabled:opacity-40 hover:text-coral"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

// -----------------------------------------------------------------------
// Enrolled Courses (formerly "My Learning List") - the skills the learner
// is actually learning or has requested to enroll in with a mentor, built
// by grouping their bookings by skill. Click into a course to land on its
// full Skill Details page, where a class can be booked - or booked again,
// any time - from there.
// -----------------------------------------------------------------------
const enrolledStatusStyle = {
  pending: "bg-amber-50 text-amber-700",
  accepted: "bg-sky-50 text-sky-700",
  confirmed: "bg-emerald-50 text-emerald-700",
  completed: "bg-deep/5 text-deep",
}
const enrolledStatusLabel = {
  pending: "Request sent — waiting on mentor",
  accepted: "Accepted — pick a class time",
  confirmed: "Class scheduled",
  completed: "Course in progress",
}
// When a skill has several bookings behind it (e.g. one completed class and
// one freshly-requested next one), this picks the single most "alive"
// status to headline the course card with.
const statusRank = { pending: 0, completed: 1, accepted: 2, confirmed: 3 }

const EnrolledCourses = () => {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    api
      .get("/bookings/learner")
      .then(({ data }) => setBookings(data.bookings))
      .catch((err) => setError(err.response?.data?.message || "Could not load your enrolled courses"))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="font-body text-moss">Loading…</p>
  if (error) return <Banner type="error">{error}</Banner>

  // Group by skill - only skills with at least one non-declined/cancelled
  // booking count as "enrolled" right now.
  const bySkill = {}
  for (const b of bookings) {
    if (!["pending", "accepted", "confirmed", "completed"].includes(b.status)) continue
    const key = b.skill?._id
    if (!key) continue
    if (!bySkill[key]) bySkill[key] = { skill: b.skill, mentor: b.mentor, bookings: [] }
    bySkill[key].bookings.push(b)
  }
  const courses = Object.values(bySkill)

  if (courses.length === 0) {
    return (
      <EmptyState
        icon="🎓"
        title="No enrolled courses yet"
        description="Enroll in a skill from Explore Skills, and it'll show up here once your request goes through."
      />
    )
  }

  return (
    <div>
      <p className="font-body text-sm text-moss mb-6">
        Skills you're learning or have requested to enroll in. Click into one to see the full
        course details and book — or re-book — a class.
      </p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {courses.map(({ skill, mentor, bookings: skillBookings }) => {
          const headline = [...skillBookings].sort((a, b) => statusRank[b.status] - statusRank[a.status])[0]
          const upcoming = skillBookings.filter((b) => b.status === "confirmed").length
          const completed = skillBookings.filter((b) => b.status === "completed").length
          return (
            <Link
              key={skill._id}
              to={`/skills/${skill._id}`}
              className="bg-white border border-paper-dim rounded-2xl p-5 flex flex-col hover:border-coral/50 transition-colors"
            >
              <p className="font-display text-lg text-ink mb-1">{skill.title}</p>
              <p className="font-mono text-xs text-moss mb-3">{skill.category}</p>
              <p className="font-body text-sm text-moss mb-4">with {mentor?.username}</p>
              <span
                className={`font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 self-start mb-3 ${enrolledStatusStyle[headline.status]}`}
              >
                {enrolledStatusLabel[headline.status]}
              </span>
              {(upcoming > 0 || completed > 0) && (
                <p className="font-body text-xs text-moss mt-auto pt-3 border-t border-paper-dim">
                  {completed > 0 && `${completed} class${completed === 1 ? "" : "es"} completed`}
                  {completed > 0 && upcoming > 0 && " · "}
                  {upcoming > 0 && `${upcoming} upcoming`}
                </p>
              )}
              <span className="font-body text-xs font-semibold text-coral mt-3">
                View course & book a session →
              </span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

// -----------------------------------------------------------------------
// My Progress — per-skill practice task stats (assigned/submitted/approved),
// aggregated server-side from PracticeTask data. No fake numbers - this is
// genuinely empty until a mentor assigns at least one task.
// -----------------------------------------------------------------------
const MyProgress = () => {
  const [progress, setProgress] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    api
      .get("/practice/progress/learner")
      .then(({ data }) => setProgress(data.progress))
      .catch((err) => setError(err.response?.data?.message || "Could not load your progress"))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="font-body text-moss">Loading…</p>
  if (error) return <Banner type="error">{error}</Banner>

  if (progress.length === 0) {
    return (
      <EmptyState
        icon="📈"
        title="Nothing tracked yet"
        description="Once you're enrolled in a course or a mentor assigns you a practice task, your progress will show up here, broken down by skill."
      />
    )
  }

  return (
    <div className="space-y-5">
      {progress.map((skill) => (
        <div key={skill.skillId} className="bg-white border border-paper-dim rounded-2xl p-6">
          <div className="mb-4">
            <p className="font-display text-lg text-ink">{skill.skillTitle}</p>
            <p className="font-mono text-xs text-moss">{skill.category}</p>
          </div>

          {/* Assignment progress */}
          {skill.total > 0 && (
            <div className="mb-5">
              <div className="flex items-center justify-between mb-1.5">
                <p className="font-mono text-[11px] uppercase tracking-wide text-moss">Assignments</p>
                <p className="font-display text-lg text-deep">{skill.completionPercent}%</p>
              </div>
              <div className="w-full h-2 bg-paper-dim rounded-full overflow-hidden mb-3">
                <div
                  className="h-full bg-coral rounded-full transition-all"
                  style={{ width: `${skill.completionPercent}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 bg-paper-dim/60 text-moss">
                  {skill.total} total
                </span>
                {skill.assigned > 0 && (
                  <span className="font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 bg-amber-50 text-amber-700">
                    {skill.assigned} not started
                  </span>
                )}
                {skill.submitted > 0 && (
                  <span className="font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 bg-deep/5 text-deep">
                    {skill.submitted} awaiting review
                  </span>
                )}
                {skill.approved > 0 && (
                  <span className="font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 bg-emerald-50 text-emerald-700">
                    {skill.approved} approved
                  </span>
                )}
                {skill.changesRequested > 0 && (
                  <span className="font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 bg-coral/10 text-coral-dim">
                    {skill.changesRequested} need changes
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Class / session progress — only completed + remaining, no scheduled pill */}
          {skill.classesRequired ? (() => {
            const remaining = Math.max(0, skill.classesRequired - skill.classesCompleted)
            return (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <p className="font-mono text-[11px] uppercase tracking-wide text-moss">Classes</p>
                  <p className="font-display text-lg text-deep">
                    {skill.classesCompleted}/{skill.classesRequired}
                  </p>
                </div>
                <div className="w-full h-2 bg-paper-dim rounded-full overflow-hidden mb-3">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all"
                    style={{ width: `${skill.classProgressPercent}%` }}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 bg-emerald-50 text-emerald-700">
                    {skill.classesCompleted} completed
                  </span>
                  {remaining > 0 ? (
                    <span className="font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 bg-amber-50 text-amber-700">
                      {remaining} remaining
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 bg-emerald-50 text-emerald-700">
                      🎉 All done!
                    </span>
                  )}
                </div>
              </div>
            )
          })() : (
            skill.classesCompleted > 0 && (
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wide text-moss mb-2">Classes</p>
                <div className="flex flex-wrap gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 bg-emerald-50 text-emerald-700">
                    {skill.classesCompleted} completed
                  </span>
                </div>
              </div>
            )
          )}
        </div>
      ))}
    </div>
  )
}

// -----------------------------------------------------------------------
// My Sessions — bookings the learner has made with mentors. Covers the
// whole lifecycle: pending (waiting on mentor), confirmed (upcoming),
// declined/cancelled/completed (history).
// -----------------------------------------------------------------------
const bookingStatusStyle = {
  pending: "bg-amber-50 text-amber-700",
  accepted: "bg-sky-50 text-sky-700",
  confirmed: "bg-emerald-50 text-emerald-700",
  declined: "bg-coral/10 text-coral-dim",
  cancelled: "bg-paper-dim text-moss",
  completed: "bg-deep/5 text-deep",
}
const bookingStatusLabel = {
  pending: "Waiting on mentor",
  accepted: "Accepted — pick a time",
  confirmed: "Scheduled",
  declined: "Declined",
  cancelled: "Cancelled",
  completed: "Completed",
}

const MySessions = () => {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [actioningId, setActioningId] = useState(null)
  const [schedulingId, setSchedulingId] = useState(null)
  // ── search & filter state ──
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")

  const fetchBookings = async () => {
    setLoading(true)
    setError("")
    try {
      const { data } = await api.get("/bookings/learner")
      setBookings(data.bookings)
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your sessions")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBookings()
  }, [])

  const handleCancel = async (id) => {
    setActioningId(id)
    try {
      await api.put(`/bookings/${id}/cancel`)
      fetchBookings()
    } catch (err) {
      setError(err.response?.data?.message || "Could not cancel this session")
    } finally {
      setActioningId(null)
    }
  }

  if (loading) return <p className="font-body text-moss">Loading…</p>
  if (error) return <Banner type="error">{error}</Banner>

  // ── client-side filtering ──
  const q = search.trim().toLowerCase()
  const filtered = bookings.filter((b) => {
    const matchesSearch =
      !q ||
      b.skill?.title?.toLowerCase().includes(q) ||
      b.mentor?.username?.toLowerCase().includes(q)
    const matchesStatus = !statusFilter || b.status === statusFilter
    return matchesSearch && matchesStatus
  })

  if (bookings.length === 0) {
    return (
      <EmptyState
        icon="📅"
        title="Nothing here yet"
        description="Enroll in a skill from Explore Skills, and it'll show up here once you send the request."
      />
    )
  }

  return (
    <div className="space-y-4">
      {/* ── Search & Filter bar ── */}
      <div className="flex flex-wrap gap-3 mb-2">
        <div className="relative flex-1 min-w-[200px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-moss/50 text-sm pointer-events-none">🔍</span>
          <input
            id="sessions-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by skill or mentor name…"
            className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink
                       placeholder:text-moss/50 focus:outline-none focus:ring-2 focus:ring-coral/40 focus:border-coral"
          />
        </div>
        <select
          id="sessions-status-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink
                     focus:outline-none focus:ring-2 focus:ring-coral/40 focus:border-coral"
        >
          <option value="">All statuses</option>
          <option value="pending">Waiting on mentor</option>
          <option value="accepted">Accepted — pick a time</option>
          <option value="confirmed">Scheduled</option>
          <option value="completed">Completed</option>
          <option value="declined">Declined</option>
          <option value="cancelled">Cancelled</option>
        </select>
        {(search || statusFilter) && (
          <button
            onClick={() => { setSearch(""); setStatusFilter("") }}
            className="px-3 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-sm text-moss hover:text-coral hover:border-coral/40 transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="No sessions match"
          description="Try a different search or clear the filters."
        />
      ) : (
        filtered.map((booking) => (
          <div key={booking._id} className="bg-white border border-paper-dim rounded-2xl p-5">
            <div className="flex items-start justify-between gap-4 mb-2">
              <div>
                <p className="font-display text-lg text-ink">{booking.skill?.title}</p>
                <p className="font-body text-xs text-moss">
                  with {booking.mentor?.username}
                  {booking.status === "confirmed" &&
                    booking.scheduledDate &&
                    ` · ${new Date(booking.scheduledDate).toLocaleDateString(undefined, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })} at ${booking.scheduledTime}`}
                </p>
              </div>
              <span
                className={`font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 shrink-0 ${bookingStatusStyle[booking.status]}`}
              >
                {bookingStatusLabel[booking.status]}
              </span>
            </div>

            {/* Live countdown / status badge */}
            {(booking.status === "confirmed" || booking.status === "completed") && (
              <div className="mb-3">
                <SessionStatusBadge
                  scheduledDate={booking.scheduledDate}
                  scheduledTime={booking.scheduledTime}
                  status={booking.status}
                />
              </div>
            )}

            {booking.learnerNote && (
              <p className="font-body text-sm text-moss mb-2">Your note: "{booking.learnerNote}"</p>
            )}
            {booking.mentorResponse && (
              <p className="font-body text-sm text-ink mb-2">
                Mentor said: "{booking.mentorResponse}"
              </p>
            )}

            {["pending", "accepted", "confirmed"].includes(booking.status) && (
              <div className="flex gap-3 mt-2 flex-wrap">
                {booking.status === "accepted" && (
                  <Button
                    variant="primary"
                    className="w-auto px-5"
                    onClick={() => setSchedulingId(schedulingId === booking._id ? null : booking._id)}
                  >
                    {schedulingId === booking._id ? "Close" : "Schedule Class"}
                  </Button>
                )}
                {booking.status === "confirmed" && (
                  <Link to={`/session/${booking._id}`}>
                    <Button variant="primary" className="w-auto px-5">
                      Join Live Session
                    </Button>
                  </Link>
                )}
                <Button
                  variant="outline"
                  className="w-auto px-5"
                  disabled={actioningId === booking._id}
                  onClick={() => handleCancel(booking._id)}
                >
                  {actioningId === booking._id ? "Cancelling…" : "Cancel"}
                </Button>
              </div>
            )}

            {schedulingId === booking._id && (
              <BookSessionForm
                bookingId={booking._id}
                mentorId={booking.mentor?._id}
                onScheduled={() => {
                  setSchedulingId(null)
                  fetchBookings()
                }}
                onCancel={() => setSchedulingId(null)}
              />
            )}

            {booking.status === "completed" && (
              <Link to={`/session/${booking._id}`} className="font-body text-xs text-coral hover:underline">
                View session summary & feedback →
              </Link>
            )}
          </div>
        ))
      )}
    </div>
  )
}

// -----------------------------------------------------------------------
// My Assignments — the in-platform practice environment. Tasks a mentor
// assigned, worked on right here (code editor + sandbox grading, or a proof
// link for non-technical tasks) instead of submitting files from outside.
// -----------------------------------------------------------------------
const taskStatusStyle = {
  assigned: "bg-amber-50 text-amber-700",
  submitted: "bg-deep/5 text-deep",
  approved: "bg-emerald-50 text-emerald-700",
  changes_requested: "bg-coral/10 text-coral-dim",
}
const taskStatusLabel = {
  assigned: "Not started",
  submitted: "Submitted — awaiting review",
  approved: "Approved",
  changes_requested: "Changes requested",
}

const MyPracticeTasks = () => {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [openTaskId, setOpenTaskId] = useState(null)
  const [arenaTask, setArenaTask] = useState(null)
  // ── search & filter state ──
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [typeFilter, setTypeFilter] = useState("")

  const fetchTasks = async () => {
    setLoading(true)
    try {
      const { data } = await api.get("/practice/tasks/learner")
      setTasks(data.tasks)
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your practice tasks")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTasks()
  }, [])

  if (loading) return <p className="font-body text-moss">Loading…</p>
  if (error) return <Banner type="error">{error}</Banner>

  // ── client-side filtering ──
  const q = search.trim().toLowerCase()
  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      !q ||
      t.title?.toLowerCase().includes(q) ||
      t.skill?.title?.toLowerCase().includes(q) ||
      t.mentor?.username?.toLowerCase().includes(q)
    const matchesStatus = !statusFilter || t.status === statusFilter
    const matchesType = !typeFilter || t.taskType === typeFilter
    return matchesSearch && matchesStatus && matchesType
  })

  if (tasks.length === 0) {
    return (
      <EmptyState
        icon="📝"
        title="No practice tasks yet"
        description="When a mentor assigns you a hands-on task, it'll show up here — worked on right in the platform, no outside files needed."
      />
    )
  }

  return (
    <div className="space-y-4">
      {/* ── Search & Filter bar ── */}
      <div className="flex flex-wrap gap-3 mb-2">
        <div className="relative flex-1 min-w-[200px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-moss/50 text-sm pointer-events-none">🔍</span>
          <input
            id="assignments-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by task title, skill, or mentor…"
            className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink
                       placeholder:text-moss/50 focus:outline-none focus:ring-2 focus:ring-coral/40 focus:border-coral"
          />
        </div>
        <select
          id="assignments-status-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink
                     focus:outline-none focus:ring-2 focus:ring-coral/40 focus:border-coral"
        >
          <option value="">All statuses</option>
          <option value="assigned">Not started</option>
          <option value="submitted">Awaiting review</option>
          <option value="approved">Approved</option>
          <option value="changes_requested">Changes requested</option>
        </select>
        <select
          id="assignments-type-filter"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink
                     focus:outline-none focus:ring-2 focus:ring-coral/40 focus:border-coral"
        >
          <option value="">All types</option>
          <option value="code">Code tasks</option>
          <option value="submission">Submission tasks</option>
        </select>
        {(search || statusFilter || typeFilter) && (
          <button
            onClick={() => { setSearch(""); setStatusFilter(""); setTypeFilter("") }}
            className="px-3 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-sm text-moss hover:text-coral hover:border-coral/40 transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      <p className="font-body text-sm text-moss">
        Practice tasks your mentors have assigned. Work on them directly here — code runs in a sandbox with instant feedback.
      </p>

      {filteredTasks.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="No tasks match"
          description="Try a different search or clear the filters."
        />
      ) : (
        filteredTasks.map((task) => (
          <div key={task._id} className="bg-white border border-paper-dim rounded-2xl overflow-hidden">
            <button
              onClick={() => setOpenTaskId(openTaskId === task._id ? null : task._id)}
              className="w-full text-left p-5 flex items-center justify-between gap-4"
            >
              <div>
                <p className="font-display text-lg text-ink">{task.title}</p>
                <p className="font-body text-xs text-moss">
                  {task.skill?.title} · from {task.mentor?.username} · {task.taskType === "code" ? "Code task" : "Submission task"}
                </p>
              </div>
              <span className={`font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 shrink-0 ${taskStatusStyle[task.status]}`}>
                {taskStatusLabel[task.status]}
              </span>
            </button>
            {openTaskId === task._id && (
              <div className="border-t border-paper-dim p-5">
                {task.taskType === "code" ? (
                  <div className="flex flex-col items-start gap-3">
                    <p className="font-body text-sm text-moss">
                      Launch the full Online Judge interface to write code, select language, test against sample cases, and submit to the automated judge.
                    </p>
                    <button
                      type="button"
                      onClick={() => setArenaTask(task)}
                      className="px-5 py-2.5 rounded-xl bg-deep text-paper font-body font-semibold text-sm hover:bg-deep-light transition-colors flex items-center gap-2"
                    >
                      ⚡ Open Coding Arena
                    </button>
                    {task.latestSubmission && (
                      <div className="mt-2 p-3 bg-paper/50 rounded-xl border border-paper-dim w-full text-xs font-mono">
                        <p className="text-moss font-body font-medium mb-1">Latest Submission</p>
                        <p>Status: <span className="font-bold">{task.latestSubmission.verdict || task.latestSubmission.mentorDecision || "Submitted"}</span></p>
                        {task.latestSubmission.score != null && <p>Score: {task.latestSubmission.score}%</p>}
                        {task.latestSubmission.language && <p>Language: {task.latestSubmission.language}</p>}
                      </div>
                    )}
                  </div>
                ) : (
                  <TaskWorkspace task={task} onSubmitted={fetchTasks} />
                )}
              </div>
            )}
          </div>
        ))
      )}

      {arenaTask && (
        <JudgeArena
          task={arenaTask}
          onClose={() => {
            setArenaTask(null)
            fetchTasks()
          }}
        />
      )}
    </div>
  )
}

const TaskWorkspace = ({ task, onSubmitted }) => {
  const [code, setCode] = useState(task.latestSubmission?.code || task.starterCode || "")
  const [proofUrl, setProofUrl] = useState(task.latestSubmission?.proofUrl || "")
  const [running, setRunning] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [runResult, setRunResult] = useState(null)
  const [error, setError] = useState("")
  const [justSubmitted, setJustSubmitted] = useState(false)

  // The parent list re-fetches after a submission (onSubmitted -> fetchTasks),
  // but this component doesn't remount when that happens - it's the same
  // position in the tree, just with a fresh `task` prop. Without this sync,
  // `code`/`proofUrl` stayed frozen at whatever they were on first open, so a
  // just-submitted assignment could look like it hadn't gone through even
  // though the mentor's side (and the status badge above) had already
  // updated. Re-sync whenever the latest submission actually changes.
  useEffect(() => {
    setCode(task.latestSubmission?.code || task.starterCode || "")
    setProofUrl(task.latestSubmission?.proofUrl || "")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task.latestSubmission?._id])

  const handleRun = async () => {
    setRunning(true)
    setError("")
    try {
      const { data } = await api.post(`/practice/tasks/${task._id}/run-sample`, { code })
      setRunResult(data)
    } catch (err) {
      setError(err.response?.data?.message || "Could not run your code")
    } finally {
      setRunning(false)
    }
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    setError("")
    try {
      await api.post(`/practice/tasks/${task._id}/submit`, { code })
      setJustSubmitted(true)
      onSubmitted()
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit")
    } finally {
      setSubmitting(false)
    }
  }

  // Submission tasks (non-technical): either a real file (recorded live or
  // picked from device) uploaded as multipart/form-data, or a pasted link -
  // same as before, just now with two better options alongside it.
  const handleSubmitFile = async (file) => {
    setSubmitting(true)
    setError("")
    try {
      const formData = new FormData()
      formData.append("file", file)
      await api.post(`/practice/tasks/${task._id}/submit-file`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      setJustSubmitted(true)
      onSubmitted()
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit your file")
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmitLink = async (url) => {
    setSubmitting(true)
    setError("")
    try {
      await api.post(`/practice/tasks/${task._id}/submit`, { proofUrl: url })
      setJustSubmitted(true)
      onSubmitted()
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit your link")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <p className="font-body text-sm text-ink whitespace-pre-wrap mb-4">{task.instructions}</p>

      {justSubmitted && task.status === "submitted" && (
        <Banner type="success">Submitted — your mentor will review it and you'll be notified.</Banner>
      )}

      {task.latestSubmission?.mentorFeedback && (
        <Banner type={task.latestSubmission.mentorDecision === "approved" ? "success" : "info"}>
          <span className="font-semibold">Mentor feedback: </span>
          {task.latestSubmission.mentorFeedback}
        </Banner>
      )}

      {error && <Banner type="error">{error}</Banner>}

      {task.taskType === "code" ? (
        <>
          {task.testCases.length > 0 && (
            <div className="mb-3">
              <p className="font-mono text-xs uppercase text-moss/70 mb-1.5">Sample cases</p>
              <div className="space-y-1.5">
                {task.testCases.map((tc) => (
                  <div key={tc._id} className="font-mono text-xs bg-paper rounded-lg px-3 py-2">
                    solve({tc.input}) → {tc.expectedOutput}
                  </div>
                ))}
              </div>
            </div>
          )}
          <CodeEditor value={code} onChange={setCode} height="260px" />

          {runResult && (
            <div className="mt-3 space-y-1.5">
              {runResult.fatalError ? (
                <p className="font-body text-sm text-coral-dim">{runResult.fatalError}</p>
              ) : (
                runResult.results.map((r, i) => (
                  <div key={i} className={`font-mono text-xs rounded-lg px-3 py-2 ${r.passed ? "bg-emerald-50 text-emerald-700" : "bg-coral/10 text-coral-dim"}`}>
                    {r.passed ? "✓ passed" : `✗ got ${r.actual ?? "error: " + r.error}`}
                  </div>
                ))
              )}
            </div>
          )}

          {task.latestSubmission?.score !== undefined && task.latestSubmission?.score !== null && (
            <p className="font-body text-sm text-moss mt-3">
              Last auto-graded score: <span className="font-semibold text-ink">{task.latestSubmission.score}%</span>
            </p>
          )}

          <div className="flex gap-3 mt-4">
            <Button variant="outline" className="w-auto px-6" disabled={running} onClick={handleRun}>
              {running ? "Running…" : "Run Sample"}
            </Button>
            <Button variant="primary" className="w-auto px-6" disabled={submitting} onClick={handleSubmit}>
              {submitting ? "Submitting…" : "Submit"}
            </Button>
          </div>
        </>
      ) : (
        <RecordUploadPanel
          onSubmitFile={handleSubmitFile}
          onSubmitLink={handleSubmitLink}
          submitting={submitting}
          existingProofUrl={
            proofUrl ? (proofUrl.startsWith("/uploads") ? getServerOrigin() + proofUrl : proofUrl) : null
          }
        />
      )}
    </div>
  )
}

export default LearnerDashboard
