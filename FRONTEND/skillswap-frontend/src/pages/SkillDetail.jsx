import { useEffect, useState, useCallback } from "react"
import { useParams, Link } from "react-router-dom"
import DashboardShell from "../components/DashboardShell.jsx"
import BookSessionForm from "../components/BookSessionForm.jsx"
import { Button, Banner } from "../components/FormField.jsx"
import { useAuth } from "../context/AuthContext.jsx"
import api from "../api/axios.js"

const levelLabel = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" }

const verificationColor = {
  unverified: "bg-paper-dim text-moss",
  pending: "bg-amber-50 text-amber-700",
  verified: "bg-emerald-50 text-emerald-700",
  rejected: "bg-coral/10 text-coral-dim",
}
const verificationLabel = {
  unverified: "Unverified",
  pending: "Pending review",
  verified: "✓ Verified",
  rejected: "Not verified",
}

const sessionStatusStyle = {
  confirmed: "bg-emerald-50 text-emerald-700",
  completed: "bg-deep/5 text-deep",
}
const sessionStatusLabel = {
  confirmed: "Upcoming",
  completed: "Completed",
}

// Everything a learner needs to decide whether to enroll: who teaches it,
// whether the mentor/skill is verified, a short bio, how long the course
// runs, and the full syllabus - all filled in by the mentor when they added
// the skill. Enrolling here is request-only the first time (no date/time);
// scheduling happens afterwards, once the mentor accepts. Once approved for
// this skill, this page also doubles as the place to book (or re-book)
// individual classes any time, without needing the mentor to re-approve.
const SkillDetail = () => {
  const { id } = useParams()
  const { user } = useAuth()

  const [skill, setSkill] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [myBookings, setMyBookings] = useState([])
  const [bookingsLoaded, setBookingsLoaded] = useState(false)

  const [note, setNote] = useState("")
  const [enrolling, setEnrolling] = useState(false)
  const [enrollError, setEnrollError] = useState("")

  const [schedulingBookingId, setSchedulingBookingId] = useState(null)
  const [actioningId, setActioningId] = useState(null)
  const [actionError, setActionError] = useState("")

  const loadSkill = useCallback(() => {
    let cancelled = false
    setLoading(true)
    setError("")
    api
      .get(`/skills/${id}`)
      .then(({ data }) => {
        if (!cancelled) setSkill(data.skill)
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || "Could not load this skill")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => loadSkill(), [loadSkill])

  const loadMyBookings = useCallback(() => {
    api
      .get("/bookings/learner")
      .then(({ data }) => {
        setMyBookings(data.bookings.filter((b) => (b.skill?._id || b.skill) === id))
      })
      .catch(() => {
        // Non-fatal - the page still works as a plain skill details view,
        // just without any enrolled-state awareness.
      })
      .finally(() => setBookingsLoaded(true))
  }, [id])

  useEffect(() => {
    loadMyBookings()
  }, [loadMyBookings])

  const handleEnroll = async (e) => {
    e.preventDefault()
    setEnrolling(true)
    setEnrollError("")
    try {
      const { data } = await api.post("/bookings", { skillId: id, learnerNote: note })
      setNote("")
      loadMyBookings()
      // Already an approved mentee for this skill - go straight into
      // scheduling the new class instead of showing a "request sent" state.
      if (data.alreadyEnrolled && data.booking?._id) {
        setSchedulingBookingId(data.booking._id)
      }
    } catch (err) {
      setEnrollError(err.response?.data?.message || "Could not send this request")
    } finally {
      setEnrolling(false)
    }
  }

  const handleCancelBooking = async (bookingId) => {
    setActioningId(bookingId)
    setActionError("")
    try {
      await api.put(`/bookings/${bookingId}/cancel`)
      loadMyBookings()
    } catch (err) {
      setActionError(err.response?.data?.message || "Could not cancel this")
    } finally {
      setActioningId(null)
    }
  }

  if (loading) {
    return (
      <DashboardShell>
        <p className="font-body text-moss">Loading…</p>
      </DashboardShell>
    )
  }

  if (error || !skill) {
    return (
      <DashboardShell>
        <Banner type="error">{error || "Skill not found"}</Banner>
        <Link to="/learn" className="font-body text-sm text-coral hover:underline">
          ← Back to Explore Skills
        </Link>
      </DashboardShell>
    )
  }

  const mentor = skill.user
  const isOwnSkill = mentor?._id === user?.id || mentor?.id === user?.id
  const status = skill.verificationStatus || "unverified"

  const pendingBooking = myBookings.find((b) => b.status === "pending")
  const acceptedBooking = myBookings.find((b) => b.status === "accepted")
  const confirmedBookings = myBookings
    .filter((b) => b.status === "confirmed")
    .sort((a, b) => new Date(a.scheduledDate) - new Date(b.scheduledDate))
  const completedBookings = myBookings.filter((b) => b.status === "completed")
  const hasPriorApproval = myBookings.some((b) => ["accepted", "confirmed", "completed"].includes(b.status))
  const mostRecentDeclined = !hasPriorApproval && !pendingBooking
    ? [...myBookings].filter((b) => b.status === "declined").sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0]
    : null
  const canRequestNewClass = bookingsLoaded && hasPriorApproval && !pendingBooking && !acceptedBooking

  return (
    <DashboardShell>
      <Link to="/learn" className="font-body text-sm text-moss hover:text-coral mb-6 inline-block">
        ← Back to Explore Skills
      </Link>

      {/* Skill header */}
      <div className="bg-white border border-paper-dim rounded-2xl p-8 mb-6">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-3">
          <div>
            <p className="font-mono text-xs text-moss mb-1">{skill.category}</p>
            <h1 className="font-display text-3xl text-ink">{skill.title}</h1>
          </div>
          <div className="flex flex-col items-end gap-2 shrink-0">
            <span className="font-mono text-[11px] uppercase tracking-wide bg-paper-dim/60 text-ink rounded-full px-2.5 py-1">
              {levelLabel[skill.level] || skill.level}
            </span>
            <span
              className={`font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 ${verificationColor[status]}`}
            >
              {verificationLabel[status]}
            </span>
          </div>
        </div>
        {skill.description && <p className="font-body text-ink">{skill.description}</p>}
      </div>

      {/* Mentor card */}
      {mentor && (
        <div className="bg-white border border-paper-dim rounded-2xl p-6 mb-6">
          <p className="font-mono text-xs uppercase tracking-wide text-moss mb-3">Taught by</p>
          <Link to={`/mentors/${mentor._id || mentor.id}`} className="flex items-start gap-4 hover:opacity-80 transition-opacity">
            {mentor.avatar ? (
              <img
                src={mentor.avatar}
                alt=""
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-deep text-paper flex items-center justify-center font-display text-xl shrink-0">
                {mentor.username?.[0]?.toUpperCase() || "?"}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <p className="font-display text-lg text-ink">{mentor.username}</p>
                {mentor.isVerified && (
                  <span className="font-mono text-[11px] text-emerald-700">✓ verified account</span>
                )}
              </div>
              {mentor.location && <p className="font-body text-xs text-moss mb-1">{mentor.location}</p>}
              <p className="font-body text-sm text-moss">
                {mentor.bio || <span className="italic text-moss/60">This mentor hasn't added a bio yet.</span>}
              </p>
            </div>
          </Link>
        </div>
      )}

      {/* Duration */}
      {(skill.durationWeeks || skill.daysPerWeek) && (
        <div className="bg-white border border-paper-dim rounded-2xl p-6 mb-6 flex flex-wrap gap-8">
          {skill.durationWeeks && (
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wide text-moss mb-1">Course length</p>
              <p className="font-display text-xl text-ink">
                {skill.durationWeeks} {skill.durationWeeks === 1 ? "week" : "weeks"}
              </p>
            </div>
          )}
          {skill.daysPerWeek && (
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wide text-moss mb-1">Commitment</p>
              <p className="font-display text-xl text-ink">
                {skill.daysPerWeek} {skill.daysPerWeek === 1 ? "day" : "days"} / week
              </p>
            </div>
          )}
          {skill.durationWeeks && skill.daysPerWeek && (
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wide text-moss mb-1">Total classes</p>
              <p className="font-display text-xl text-ink">{skill.durationWeeks * skill.daysPerWeek}</p>
            </div>
          )}
        </div>
      )}

      {/* Syllabus */}
      {skill.syllabus && skill.syllabus.length > 0 && (
        <div className="bg-white border border-paper-dim rounded-2xl p-6 mb-6">
          <p className="font-display text-lg text-ink mb-4">Syllabus</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-paper-dim">
                  <th className="font-mono text-[11px] uppercase tracking-wide text-moss pb-2 pr-4 w-20">Week</th>
                  <th className="font-mono text-[11px] uppercase tracking-wide text-moss pb-2 pr-4">Topic</th>
                  <th className="font-mono text-[11px] uppercase tracking-wide text-moss pb-2">Description</th>
                </tr>
              </thead>
              <tbody>
                {[...skill.syllabus]
                  .sort((a, b) => a.week - b.week)
                  .map((row, i) => (
                    <tr key={i} className="border-b border-paper-dim/60 last:border-0">
                      <td className="font-body text-sm text-ink py-2.5 pr-4 align-top">{row.week}</td>
                      <td className="font-body text-sm font-medium text-ink py-2.5 pr-4 align-top">{row.topic}</td>
                      <td className="font-body text-sm text-moss py-2.5 align-top">{row.description}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Your classes for this skill - only once there's some enrollment history */}
      {(confirmedBookings.length > 0 || completedBookings.length > 0) && (
        <div className="bg-white border border-paper-dim rounded-2xl p-6 mb-6">
          <p className="font-display text-lg text-ink mb-4">Your classes with {mentor?.username}</p>
          {actionError && <Banner type="error">{actionError}</Banner>}
          <div className="space-y-3">
            {[...confirmedBookings, ...completedBookings].map((b) => (
              <div
                key={b._id}
                className="flex items-center justify-between gap-4 border border-paper-dim rounded-xl px-4 py-3"
              >
                <div>
                  <p className="font-body text-sm text-ink">
                    {b.scheduledDate
                      ? new Date(b.scheduledDate).toLocaleDateString(undefined, {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })
                      : "Date not set"}
                    {b.scheduledTime && ` at ${b.scheduledTime}`}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 ${sessionStatusStyle[b.status]}`}
                  >
                    {sessionStatusLabel[b.status]}
                  </span>
                  {b.status === "confirmed" && (
                    <>
                      <Link to={`/session/${b._id}`} className="font-body text-xs font-semibold text-coral hover:underline">
                        Join session
                      </Link>
                      <button
                        onClick={() => handleCancelBooking(b._id)}
                        disabled={actioningId === b._id}
                        className="font-body text-xs text-moss hover:text-coral-dim"
                      >
                        {actioningId === b._id ? "Cancelling…" : "Cancel"}
                      </button>
                    </>
                  )}
                  {b.status === "completed" && (
                    <Link to={`/session/${b._id}`} className="font-body text-xs font-semibold text-coral hover:underline">
                      View summary
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Enroll / schedule / book another class */}
      <div className="bg-white border border-paper-dim rounded-2xl p-6">
        {isOwnSkill ? (
          <Banner type="info">This is your own skill listing.</Banner>
        ) : pendingBooking ? (
          <Banner type="info">
            Request sent! {mentor?.username} will review your profile and accept or decline. Once
            accepted, you'll be able to pick a class time right here.
          </Banner>
        ) : acceptedBooking ? (
          <>
            <Banner type="success">
              {mentor?.username} accepted your request — pick a time for your class below.
            </Banner>
            <BookSessionForm
              bookingId={acceptedBooking._id}
              mentorId={mentor?._id || mentor?.id}
              onScheduled={loadMyBookings}
              onCancel={() => {}}
            />
          </>
        ) : schedulingBookingId ? (
          <BookSessionForm
            bookingId={schedulingBookingId}
            mentorId={mentor?._id || mentor?.id}
            onScheduled={() => {
              setSchedulingBookingId(null)
              loadMyBookings()
            }}
            onCancel={() => setSchedulingBookingId(null)}
          />
        ) : canRequestNewClass ? (
          <div>
            <p className="font-display text-lg text-ink mb-1">Book another class</p>
            <p className="font-body text-sm text-moss mb-4">
              You're already enrolled in this course with {mentor?.username} — book your next class
              whenever you're ready.
            </p>
            {enrollError && <Banner type="error">{enrollError}</Banner>}
            <Button variant="primary" className="w-auto px-6" disabled={enrolling} onClick={handleEnroll}>
              {enrolling ? "Setting up…" : "Book a Class"}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleEnroll}>
            <p className="font-display text-lg text-ink mb-1">Enroll in this skill</p>
            <p className="font-body text-sm text-moss mb-4">
              Send a request to {mentor?.username}. They'll review your profile before accepting -
              you'll pick a class time afterwards.
            </p>
            {mostRecentDeclined && (
              <Banner type="info">
                Your previous request was declined
                {mostRecentDeclined.mentorResponse ? `: "${mostRecentDeclined.mentorResponse}"` : "."} You can send
                another one below.
              </Banner>
            )}
            {enrollError && <Banner type="error">{enrollError}</Banner>}
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Introduce yourself — why you want to learn this (optional)"
              className="w-full px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink
                         placeholder:text-moss/50 focus:outline-none focus:ring-2 focus:ring-coral/40
                         focus:border-coral transition-colors resize-none mb-4"
            />
            <Button type="submit" variant="primary" className="w-auto px-6" disabled={enrolling}>
              {enrolling ? "Sending…" : "Enroll"}
            </Button>
          </form>
        )}
      </div>
    </DashboardShell>
  )
}

export default SkillDetail
