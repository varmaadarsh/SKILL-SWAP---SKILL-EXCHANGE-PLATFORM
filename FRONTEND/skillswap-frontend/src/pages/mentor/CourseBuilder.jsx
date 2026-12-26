import { useEffect, useState } from "react"
import { useParams, useNavigate, useSearchParams } from "react-router-dom"
import { Plus, Trash2, ArrowUp, ArrowDown, Save, Send, Eye, ShieldCheck } from "lucide-react"
import api from "../../api/axios.js"
import { useToast } from "../../components/ui/ToastProvider.jsx"

const STEPS = [
  "Basic Details",
  "Roadmap Modules",
  "Class Planning",
  "Learning Model",
  "Completion Rules",
  "Preview & Publish",
]

const emptyModule = () => ({
  title: "",
  description: "",
  plannedClasses: 1,
  estimatedDurationMinutes: 60,
  durationDays: 7,
  topics: [{ title: "", description: "", durationMinutes: 45 }],
})

const CourseBuilder = () => {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()

  const [step, setStep] = useState(0)
  const [skills, setSkills] = useState([])
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    skillId: searchParams.get("skillId") || "",
    title: "",
    shortDescription: "",
    description: "",
    category: "Programming",
    level: "beginner",
    thumbnail: "",
    prerequisites: "",
    objectives: "",
    outcomes: "",
    durationWeeks: 4,
    plannedLiveClasses: 4,
    classDurationMinutes: 60,
    expectedSchedule: "2 live sessions per week",
    teachingMethod: "Live 1:1 sessions & hands-on practice",
    learningModel: "both",
    exchangeExpectation: "",
    completionRules: { requireAllAssignments: false, requireAllModules: true },
    modules: [emptyModule()],
  })

  useEffect(() => {
    api.get("/skills/mine?type=teach").then(({ data }) => {
      const list = data.skills || []
      setSkills(list)
      const approved = list.filter((s) => s.approvalState === "approved" || s.verificationStatus === "verified")
      if (!id && !form.skillId && approved[0]) {
        setForm((f) => ({ ...f, skillId: approved[0]._id, category: approved[0].category }))
      }
    })
    if (id) {
      api.get(`/courses/${id}`).then(({ data }) => {
        const c = data.course
        setForm({
          skillId: c.skill?._id || c.skill || "",
          title: c.title || "",
          shortDescription: c.shortDescription || "",
          description: c.description || "",
          category: c.category || "Programming",
          level: c.level || "beginner",
          thumbnail: c.thumbnail || "",
          prerequisites: (c.prerequisites || []).join("\n"),
          objectives: (c.objectives || []).join("\n"),
          outcomes: (c.outcomes || []).join("\n"),
          durationWeeks: c.durationWeeks || 4,
          plannedLiveClasses: c.plannedLiveClasses || 4,
          classDurationMinutes: c.classDurationMinutes || 60,
          expectedSchedule: c.expectedSchedule || "",
          teachingMethod: c.teachingMethod || "",
          learningModel: c.learningModel || "both",
          exchangeExpectation: c.exchangeExpectation || "",
          completionRules: {
            requireAllAssignments: Boolean(c.completionRules?.requireAllAssignments),
            requireAllModules: c.completionRules?.requireAllModules !== false,
          },
          modules: c.modules?.length
            ? c.modules.map((m) => ({
                ...m,
                durationDays: m.durationDays || 7,
                estimatedDurationMinutes: m.estimatedDurationMinutes || 60,
              }))
            : [emptyModule()],
        })
      }).catch(() => toast.error("Could not load course for editing"))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const approvedSkills = skills.filter((s) => s.approvalState === "approved" || s.verificationStatus === "verified")
  const selectedSkill = skills.find((s) => s._id === form.skillId)
  const canPublish = selectedSkill && (selectedSkill.approvalState === "approved" || selectedSkill.verificationStatus === "verified")

  const updateMod = (mi, patch) => {
    setForm((f) => ({
      ...f,
      modules: f.modules.map((m, i) => (i === mi ? { ...m, ...patch } : m)),
    }))
  }

  const moveMod = (mi, dir) => {
    setForm((f) => {
      const next = [...f.modules]
      const target = mi + dir
      if (target < 0 || target >= next.length) return f
      ;[next[mi], next[target]] = [next[target], next[mi]]
      return { ...f, modules: next }
    })
  }

  const handleSave = async (status) => {
    if (!form.skillId || !form.title.trim()) {
      toast.error("Please select a skill and enter a course title")
      setStep(0)
      return
    }
    setSaving(true)
    const splitLines = (str) => str.split("\n").map((s) => s.trim()).filter(Boolean)
    const payload = {
      ...form,
      prerequisites: splitLines(form.prerequisites),
      objectives: splitLines(form.objectives),
      outcomes: splitLines(form.outcomes),
      status,
    }
    try {
      if (id) {
        await api.put(`/courses/${id}`, payload)
        toast.success(status === "published" ? "Course published!" : "Course changes saved")
      } else {
        await api.post("/courses", payload)
        toast.success(status === "published" ? "Course published live!" : "Draft saved")
      }
      navigate("/mentor/courses")
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save course")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">
          {id ? "Edit Course & Roadmap" : "Create New Course"}
        </h1>
        <p className="font-body text-sm text-moss mt-1">
          Build a structured roadmap, configure mentorship models, and publish under an approved skill.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STEPS.map((label, i) => (
          <button
            key={label}
            onClick={() => setStep(i)}
            className={`px-3.5 py-2 rounded-xl text-xs font-body font-medium transition-colors ${
              step === i ? "bg-deep text-paper" : "bg-white border border-paper-dim text-moss hover:text-ink"
            }`}
          >
            {i + 1}. {label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-paper-dim rounded-2xl p-6 space-y-5">
        {step === 0 && (
          <div className="space-y-4">
            {approvedSkills.length === 0 && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs font-body text-amber-900">
                You don&apos;t have an admin-approved skill yet. You can save a <strong>Draft</strong> now, and publish once your skill is approved.
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-body font-medium text-ink mb-1">Approved Skill *</label>
                <select
                  value={form.skillId}
                  onChange={(e) => {
                    const sk = skills.find((s) => s._id === e.target.value)
                    setForm((f) => ({ ...f, skillId: e.target.value, category: sk?.category || f.category }))
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-body"
                >
                  <option value="">Select skill, e.g. Java or React.js…</option>
                  {skills.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.title} {s.approvalState === "approved" || s.verificationStatus === "verified" ? "✓ Approved" : `(${s.approvalState || "unverified"})`}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-body font-medium text-ink mb-1">Difficulty Level</label>
                <select value={form.level} onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-body">
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-body font-medium text-ink mb-1">Course Title *</label>
              <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Complete Java & OOP Mentorship" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-body" />
            </div>
            <div>
              <label className="block text-xs font-body font-medium text-ink mb-1">Short Description</label>
              <input value={form.shortDescription} onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))} placeholder="One-line summary shown on course cards, e.g. Master OOP & Collections with live 1:1 coding" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-body" />
            </div>
            <div>
              <label className="block text-xs font-body font-medium text-ink mb-1">Full Description</label>
              <textarea rows={4} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Explain what learners will build, how sessions run, and who this course is for…" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-body" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-body font-medium text-ink mb-1">Category</label>
                <input value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} placeholder="e.g. Programming, Design, Data Science" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-body" />
              </div>
              <div>
                <label className="block text-xs font-body font-medium text-ink mb-1">Thumbnail Image URL (optional)</label>
                <input type="url" value={form.thumbnail} onChange={(e) => setForm((f) => ({ ...f, thumbnail: e.target.value }))} placeholder="https://example.com/course-cover.jpg" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-body" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-body font-medium text-ink mb-1">Learning Objectives (one per line)</label>
                <textarea rows={3} value={form.objectives} onChange={(e) => setForm((f) => ({ ...f, objectives: e.target.value }))} placeholder={"Understand OOP principles\nBuild a REST API project"} className="w-full px-3 py-2 rounded-xl border border-paper-dim bg-paper/50 text-xs font-body" />
              </div>
              <div>
                <label className="block text-xs font-body font-medium text-ink mb-1">Prerequisites (one per line)</label>
                <textarea rows={3} value={form.prerequisites} onChange={(e) => setForm((f) => ({ ...f, prerequisites: e.target.value }))} placeholder={"Basic programming logic\nLaptop with JDK installed"} className="w-full px-3 py-2 rounded-xl border border-paper-dim bg-paper/50 text-xs font-body" />
              </div>
              <div>
                <label className="block text-xs font-body font-medium text-ink mb-1">Expected Outcomes (one per line)</label>
                <textarea rows={3} value={form.outcomes} onChange={(e) => setForm((f) => ({ ...f, outcomes: e.target.value }))} placeholder={"Deploy a working Java app\nPass core technical interviews"} className="w-full px-3 py-2 rounded-xl border border-paper-dim bg-paper/50 text-xs font-body" />
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-body text-sm text-moss">Organize modules and topics in order. Every duration input clearly shows minutes or days.</p>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, modules: [...f.modules, emptyModule()] }))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-deep text-paper text-xs font-semibold shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Add Module
              </button>
            </div>
            {form.modules.map((mod, mi) => (
              <div key={mi} className="p-5 rounded-2xl border border-paper-dim bg-paper/30 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-coral font-semibold uppercase">Module {mi + 1}</span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveMod(mi, -1)} className="p-1.5 rounded-lg hover:bg-white" title="Move module up"><ArrowUp className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => moveMod(mi, 1)} className="p-1.5 rounded-lg hover:bg-white" title="Move module down"><ArrowDown className="w-3.5 h-3.5" /></button>
                    {form.modules.length > 1 && (
                      <button type="button" onClick={() => setForm((f) => ({ ...f, modules: f.modules.filter((_, i) => i !== mi) }))} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50" title="Remove module"><Trash2 className="w-3.5 h-3.5" /></button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-body font-semibold text-ink mb-1">Module Title *</label>
                    <input value={mod.title} onChange={(e) => updateMod(mi, { title: e.target.value })} placeholder="e.g. Module 1: Java Fundamentals" className="w-full px-3 py-2 rounded-xl bg-white border border-paper-dim text-sm" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-body font-semibold text-ink mb-1">Module Description</label>
                    <input value={mod.description} onChange={(e) => updateMod(mi, { description: e.target.value })} placeholder="Briefly describe what learners will cover in this module, e.g. Variables, loops, and methods" className="w-full px-3 py-2 rounded-xl bg-white border border-paper-dim text-xs" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-body font-semibold text-ink mb-1">Number of Days</label>
                    <input type="number" min={1} max={365} value={mod.durationDays ?? 7} onChange={(e) => updateMod(mi, { durationDays: Number(e.target.value) })} placeholder="Number of days, e.g. 7" className="w-full px-3 py-2 rounded-xl bg-white border border-paper-dim text-sm font-mono" />
                    <p className="text-[10px] text-moss mt-0.5">e.g. 7 days for this module</p>
                  </div>
                  <div>
                    <label className="block text-[11px] font-body font-semibold text-ink mb-1">Planned Live Classes</label>
                    <input type="number" min={1} max={100} value={mod.plannedClasses} onChange={(e) => updateMod(mi, { plannedClasses: Number(e.target.value) })} placeholder="Number of classes, e.g. 3" className="w-full px-3 py-2 rounded-xl bg-white border border-paper-dim text-sm font-mono" />
                    <p className="text-[10px] text-moss mt-0.5">e.g. 3 live sessions</p>
                  </div>
                  <div>
                    <label className="block text-[11px] font-body font-semibold text-ink mb-1">Duration in Minutes</label>
                    <input type="number" min={10} value={mod.estimatedDurationMinutes ?? 60} onChange={(e) => updateMod(mi, { estimatedDurationMinutes: Number(e.target.value) })} placeholder="Duration in minutes, e.g. 60" className="w-full px-3 py-2 rounded-xl bg-white border border-paper-dim text-sm font-mono" />
                    <p className="text-[10px] text-moss mt-0.5">e.g. 60 minutes per session</p>
                  </div>
                </div>

                <div className="pl-3 border-l-2 border-paper-dim space-y-2.5 pt-1">
                  <p className="font-mono text-[10px] uppercase text-moss">Topics Inside Module</p>
                  {(mod.topics || []).map((t, ti) => (
                    <div key={ti} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end bg-white p-3 rounded-xl border border-paper-dim">
                      <div className="sm:col-span-5">
                        <label className="block text-[10px] font-body font-medium text-moss mb-0.5">Topic {ti + 1} Title</label>
                        <input
                          value={t.title}
                          onChange={(e) => updateMod(mi, { topics: mod.topics.map((x, j) => (j === ti ? { ...x, title: e.target.value } : x)) })}
                          placeholder="e.g. Variables & Data Types"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-paper/40 border border-paper-dim text-xs"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block text-[10px] font-body font-medium text-moss mb-0.5">Topic Description (optional)</label>
                        <input
                          value={t.description || ""}
                          onChange={(e) => updateMod(mi, { topics: mod.topics.map((x, j) => (j === ti ? { ...x, description: e.target.value } : x)) })}
                          placeholder="e.g. Primitives vs reference types"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-paper/40 border border-paper-dim text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-body font-medium text-moss mb-0.5">Minutes</label>
                        <input
                          type="number"
                          min={5}
                          value={t.durationMinutes}
                          onChange={(e) => updateMod(mi, { topics: mod.topics.map((x, j) => (j === ti ? { ...x, durationMinutes: Number(e.target.value) } : x)) })}
                          placeholder="e.g. 45"
                          className="w-full px-2 py-1.5 rounded-lg bg-paper/40 border border-paper-dim text-xs font-mono"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => updateMod(mi, { topics: mod.topics.filter((_, j) => j !== ti) })}
                          className="p-1.5 text-red-400 hover:text-red-600"
                          title="Delete topic"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => updateMod(mi, { topics: [...(mod.topics || []), { title: "", description: "", durationMinutes: 45 }] })}
                    className="text-xs font-body font-semibold text-coral hover:underline"
                  >
                    + Add Topic
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-body font-medium text-ink mb-1">Course Duration (weeks)</label>
              <input type="number" min={1} value={form.durationWeeks} onChange={(e) => setForm((f) => ({ ...f, durationWeeks: Number(e.target.value) }))} placeholder="Number of weeks, e.g. 4" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-body font-medium text-ink mb-1">Total Planned Live Classes</label>
              <input type="number" min={1} value={form.plannedLiveClasses} onChange={(e) => setForm((f) => ({ ...f, plannedLiveClasses: Number(e.target.value) }))} placeholder="Number of classes, e.g. 8" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-body font-medium text-ink mb-1">Class Duration (minutes)</label>
              <input type="number" min={15} value={form.classDurationMinutes} onChange={(e) => setForm((f) => ({ ...f, classDurationMinutes: Number(e.target.value) }))} placeholder="Duration in minutes, e.g. 60" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-body font-medium text-ink mb-1">Expected Schedule</label>
              <input value={form.expectedSchedule} onChange={(e) => setForm((f) => ({ ...f, expectedSchedule: e.target.value }))} placeholder="e.g. Tue & Thu, 7:00 PM IST" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-body font-medium text-ink mb-1">Teaching Method</label>
              <input value={form.teachingMethod} onChange={(e) => setForm((f) => ({ ...f, teachingMethod: e.target.value }))} placeholder="e.g. Live 1:1 sessions, code walkthroughs & practice reviews" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { id: "one_way", title: "One-Way Mentorship", desc: "You teach this skill; learners don't need to teach one back." },
                { id: "mutual", title: "Mutual Skill Exchange", desc: "Learners propose a skill they can teach you in return." },
                { id: "both", title: "Both Models", desc: "Learners can choose either One-Way or Mutual Exchange." },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, learningModel: m.id }))}
                  className={`p-5 rounded-2xl border text-left transition-all ${
                    form.learningModel === m.id ? "bg-deep text-paper border-deep" : "bg-paper/40 border-paper-dim hover:border-coral/40"
                  }`}
                >
                  <p className="font-display text-lg">{m.title}</p>
                  <p className={`font-body text-xs mt-1.5 ${form.learningModel === m.id ? "text-paper/80" : "text-moss"}`}>{m.desc}</p>
                </button>
              ))}
            </div>
            {(form.learningModel === "mutual" || form.learningModel === "both") && (
              <div>
                <label className="block text-xs font-body font-medium text-ink mb-1">Reciprocal Skill Expectation (for Mutual Exchange)</label>
                <textarea rows={2} value={form.exchangeExpectation} onChange={(e) => setForm((f) => ({ ...f, exchangeExpectation: e.target.value }))} placeholder="e.g. Looking to exchange for UI/UX Design, Figma, or Python basics." className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <p className="font-body text-sm text-moss">Define what learners must satisfy before earning a completion certificate. Live class attendance is still recorded for insights.</p>
            <label className="flex items-center gap-3 p-3.5 rounded-xl border border-paper-dim cursor-pointer">
              <input
                type="checkbox"
                checked={form.completionRules.requireAllModules}
                onChange={(e) => setForm((f) => ({ ...f, completionRules: { ...f.completionRules, requireAllModules: e.target.checked } }))}
              />
              <span className="font-body text-sm text-ink">Require 100% of roadmap topics marked completed</span>
            </label>
            <label className="flex items-center gap-3 p-3.5 rounded-xl border border-paper-dim cursor-pointer">
              <input
                type="checkbox"
                checked={form.completionRules.requireAllAssignments}
                onChange={(e) => setForm((f) => ({ ...f, completionRules: { ...f.completionRules, requireAllAssignments: e.target.checked } }))}
              />
              <span className="font-body text-sm text-ink">Require all required assignments to be approved</span>
            </label>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <div className="p-5 rounded-2xl bg-paper/60 border border-paper-dim space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono text-coral uppercase">
                <Eye className="w-4 h-4" /> Course Preview
              </div>
              <h2 className="font-display text-2xl text-ink">{form.title || "Untitled Course"}</h2>
              <p className="font-body text-sm text-moss">{form.shortDescription || form.description || "No description yet"}</p>
              <p className="font-mono text-xs text-deep">
                {form.category} · {form.level} · {form.durationWeeks} weeks · {form.modules.length} modules · Model: {form.learningModel}
              </p>
            </div>
            {!canPublish && (
              <div className="flex items-center gap-2 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-body text-amber-900">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Publishing requires an admin-approved skill. You can save as Draft until approved.</span>
              </div>
            )}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleSave("draft")}
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-deep text-deep text-sm font-semibold hover:bg-paper"
              >
                <Save className="w-4 h-4" /> Save as Draft
              </button>
              <button
                type="button"
                onClick={() => handleSave("published")}
                disabled={saving || !canPublish}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-coral hover:bg-coral-dim text-white text-sm font-semibold disabled:opacity-50"
              >
                <Send className="w-4 h-4" /> Publish Course
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-paper-dim">
          <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="px-4 py-2 rounded-xl border border-paper-dim text-sm disabled:opacity-40">
            Previous
          </button>
          {step < STEPS.length - 1 && (
            <button type="button" onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))} className="px-5 py-2 rounded-xl bg-deep text-paper text-sm font-semibold hover:bg-deep-light">
              Next Step
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default CourseBuilder
