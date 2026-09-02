import { useEffect, useState, useRef } from "react"
import { Link } from "react-router-dom"
import DashboardShell from "../components/DashboardShell.jsx"
import Tabs from "../components/Tabs.jsx"
import SkillCard from "../components/SkillCard.jsx"
import EmptyState from "../components/EmptyState.jsx"
import CodeEditor from "../components/CodeEditor.jsx"
import { Button, Banner } from "../components/FormField.jsx"
import api, { getServerOrigin } from "../api/axios.js"

// ── Session status live badge ────────────────────────────────────────────────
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

  const [year, month, day] = new Date(scheduledDate).toISOString().split("T")[0].split("-").map(Number)
  const [hour, min] = scheduledTime.split(":").map(Number)
  const startMs = new Date(year, month - 1, day, hour, min, 0).getTime()
  const endMs = startMs + 60 * 60 * 1000

  const diff = startMs - now

  if (now >= startMs && now <= endMs) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide rounded-full px-3 py-1 bg-red-500/10 text-red-500 ring-1 ring-red-500/30 animate-pulse">
        🔴 Session is Live!
      </span>
    )
  }

  if (now > endMs) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide rounded-full px-3 py-1 bg-amber-50 text-amber-700">
        ⏳ Session window passed
      </span>
    )
  }

  const totalSec = Math.floor(diff / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  const label = h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${s}s` : `${s}s`
  const isImminent = diff < 15 * 60 * 1000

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

import AICodingAssessmentBuilder from "../components/assessment/AICodingAssessmentBuilder.jsx"

const TABS = [
  { id: "my-skills", label: "My Skills" },
  // { id: "ai-assessments", label: "⚡ AI Coding Assessments" },
  { id: "availability", label: "My Availability" },
  { id: "requests", label: "Mentee Requests" },
  { id: "sessions", label: "Sessions" },
  { id: "practice-tasks", label: "Practice Tasks" },
  // Peer review is disabled as of now - the AI knowledge check (5 MCQs,
  // 60% to pass) is the verification gate on the non-technical path
  // instead. Uncomment to bring peer review back (also uncomment the
  // routes/controller code - see verificationController.js).
  // { id: "peer-review", label: "Peer Review" },
]

const MentorDashboard = () => {
  const [active, setActive] = useState("my-skills")
  // Set when "Assign Practice" is clicked on a confirmed session - carries the
  // booking's skill/learner/id over to the Practice Tasks tab so the form
  // opens pre-filled instead of the mentor re-picking everything by hand.
  const [prefillTask, setPrefillTask] = useState(null)

  const goAssignPractice = (booking) => {
    setPrefillTask({
      bookingId: booking._id,
      skillTitle: booking.skill?.title,
      learnerUsername: booking.learner?.username,
    })
    setActive("practice-tasks")
  }

  return (
    <DashboardShell>
      <div className="mb-2">
        <h1 className="font-display text-3xl text-ink mb-1">Mentor Hub</h1>
        <p className="font-body text-moss">Manage what you teach, and everything tied to your mentees.</p>
      </div>

      <Tabs tabs={TABS} active={active} onChange={setActive} />

      {active === "my-skills" && <MySkills />}
      {active === "ai-assessments" && <MentorAIAssessments />}
      {active === "availability" && <MyAvailability />}
      {active === "requests" && <MenteeRequests />}
      {active === "sessions" && <MentorSessions onAssignPractice={goAssignPractice} />}
      {active === "practice-tasks" && (
        <PracticeTasksMentor prefillTask={prefillTask} onPrefillConsumed={() => setPrefillTask(null)} />
      )}
      {/* Peer review disabled as of now - see TABS above */}
      {/* {active === "peer-review" && <PeerReviewQueue />} */}
    </DashboardShell>
  )
}

const MentorAIAssessments = () => {
  const [showBuilder, setShowBuilder] = useState(false)
  const [assessments, setAssessments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const fetchAssessments = async () => {
    setLoading(true)
    try {
      const { data } = await api.get("/assessments/mentor")
      setAssessments(data.assessments)
    } catch (err) {
      setError(err.response?.data?.message || "Could not load assessments")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAssessments()
  }, [])

  return (
    <div>
      <div className="grid grid-cols-[1fr_auto] items-center gap-4 mb-6">
        <p className="font-body text-sm text-moss">
          Create AI-powered coding assessments without writing questions manually. AI generates full problems with sample & hidden test cases.
        </p>
        <button
          type="button"
          onClick={() => setShowBuilder((s) => !s)}
          className="whitespace-nowrap px-5 py-2.5 rounded-lg bg-deep text-paper font-body font-semibold text-sm hover:bg-deep-light transition-colors"
        >
          {showBuilder ? "Close Builder" : "⚡ Create AI Assessment"}
        </button>
      </div>

      {error && <Banner type="error">{error}</Banner>}

      {showBuilder && (
        <AICodingAssessmentBuilder
          onCreated={() => {
            setShowBuilder(false)
            fetchAssessments()
          }}
          onCancel={() => setShowBuilder(false)}
        />
      )}

      {loading ? (
        <p className="font-body text-moss">Loading assessments…</p>
      ) : assessments.length === 0 ? (
        <EmptyState
          icon="⚡"
          title="No AI Assessments created yet"
          description="Click 'Create AI Assessment' to let AI generate coding problems and publish assessments automatically."
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {assessments.map((a) => (
            <div key={a._id} className="bg-white border border-paper-dim rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="font-display font-bold text-ink text-lg">{a.title}</h3>
                  <span className="font-mono text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                    {a.difficulty}
                  </span>
                </div>
                <p className="font-mono text-xs text-moss mb-3">{a.skill?.title}</p>
                <p className="font-body text-xs text-moss line-clamp-2 mb-4">{a.description || "No description provided."}</p>
              </div>

              <div className="border-t border-paper-dim pt-3 flex items-center justify-between text-xs font-mono text-moss">
                <span>{a.questions?.length || 0} Questions</span>
                <span>⏱ {a.durationMinutes} min</span>
                <span className="text-deep font-bold">{a.totalMarks} pts</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// -----------------------------------------------------------------------
// My Skills - skills the mentor teaches (type: "teach"), full CRUD
// -----------------------------------------------------------------------
const EMPTY_FORM = { title: "", category: "", level: "beginner", description: "", durationWeeks: "", daysPerWeek: "", totalClasses: "" }
const EMPTY_SYLLABUS = [{ week: 1, topic: "", description: "" }]

const SkillForm = ({ initial, initialSyllabus, onSubmit, submitting, submitLabel, onCancel }) => {
  const [form, setForm] = useState(initial || EMPTY_FORM)
  const [syllabus, setSyllabus] = useState(initialSyllabus || EMPTY_SYLLABUS)

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  const handleSyllabusRowChange = (i, field, value) =>
    setSyllabus((rows) => rows.map((row, idx) => (idx === i ? { ...row, [field]: value } : row)))
  const addRow = () => setSyllabus((rows) => [...rows, { week: rows.length + 1, topic: "", description: "" }])
  const removeRow = (i) => setSyllabus((rows) => rows.filter((_, idx) => idx !== i))

  const inputCls = "px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink placeholder:text-moss/50 focus:outline-none focus:ring-2 focus:ring-coral/40 focus:border-coral transition-colors"

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onSubmit(form, syllabus) }}
      className="bg-white border border-paper-dim rounded-2xl p-6 mb-6 grid sm:grid-cols-2 gap-4"
    >
      <input name="title" value={form.title} onChange={handleChange} placeholder="Skill name — e.g. React" required className={inputCls} />
      <input name="category" value={form.category} onChange={handleChange} placeholder="Category — e.g. Programming" required className={inputCls} />
      <select name="level" value={form.level} onChange={handleChange} className={inputCls}>
        <option value="beginner">Beginner-friendly</option>
        <option value="intermediate">Intermediate</option>
        <option value="advanced">Advanced</option>
      </select>
      <input name="description" value={form.description} onChange={handleChange} placeholder="What will you cover? (optional)" className={`${inputCls} sm:col-span-2`} />
      <input name="durationWeeks" type="number" min="1" value={form.durationWeeks} onChange={handleChange} placeholder="Course length in weeks (optional)" className={inputCls} />
      <input name="daysPerWeek" type="number" min="1" max="7" value={form.daysPerWeek} onChange={handleChange} placeholder="Days per week (optional)" className={inputCls} />
      <input
        name="totalClasses"
        type="number"
        min="1"
        value={form.totalClasses}
        onChange={handleChange}
        placeholder="Total no. of classes (overrides weeks × days)"
        className={`${inputCls} sm:col-span-2`}
      />

      <div className="sm:col-span-2">
        <p className="font-body text-sm font-medium text-ink mb-2">Syllabus (optional)</p>
        <div className="space-y-2">
          {syllabus.map((row, i) => (
            <div key={i} className="flex gap-2 items-start">
              <input type="number" min="1" value={row.week}
                onChange={(e) => handleSyllabusRowChange(i, "week", Number(e.target.value))}
                className="w-16 px-2 py-2 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink text-center"
                aria-label={`Week number for row ${i + 1}`}
              />
              <input value={row.topic} onChange={(e) => handleSyllabusRowChange(i, "topic", e.target.value)}
                placeholder="Topic — e.g. Intro to hooks"
                className="flex-1 px-3 py-2 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink placeholder:text-moss/50"
              />
              <input value={row.description} onChange={(e) => handleSyllabusRowChange(i, "description", e.target.value)}
                placeholder="Short description (optional)"
                className="flex-1 px-3 py-2 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink placeholder:text-moss/50"
              />
              <button type="button" onClick={() => removeRow(i)}
                className="px-2 py-2 font-body text-xs text-moss hover:text-coral-dim shrink-0">
                Remove
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={addRow} className="mt-2 font-body text-xs font-semibold text-coral hover:text-coral-dim">
          + Add week
        </button>
      </div>

      <div className="sm:col-span-2 flex gap-3">
        <Button type="submit" className="w-auto px-6" disabled={submitting}>
          {submitting ? "Saving…" : submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" className="w-auto px-6" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  )
}

const MySkills = () => {
  const [skills, setSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingSkill, setEditingSkill] = useState(null) // skill object being edited
  const [submitting, setSubmitting] = useState(false)

  const fetchMine = async () => {
    setLoading(true)
    try {
      const { data } = await api.get("/skills/mine", { params: { type: "teach" } })
      setSkills(data.skills)
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your skills")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchMine() }, [])

  const handleAdd = async (form, syllabus) => {
    if (!form.title.trim() || !form.category.trim()) return
    setSubmitting(true)
    setError("")
    setSuccess("")
    try {
      await api.post("/skills", {
        ...form,
        type: "teach",
        durationWeeks: form.durationWeeks || null,
        daysPerWeek: form.daysPerWeek || null,
        totalClasses: form.totalClasses || null,
        syllabus: syllabus.filter((row) => row.topic.trim()),
      })
      setShowAddForm(false)
      setSuccess("Skill added — it's now visible in Explore Skills")
      fetchMine()
    } catch (err) {
      setError(err.response?.data?.message || "Could not add that skill")
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = async (form, syllabus) => {
    if (!editingSkill || !form.title.trim() || !form.category.trim()) return
    setSubmitting(true)
    setError("")
    setSuccess("")
    try {
      await api.put(`/skills/${editingSkill._id}`, {
        ...form,
        durationWeeks: form.durationWeeks || null,
        daysPerWeek: form.daysPerWeek || null,
        totalClasses: form.totalClasses || null,
        syllabus: syllabus.filter((row) => row.topic.trim()),
      })
      setEditingSkill(null)
      setSuccess("Skill updated successfully")
      fetchMine()
    } catch (err) {
      setError(err.response?.data?.message || "Could not update that skill")
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    try {
      await api.delete(`/skills/${id}`)
      setSkills((s) => s.filter((sk) => sk._id !== id))
    } catch (err) {
      setError(err.response?.data?.message || "Could not remove that skill")
    }
  }

  const openEdit = (skill) => {
    setShowAddForm(false)
    setEditingSkill(skill)
  }

  return (
    <div>
      {/* ── Header bar: grid keeps description + button perfectly even ── */}
      <div className="grid grid-cols-[1fr_auto] items-center gap-4 mb-6">
        <p className="font-body text-sm text-moss">
          Skills you list here are publicly visible on Explore Skills and on your mentor profile.
        </p>
        <button
          type="button"
          onClick={() => { setShowAddForm((s) => !s); setEditingSkill(null) }}
          className="whitespace-nowrap px-5 py-2.5 rounded-lg bg-deep text-paper font-body font-semibold text-sm hover:bg-deep-light transition-colors"
        >
          {showAddForm ? "Cancel" : "+ Add a skill to teach"}
        </button>
      </div>

      {success && <Banner type="success">{success}</Banner>}
      {error && <Banner type="error">{error}</Banner>}

      {/* Add form */}
      {showAddForm && (
        <SkillForm
          submitLabel="Add Skill"
          submitting={submitting}
          onSubmit={handleAdd}
          onCancel={() => setShowAddForm(false)}
        />
      )}

      {/* Edit form — shown inline above the card grid */}
      {editingSkill && (
        <div className="mb-6">
          <p className="font-body text-sm font-semibold text-ink mb-3">Editing: {editingSkill.title}</p>
          <SkillForm
            initial={{
              title: editingSkill.title,
              category: editingSkill.category,
              level: editingSkill.level,
              description: editingSkill.description || "",
              durationWeeks: editingSkill.durationWeeks ?? "",
              daysPerWeek: editingSkill.daysPerWeek ?? "",
              totalClasses: editingSkill.totalClasses ?? "",
            }}
            initialSyllabus={
              editingSkill.syllabus?.length
                ? editingSkill.syllabus
                : [{ week: 1, topic: "", description: "" }]
            }
            submitLabel="Save Changes"
            submitting={submitting}
            onSubmit={handleEdit}
            onCancel={() => setEditingSkill(null)}
          />
        </div>
      )}

      {loading ? (
        <p className="font-body text-moss">Loading…</p>
      ) : skills.length === 0 ? (
        <EmptyState
          icon="🧑‍🏫"
          title="You haven't listed anything to teach yet"
          description="Add a skill so learners can find you in Explore Skills."
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {skills.map((skill) => (
            <SkillCard
              key={skill._id}
              skill={skill}
              onDelete={handleDelete}
              onEdit={openEdit}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// -----------------------------------------------------------------------
// My Availability - mentor sets recurring weekly time slots learners can
// book against. Simple day + start/end time rows, add/remove, save all at
// once (the backend replaces the mentor's full slot list on every save).
// -----------------------------------------------------------------------
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

const MyAvailability = () => {
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const fetchSlots = async () => {
    setLoading(true)
    try {
      const { data } = await api.get("/availability/mine")
      setSlots(
        data.slots.map((s) => ({ dayOfWeek: s.dayOfWeek, startTime: s.startTime, endTime: s.endTime }))
      )
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your availability")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSlots()
  }, [])

  const updateSlot = (idx, field, value) =>
    setSlots((s) => s.map((slot, i) => (i === idx ? { ...slot, [field]: value } : slot)))

  const addSlot = () =>
    setSlots((s) => [...s, { dayOfWeek: 1, startTime: "18:00", endTime: "20:00" }])

  const removeSlot = (idx) => setSlots((s) => s.filter((_, i) => i !== idx))

  const handleSave = async () => {
    setSaving(true)
    setError("")
    setSuccess("")
    try {
      await api.put("/availability/mine", { slots })
      setSuccess("Availability saved — learners can now book against these times")
    } catch (err) {
      setError(err.response?.data?.message || "Could not save your availability")
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p className="font-body text-moss">Loading…</p>

  return (
    <div className="max-w-2xl">
      <p className="font-body text-sm text-moss mb-6">
        Set the recurring weekly windows when you're free to teach. Learners booking a session
        with you can only pick a date/time that falls within one of these.
      </p>

      {success && <Banner type="success">{success}</Banner>}
      {error && <Banner type="error">{error}</Banner>}

      <div className="space-y-3 mb-5">
        {slots.map((slot, idx) => (
          <div key={idx} className="flex items-center gap-3 bg-white border border-paper-dim rounded-xl p-4">
            <select
              value={slot.dayOfWeek}
              onChange={(e) => updateSlot(idx, "dayOfWeek", Number(e.target.value))}
              className="px-3 py-2 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink"
            >
              {DAY_NAMES.map((name, i) => (
                <option key={i} value={i}>
                  {name}
                </option>
              ))}
            </select>
            <input
              type="time"
              value={slot.startTime}
              onChange={(e) => updateSlot(idx, "startTime", e.target.value)}
              className="px-3 py-2 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink"
            />
            <span className="font-body text-sm text-moss">to</span>
            <input
              type="time"
              value={slot.endTime}
              onChange={(e) => updateSlot(idx, "endTime", e.target.value)}
              className="px-3 py-2 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink"
            />
            <button
              onClick={() => removeSlot(idx)}
              className="font-body text-xs text-coral-dim hover:underline ml-auto"
            >
              Remove
            </button>
          </div>
        ))}
        {slots.length === 0 && (
          <p className="font-body text-sm text-moss/70 italic">
            No availability set yet — add a slot below.
          </p>
        )}
      </div>

      <div className="flex gap-3">
        <Button variant="outline" className="w-auto px-6" onClick={addSlot}>
          + Add a time slot
        </Button>
        <Button variant="primary" className="w-auto px-6" disabled={saving} onClick={handleSave}>
          {saving ? "Saving…" : "Save Availability"}
        </Button>
      </div>
    </div>
  )
}

// -----------------------------------------------------------------------
// Mentee Requests - pending bookings waiting for this mentor's response
// -----------------------------------------------------------------------
const MenteeRequests = () => {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [actioningId, setActioningId] = useState(null)
  const [messages, setMessages] = useState({})

  const fetchBookings = async () => {
    setLoading(true)
    try {
      const { data } = await api.get("/bookings/mentor")
      setBookings(data.bookings.filter((b) => b.status === "pending"))
    } catch (err) {
      setError(err.response?.data?.message || "Could not load requests")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBookings()
  }, [])

  const handleRespond = async (id, action) => {
    setActioningId(id)
    try {
      await api.put(`/bookings/${id}/respond`, { action, message: messages[id] || "" })
      fetchBookings()
    } catch (err) {
      setError(err.response?.data?.message || "Could not respond to this request")
    } finally {
      setActioningId(null)
    }
  }

  if (loading) return <p className="font-body text-moss">Loading…</p>
  if (error) return <Banner type="error">{error}</Banner>

  if (bookings.length === 0) {
    return (
      <EmptyState
        icon="📨"
        title="No requests yet"
        description="When a learner wants to enroll in one of your skills, their request will land here for you to review, accept, or decline."
      />
    )
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => (
        <div key={booking._id} className="bg-white border border-paper-dim rounded-2xl p-5">
          <div className="mb-3">
            <p className="font-display text-lg text-ink">{booking.skill?.title}</p>
            <p className="font-body text-xs text-moss">
              Enrollment request from{" "}
              <Link
                to={`/learners/${booking.learner?._id}`}
                className="font-medium text-ink hover:text-coral underline"
              >
                {booking.learner?.username}
              </Link>
              {" "}— view their profile before deciding.
            </p>
          </div>

          {booking.learnerNote && (
            <p className="font-body text-sm text-ink mb-3">"{booking.learnerNote}"</p>
          )}

          <input
            value={messages[booking._id] || ""}
            onChange={(e) => setMessages({ ...messages, [booking._id]: e.target.value })}
            placeholder="Optional message back to the learner"
            className="w-full px-4 py-2 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink placeholder:text-moss/50 mb-3"
          />

          <div className="flex gap-3">
            <Button
              variant="primary"
              className="w-auto px-6"
              disabled={actioningId === booking._id}
              onClick={() => handleRespond(booking._id, "accept")}
            >
              Accept
            </Button>
            <Button
              variant="outline"
              className="w-auto px-6"
              disabled={actioningId === booking._id}
              onClick={() => handleRespond(booking._id, "decline")}
            >
              Decline
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}

// -----------------------------------------------------------------------
// Sessions - confirmed/completed bookings for this mentor
// -----------------------------------------------------------------------
const sessionStatusStyle = {
  confirmed: "bg-emerald-50 text-emerald-700",
  completed: "bg-deep/5 text-deep",
  cancelled: "bg-paper-dim text-moss",
}
const sessionStatusLabel = {
  confirmed: "Upcoming",
  completed: "Completed",
  cancelled: "Cancelled",
}

const MentorSessions = ({ onAssignPractice }) => {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [actioningId, setActioningId] = useState(null)

  const fetchBookings = async () => {
    setLoading(true)
    try {
      const { data } = await api.get("/bookings/mentor")
      setBookings(data.bookings.filter((b) => ["confirmed", "completed", "cancelled"].includes(b.status)))
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your sessions")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBookings()
  }, [])

  const handleComplete = async (id) => {
    setActioningId(id)
    try {
      await api.put(`/bookings/${id}/complete`)
      fetchBookings()
    } catch (err) {
      setError(err.response?.data?.message || "Could not update this session")
    } finally {
      setActioningId(null)
    }
  }

  if (loading) return <p className="font-body text-moss">Loading…</p>
  if (error) return <Banner type="error">{error}</Banner>

  if (bookings.length === 0) {
    return (
      <EmptyState
        icon="🎥"
        title="No sessions yet"
        description="Once you accept a mentee's request, it'll show up here as an upcoming session."
      />
    )
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => (
        <div key={booking._id} className="bg-white border border-paper-dim rounded-2xl p-5">
          <div className="flex items-start justify-between gap-4 mb-2">
            <div>
              <p className="font-display text-lg text-ink">{booking.skill?.title}</p>
              <p className="font-body text-xs text-moss">
                with {booking.learner?.username} ·{" "}
                {new Date(booking.scheduledDate).toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}{" "}
                at {booking.scheduledTime}
              </p>
            </div>
            <span
              className={`font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 shrink-0 ${sessionStatusStyle[booking.status]}`}
            >
              {sessionStatusLabel[booking.status]}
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

          {booking.status === "confirmed" && (
            <div className="flex gap-3 mt-2">
              <Link to={`/session/${booking._id}`}>
                <Button variant="primary" className="w-auto px-5">
                  Join Live Session
                </Button>
              </Link>
              <Button
                variant="outline"
                className="w-auto px-5"
                disabled={actioningId === booking._id}
                onClick={() => handleComplete(booking._id)}
              >
                {actioningId === booking._id ? "Updating…" : "Mark as Completed"}
              </Button>
              <Button variant="outline" className="w-auto px-5" onClick={() => onAssignPractice(booking)}>
                Assign Practice
              </Button>
            </div>
          )}
          {booking.status === "completed" && (
            <Link to={`/session/${booking._id}`} className="font-body text-xs text-coral hover:underline">
              View session summary & feedback →
            </Link>
          )}
        </div>
      ))}
    </div>
  )
}

// -----------------------------------------------------------------------
// Practice Tasks — mentor assigns hands-on tasks tied to a skill they teach,
// to a specific interested learner. Code tasks are auto-graded in the same
// sandbox as the verification test; submission tasks are reviewed manually.
// -----------------------------------------------------------------------
const taskStatusStyle = {
  assigned: "bg-amber-50 text-amber-700",
  submitted: "bg-deep/5 text-deep",
  approved: "bg-emerald-50 text-emerald-700",
  changes_requested: "bg-coral/10 text-coral-dim",
}
const taskStatusLabel = {
  assigned: "Not started",
  submitted: "Awaiting your review",
  approved: "Approved",
  changes_requested: "Changes requested",
}

const PracticeTasksMentor = ({ prefillTask, onPrefillConsumed }) => {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [showForm, setShowForm] = useState(Boolean(prefillTask))
  const [openTaskId, setOpenTaskId] = useState(null)

  const fetchTasks = async () => {
    setLoading(true)
    try {
      const { data } = await api.get("/practice/tasks/mentor")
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

  useEffect(() => {
    if (prefillTask) setShowForm(true)
  }, [prefillTask])

  return (
    <div>
      {/* ── Header bar: grid keeps description + button perfectly even ── */}
      <div className="grid grid-cols-[1fr_auto] items-center gap-4 mb-6">
        <p className="font-body text-sm text-moss">
          Assign hands-on practice tied to a skill you teach. Learners work on it right here — no outside
          files needed.
        </p>
        <button
          type="button"
          onClick={() => { setShowForm((s) => !s); if (prefillTask) onPrefillConsumed?.() }}
          className="whitespace-nowrap px-5 py-2.5 rounded-lg bg-deep text-paper font-body font-semibold text-sm hover:bg-deep-light transition-colors"
        >
          {showForm ? "Cancel" : "+ Assign a task"}
        </button>
      </div>

      {error && <Banner type="error">{error}</Banner>}

      {showForm && (
        <AssignTaskForm
          prefillTask={prefillTask}
          onCreated={() => {
            setShowForm(false)
            onPrefillConsumed?.()
            fetchTasks()
          }}
        />
      )}

      {loading ? (
        <p className="font-body text-moss">Loading…</p>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon="📋"
          title="No practice tasks assigned yet"
          description="Assign a task to a learner interested in one of your skills, and track their submissions here."
        />
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => (
            <div key={task._id} className="bg-white border border-paper-dim rounded-2xl overflow-hidden">
              <button
                onClick={() => setOpenTaskId(openTaskId === task._id ? null : task._id)}
                className="w-full text-left p-5 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-display text-lg text-ink">{task.title}</p>
                  <p className="font-body text-xs text-moss">
                    {task.skill?.title} · assigned to {task.learner?.username} ·{" "}
                    {task.taskType === "code" ? "Code task" : "Submission task"}
                  </p>
                </div>
                <span
                  className={`font-mono text-[11px] uppercase tracking-wide rounded-full px-2.5 py-1 shrink-0 ${taskStatusStyle[task.status]}`}
                >
                  {taskStatusLabel[task.status]}
                </span>
              </button>
              {openTaskId === task._id && (
                <div className="border-t border-paper-dim p-5">
                  <MentorTaskReview task={task} onReviewed={fetchTasks} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const AssignTaskForm = ({ onCreated, prefillTask }) => {
  const [mySkills, setMySkills] = useState([])
  const [skillId, setSkillId] = useState("")
  const [learners, setLearners] = useState([])
  const [learnerId, setLearnerId] = useState("")
  const [title, setTitle] = useState("")
  const [instructions, setInstructions] = useState("")
  const [taskType, setTaskType] = useState("code")
  const [level, setLevel] = useState("beginner")
  const [difficulty, setDifficulty] = useState("easy")
  const [timeLimit, setTimeLimit] = useState(2)
  const [memoryLimit, setMemoryLimit] = useState(256)
  const [totalMarks, setTotalMarks] = useState(100)
  const [tags, setTags] = useState("")
  const [constraints, setConstraints] = useState("")
  const [starterCode, setStarterCode] = useState(
    'process.stdin.resume()\nprocess.stdin.setEncoding("utf8")\n\nlet inputData = ""\nprocess.stdin.on("data", (chunk) => { inputData += chunk })\nprocess.stdin.on("end", () => {\n  // TODO: parse inputData and print your answer with console.log\n})\n'
  )
  const [testCases, setTestCases] = useState([
    { input: "", expectedOutput: "", isSample: true },
    { input: "", expectedOutput: "", isSample: false },
  ])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  // "Suggest with AI" - mentor picks a topic, gets AI-drafted problems (each
  // already self-validated by actually running its own reference solution
  // through the sandbox) to review and drop straight into the form below.
  const [aiTopic, setAiTopic] = useState("")
  const [aiSuggesting, setAiSuggesting] = useState(false)
  const [aiCandidates, setAiCandidates] = useState(null)
  const [aiError, setAiError] = useState("")
  const [taskSource, setTaskSource] = useState("manual")

  const fromBooking = Boolean(prefillTask?.bookingId)

  useEffect(() => {
    if (fromBooking) return
    api
      .get("/skills/mine", { params: { type: "teach" } })
      .then(({ data }) => setMySkills(data.skills))
      .catch(() => {})
  }, [fromBooking])

  useEffect(() => {
    if (fromBooking || !skillId) {
      setLearners([])
      return
    }
    api
      .get(`/practice/skills/${skillId}/learners`)
      .then(({ data }) => setLearners(data.learners))
      .catch(() => setLearners([]))
  }, [skillId, fromBooking])

  const updateTestCase = (idx, field, value) =>
    setTestCases((tcs) => tcs.map((tc, i) => (i === idx ? { ...tc, [field]: value } : tc)))
  const addTestCase = () => setTestCases((tcs) => [...tcs, { input: "", expectedOutput: "", isSample: false }])
  const removeTestCase = (idx) => setTestCases((tcs) => tcs.filter((_, i) => i !== idx))

  const handleSuggestAI = async () => {
    if (!aiTopic.trim()) return
    setAiSuggesting(true)
    setAiError("")
    setAiCandidates(null)
    try {
      const { data } = await api.post("/practice/ai/suggest-questions", { topic: aiTopic.trim(), level, count: 3 })
      setAiCandidates(data.questions)
    } catch (err) {
      setAiError(err.response?.data?.message || "Could not get AI suggestions")
    } finally {
      setAiSuggesting(false)
    }
  }

  const handleUseCandidate = (candidate) => {
    setTitle(candidate.title)
    setInstructions(candidate.prompt)
    setStarterCode(candidate.starterCode)
    setTestCases(candidate.testCases.map((tc) => ({ input: tc.input, expectedOutput: tc.expectedOutput, isSample: tc.isSample })))
    setTaskSource("ai")
    setAiCandidates(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!fromBooking && (!skillId || !learnerId)) return
    if (!title.trim() || !instructions.trim()) return
    setSubmitting(true)
    setError("")
    try {
      const payload = {
        bookingId: fromBooking ? prefillTask.bookingId : undefined,
        skillId: fromBooking ? undefined : skillId,
        learnerId: fromBooking ? undefined : learnerId,
        title,
        instructions,
        taskType,
        level,
        difficulty,
        timeLimit: Number(timeLimit) || 2,
        memoryLimit: Number(memoryLimit) || 256,
        totalMarks: Number(totalMarks) || 100,
        tags: tags ? tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
        constraints,
        starterCode: taskType === "code" ? starterCode : undefined,
        testCases:
          taskType === "code" ? testCases.filter((tc) => tc.input.trim() && tc.expectedOutput.trim()) : undefined,
        source: taskType === "code" ? taskSource : undefined,
      }
      await api.post("/practice/tasks", payload)
      onCreated()
    } catch (err) {
      setError(err.response?.data?.message || "Could not assign this task")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-paper-dim rounded-2xl p-6 mb-6 space-y-4">
      {error && <Banner type="error">{error}</Banner>}

      {fromBooking ? (
        <div className="bg-deep/5 border border-deep/20 rounded-lg px-4 py-3">
          <p className="font-body text-sm text-deep">
            Assigning practice for <span className="font-semibold">{prefillTask.skillTitle}</span> to{" "}
            <span className="font-semibold">{prefillTask.learnerUsername}</span>, from your session together.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          <select
            value={skillId}
            onChange={(e) => {
              setSkillId(e.target.value)
              setLearnerId("")
            }}
            required
            className="px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink"
          >
            <option value="">Which skill is this task for?</option>
            {mySkills.map((s) => (
              <option key={s._id} value={s._id}>
                {s.title} ({s.category})
              </option>
            ))}
          </select>

          <select
            value={learnerId}
            onChange={(e) => setLearnerId(e.target.value)}
            required
            disabled={!skillId}
            className="px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink disabled:opacity-50"
          >
            <option value="">
              {skillId ? (learners.length ? "Assign to…" : "No interested learners found yet") : "Pick a skill first"}
            </option>
            {learners.map((l) => (
              <option key={l.id} value={l.id}>
                {l.username}
              </option>
            ))}
          </select>
        </div>
      )}

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Task title — e.g. Reverse a string"
        required
        className="w-full px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink placeholder:text-moss/50"
      />
      <textarea
        value={instructions}
        onChange={(e) => setInstructions(e.target.value)}
        placeholder="Instructions for the learner"
        required
        rows={3}
        className="w-full px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink placeholder:text-moss/50"
      />

      <div className="grid sm:grid-cols-3 gap-4">
        <select
          value={taskType}
          onChange={(e) => setTaskType(e.target.value)}
          className="px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink"
        >
          <option value="code">Code task (auto-graded judge)</option>
          <option value="submission">Submission task (manual review)</option>
        </select>
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink"
        >
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink"
        >
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </div>

      {taskType === "code" && (
        <div className="space-y-4 pt-2">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-body text-xs text-moss mb-1">Time Limit (sec)</label>
              <input
                type="number"
                min={1}
                max={10}
                value={timeLimit}
                onChange={(e) => setTimeLimit(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-paper-dim bg-white font-mono text-sm"
              />
            </div>
            <div>
              <label className="block font-body text-xs text-moss mb-1">Memory Limit (MB)</label>
              <input
                type="number"
                min={32}
                max={512}
                value={memoryLimit}
                onChange={(e) => setMemoryLimit(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-paper-dim bg-white font-mono text-sm"
              />
            </div>
            <div>
              <label className="block font-body text-xs text-moss mb-1">Total Marks</label>
              <input
                type="number"
                min={10}
                max={500}
                value={totalMarks}
                onChange={(e) => setTotalMarks(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-paper-dim bg-white font-mono text-sm"
              />
            </div>
          </div>

          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="Tags (comma-separated, e.g. Array, Dynamic Programming, Math)"
            className="w-full px-4 py-2 rounded-lg border border-paper-dim bg-white font-body text-sm"
          />

          <textarea
            value={constraints}
            onChange={(e) => setConstraints(e.target.value)}
            placeholder="Problem Constraints (e.g. 1 <= N <= 10^5)"
            rows={2}
            className="w-full px-4 py-2 rounded-lg border border-paper-dim bg-white font-mono text-xs"
          />

          <div className="bg-coral/5 border border-coral/20 rounded-xl p-4">
            <p className="font-body text-sm font-semibold text-ink mb-2">✨ Suggest with AI</p>
            <p className="font-body text-xs text-moss mb-3">
              Give a topic - the AI drafts a few LeetCode-style problems at the level you picked above, each
              already checked by actually running its own solution against its own test cases before you see it.
            </p>
            <div className="flex gap-2">
              <input
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="Topic — e.g. arrays, recursion, string manipulation"
                className="flex-1 px-3 py-2 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink placeholder:text-moss/50"
              />
              <Button
                type="button"
                variant="dark"
                className="w-auto px-4"
                disabled={aiSuggesting || !aiTopic.trim()}
                onClick={handleSuggestAI}
              >
                {aiSuggesting ? "Thinking…" : "Suggest"}
              </Button>
            </div>
            {aiError && <p className="font-body text-xs text-coral-dim mt-2">{aiError}</p>}

            {aiCandidates && (
              <div className="mt-4 space-y-2">
                {aiCandidates.map((c, i) => (
                  <div key={i} className="bg-white border border-paper-dim rounded-lg p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-body text-sm font-semibold text-ink">{c.title}</p>
                        <p className="font-body text-xs text-moss mt-1 line-clamp-2">{c.prompt}</p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-auto px-4 shrink-0"
                        onClick={() => handleUseCandidate(c)}
                      >
                        Use this
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            {taskSource === "ai" && (
              <p className="font-mono text-[11px] uppercase tracking-wide text-coral mb-2">✨ AI-suggested question</p>
            )}
            <p className="font-body text-sm font-medium text-ink mb-1">Starter code</p>
            <CodeEditor value={starterCode} onChange={setStarterCode} height="160px" />
          </div>

          <div>
            <p className="font-body text-sm font-medium text-ink mb-1">
              Test cases (raw stdin text in, raw stdout text expected — not JSON)
            </p>
            <p className="font-body text-xs text-moss mb-2">
              Mark sample cases for learner practice. Unchecked cases remain <strong>hidden</strong> for evaluation.
            </p>
            <div className="space-y-2">
              {testCases.map((tc, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_auto_auto] gap-2 items-center">
                  <input
                    value={tc.input}
                    onChange={(e) => updateTestCase(i, "input", e.target.value)}
                    placeholder="stdin e.g. 3&#10;1 2 3"
                    className="px-3 py-2 rounded-lg border border-paper-dim bg-white font-mono text-xs"
                  />
                  <input
                    value={tc.expectedOutput}
                    onChange={(e) => updateTestCase(i, "expectedOutput", e.target.value)}
                    placeholder="stdout e.g. 6"
                    className="px-3 py-2 rounded-lg border border-paper-dim bg-white font-mono text-xs"
                  />
                  <label className="flex items-center gap-1.5 font-body text-xs text-moss whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={tc.isSample}
                      onChange={(e) => updateTestCase(i, "isSample", e.target.checked)}
                    />
                    Sample
                  </label>
                  <button
                    type="button"
                    onClick={() => removeTestCase(i)}
                    className="font-body text-xs text-coral-dim hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <button type="button" onClick={addTestCase} className="font-body text-xs text-coral hover:underline mt-2">
              + Add test case
            </button>
          </div>
        </div>
      )}

      <Button type="submit" variant="primary" className="w-auto px-6" disabled={submitting}>
        {submitting ? "Assigning…" : "Assign Task"}
      </Button>
    </form>
  )
}

const MentorTaskReview = ({ task, onReviewed }) => {
  const [feedback, setFeedback] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const submission = task.latestSubmission

  const handleReview = async (decision) => {
    setSubmitting(true)
    setError("")
    try {
      await api.post(`/practice/submissions/${submission._id}/review`, { decision, feedback })
      onReviewed()
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit review")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <p className="font-body text-sm text-ink whitespace-pre-wrap mb-4">{task.instructions}</p>

      {!submission ? (
        <p className="font-body text-sm text-moss/70 italic">No submission yet.</p>
      ) : (
        <>
          {error && <Banner type="error">{error}</Banner>}

          {task.taskType === "code" ? (
            <>
              <p className="font-body text-sm text-moss mb-2">
                Auto-graded score: <span className="font-semibold text-ink">{submission.score}%</span>{" "}
                {submission.allPassed && <span className="text-emerald-700">— all test cases passed</span>}
              </p>
              <div className="rounded-xl overflow-hidden border border-paper-dim mb-3">
                <CodeEditor value={submission.code} onChange={() => {}} height="200px" />
              </div>
              <div className="space-y-1.5 mb-4">
                {submission.testResults?.map((r, i) => (
                  <div
                    key={i}
                    className={`font-mono text-xs rounded-lg px-3 py-2 ${r.passed ? "bg-emerald-50 text-emerald-700" : "bg-coral/10 text-coral-dim"}`}
                  >
                    {r.isSample ? "(sample) " : "(hidden) "}
                    {r.passed ? "✓ passed" : `✗ failed${r.error ? ": " + r.error : ""}`}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="mb-4">
              <p className="font-mono text-xs uppercase tracking-wide text-moss mb-1.5">
                Submitted proof
              </p>
              {(() => {
                const url = submission.proofUrl?.startsWith("/uploads")
                  ? getServerOrigin() + submission.proofUrl
                  : submission.proofUrl
                if (url?.match(/\.(mp4|webm|mov)$/i)) {
                  return <video src={url} controls className="w-full max-w-sm rounded-lg" />
                }
                if (url?.match(/\.(mp3|wav|ogg)$/i)) {
                  return <audio src={url} controls className="w-full max-w-sm" />
                }
                return (
                  <a href={url} target="_blank" rel="noreferrer" className="font-body text-sm text-coral hover:underline">
                    View submission →
                  </a>
                )
              })()}
            </div>
          )}

          {task.status === "submitted" ? (
            <>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Feedback for the learner (optional)"
                rows={2}
                className="w-full px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink placeholder:text-moss/50 mb-3"
              />
              <div className="flex gap-3">
                <Button variant="primary" className="w-auto px-6" disabled={submitting} onClick={() => handleReview("approved")}>
                  Approve
                </Button>
                <Button
                  variant="outline"
                  className="w-auto px-6"
                  disabled={submitting}
                  onClick={() => handleReview("changes_requested")}
                >
                  Request Changes
                </Button>
              </div>
            </>
          ) : (
            <p className="font-body text-sm text-moss">
              You already reviewed this: <span className="font-semibold">{taskStatusLabel[task.status]}</span>
              {submission.mentorFeedback && ` — "${submission.mentorFeedback}"`}
            </p>
          )}
        </>
      )}
    </div>
  )
}

// -----------------------------------------------------------------------
// Peer Review — teachers who already have a verified skill can confirm or
// reject other non-technical submissions awaiting review.
// -----------------------------------------------------------------------
const PeerReviewQueue = () => {
  const [queue, setQueue] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const fetchQueue = async () => {
    setLoading(true)
    setError("")
    try {
      const { data } = await api.get("/skills/review-queue")
      setQueue(data.queue)
    } catch (err) {
      setError(err.response?.data?.message || "Could not load the review queue")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchQueue()
  }, [])

  if (loading) return <p className="font-body text-moss">Loading…</p>

  if (error) {
    return (
      <EmptyState
        icon="🔒"
        title="Peer reviewing isn't unlocked yet"
        description={error}
      />
    )
  }

  if (queue.length === 0) {
    return (
      <EmptyState
        icon="✅"
        title="Nothing waiting for review"
        description="When another teacher submits proof for a non-technical skill, it'll show up here for you to confirm or reject."
      />
    )
  }

  return (
    <div className="space-y-4">
      <p className="font-body text-sm text-moss mb-2">
        You'll only see submissions in categories where you have a skill of your own verified through
        proof + peer review (not the coding test). Two matching decisions (from any eligible reviewers)
        finalize the outcome.
      </p>
      {queue.map((item) => (
        <ReviewItem key={item.id} item={item} onReviewed={fetchQueue} />
      ))}
    </div>
  )
}

const ReviewItem = ({ item, onReviewed }) => {
  const [level, setLevel] = useState(item.claimedLevel)
  const [comment, setComment] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  const handleReview = async (decision) => {
    setSubmitting(true)
    setError("")
    try {
      await api.post(`/skills/${item.id}/peer-review`, { decision, level, comment })
      onReviewed()
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit your review")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bg-white border border-paper-dim rounded-2xl p-6">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="font-display text-lg text-ink">{item.title}</p>
          <p className="font-body text-xs text-moss">
            {item.category} · claimed {item.claimedLevel} · by {item.mentor?.username}
          </p>
        </div>
        <span className="font-mono text-[11px] text-moss">
          {item.reviewCount}/{item.reviewsNeeded} reviews so far
        </span>
      </div>

      <p className="font-body text-sm mb-2 capitalize">
        Proof ({item.proof?.type}):{" "}
        <a href={item.proof?.url} target="_blank" rel="noreferrer" className="text-coral hover:underline">
          view submission
        </a>
      </p>
      {item.quiz?.score !== null && item.quiz?.score !== undefined && (
        <p className="font-body text-sm text-moss mb-4">Knowledge check score: {item.quiz.score}%</p>
      )}

      {error && <Banner type="error">{error}</Banner>}

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="px-3 py-2 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink"
        >
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
        <input
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Comment (optional)"
          className="flex-1 min-w-[160px] px-3 py-2 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink placeholder:text-moss/50"
        />
        <Button variant="primary" className="w-auto px-5" disabled={submitting} onClick={() => handleReview("approve")}>
          Approve at this level
        </Button>
        <Button variant="outline" className="w-auto px-5" disabled={submitting} onClick={() => handleReview("reject")}>
          Reject
        </Button>
      </div>
    </div>
  )
}

export default MentorDashboard
