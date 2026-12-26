import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Plus, ShieldCheck, ArrowRight, Layers } from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"
import Modal from "../../components/ui/Modal.jsx"
import { useToast } from "../../components/ui/ToastProvider.jsx"

const CATEGORIES = ["Programming", "Web Development", "AI & Machine Learning", "Design", "Communication", "Data Science", "Cloud & DevOps", "Mobile Development", "Other"]

const TABS = [
  { id: "all", label: "All" },
  { id: "approved", label: "Approved" },
  { id: "pending", label: "Pending" },
  { id: "needs_info", label: "Needs Info" },
  { id: "rejected", label: "Rejected" },
  { id: "draft", label: "Draft" },
]

const getSkillState = (skill) => {
  if (skill.approvalState === "approved" || skill.verificationStatus === "verified") return "approved"
  if (skill.approvalState === "pending" || skill.verificationStatus === "pending") return "pending"
  if (skill.approvalState === "needs_info") return "needs_info"
  if (skill.approvalState === "rejected" || skill.verificationStatus === "rejected") return "rejected"
  return "draft"
}

const MentorSkills = () => {
  const toast = useToast()
  const navigate = useNavigate()
  const [skills, setSkills] = useState([])
  const [tab, setTab] = useState("all")
  const [loading, setLoading] = useState(true)
  const [addOpen, setAddOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ title: "", category: "Programming", level: "intermediate", description: "" })

  const load = () => {
    setLoading(true)
    api.get("/skills/mine?type=teach")
      .then(({ data }) => setSkills(data.skills || []))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleAddSkill = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    setCreating(true)
    try {
      const { data } = await api.post("/skills", { ...form, type: "teach" })
      toast.success("Skill added! Complete verification to publish courses for it.")
      setAddOpen(false)
      setForm({ title: "", category: "Programming", level: "intermediate", description: "" })
      navigate(`/mentor/verification/${data.skill._id}`)
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not add skill")
    } finally {
      setCreating(false)
    }
  }

  const shown = tab === "all" ? skills : skills.filter((s) => getSkillState(s) === tab)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-ink">My Teaching Skills</h1>
          <p className="font-body text-sm text-moss mt-1">
            Each skill is verified independently. Only admin-approved skills can publish courses.
          </p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-coral hover:bg-coral-dim text-white text-sm font-semibold shrink-0"
        >
          <Plus className="w-4 h-4" /> Add New Skill
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-sm font-body font-medium transition-colors ${
              tab === t.id ? "bg-deep text-paper" : "bg-white border border-paper-dim text-moss hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{[1, 2].map((i) => <div key={i} className="h-44 bg-white border border-paper-dim rounded-2xl animate-pulse" />)}</div>
      ) : shown.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
          <Layers className="w-10 h-10 text-moss/40 mx-auto mb-3" />
          <p className="font-body text-sm text-moss mb-4">No skills in this tab yet.</p>
          <button onClick={() => setAddOpen(true)} className="px-4 py-2 rounded-xl bg-coral text-white text-sm font-semibold">
            Add Your First Skill
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {shown.map((s) => {
            const state = getSkillState(s)
            return (
              <div key={s._id} className="bg-white border border-paper-dim rounded-2xl p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="font-mono text-[10px] uppercase text-coral">{s.category} · {s.level}</span>
                    <h3 className="font-display text-xl text-ink mt-0.5 flex items-center gap-2">
                      {s.title}
                      {state === "approved" && <ShieldCheck className="w-5 h-5 text-emerald-600" title="Verified Skill" />}
                    </h3>
                  </div>
                  <StatusBadge status={state} label={state === "pending" ? "Submitted for Review" : undefined} />
                </div>

                {state === "pending" ? (
                  <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs font-body text-amber-900">
                    <strong>Submitted for Review</strong> — awaiting admin verification decision.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-xl bg-paper/70 border border-paper-dim">
                      <p className="font-mono text-[10px] text-moss uppercase">Certificate</p>
                      <p className="font-body text-xs font-semibold text-ink mt-0.5">{s.certificate?.url ? "Uploaded" : "Missing"}</p>
                    </div>
                    <div className="p-2 rounded-xl bg-paper/70 border border-paper-dim">
                      <p className="font-mono text-[10px] text-moss uppercase">Assessment</p>
                      <p className="font-body text-xs font-semibold text-ink mt-0.5">
                        {s.codeTest?.lastScore !== null && s.codeTest?.lastScore !== undefined ? `${s.codeTest.lastScore}%` : "Pending"}
                      </p>
                    </div>
                    <div className="p-2 rounded-xl bg-paper/70 border border-paper-dim">
                      <p className="font-mono text-[10px] text-moss uppercase">Demo Video</p>
                      <p className="font-body text-xs font-semibold text-ink mt-0.5">{s.demoVideo?.url ? "Uploaded" : "Missing"}</p>
                    </div>
                  </div>
                )}

                {s.adminReviews?.length > 0 && s.adminReviews[s.adminReviews.length - 1].comment && (
                  <p className="font-body text-xs text-ink bg-amber-50 border border-amber-200 rounded-xl p-3">
                    <strong>Admin feedback:</strong> {s.adminReviews[s.adminReviews.length - 1].comment}
                  </p>
                )}

                <div className="mt-auto flex items-center gap-2">
                  <Link
                    to={`/mentor/verification/${s._id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-deep text-paper text-xs font-semibold hover:bg-deep-light"
                  >
                    {state === "approved" ? "View Verification" : "Open Verification Wizard"} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  {state === "approved" && (
                    <Link
                      to={`/mentor/courses/new?skillId=${s._id}`}
                      className="px-3.5 py-2 rounded-xl bg-coral text-white text-xs font-semibold hover:bg-coral-dim"
                    >
                      Create Course
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add a New Teaching Skill" subtitle="Each skill must be verified individually before publishing courses.">
        <form onSubmit={handleAddSkill} className="space-y-4">
          <div>
            <label className="block font-body text-xs font-medium text-ink mb-1">Skill Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-body"
            >
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-body text-xs font-medium text-ink mb-1">Skill Name *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Java, React.js, Python, UI/UX Design"
              className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-body"
            />
          </div>
          <div>
            <label className="block font-body text-xs font-medium text-ink mb-1">Experience Level</label>
            <select
              value={form.level}
              onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-body"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="block font-body text-xs font-medium text-ink mb-1">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Describe your experience and what you plan to teach…"
              className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-body"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 rounded-xl border border-paper-dim text-sm">Cancel</button>
            <button type="submit" disabled={creating} className="px-5 py-2 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim disabled:opacity-60">
              {creating ? "Adding…" : "Add & Start Verification"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default MentorSkills
