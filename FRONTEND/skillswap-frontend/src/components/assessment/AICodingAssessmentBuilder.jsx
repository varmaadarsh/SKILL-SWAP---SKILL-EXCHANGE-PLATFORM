import { useState, useEffect } from "react"
import api from "../../api/axios.js"
import { Banner, Button } from "../FormField.jsx"

const AICodingAssessmentBuilder = ({ onCreated, onCancel }) => {
  const [step, setStep] = useState(1) // 1 = details, 2 = AI question selection
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [mySkills, setMySkills] = useState([])

  // Step 1 Form
  const [form, setForm] = useState({
    title: "",
    description: "",
    skillId: "",
    difficulty: "easy",
    durationMinutes: 45,
    passingMarks: 60,
    totalMarks: 100,
    deadline: "",
    allowedLanguages: ["javascript", "python"],
    questionCount: 5,
  })

  // Step 2 AI Search
  const [aiPrompt, setAiPrompt] = useState("Generate beginner JavaScript array questions")
  const [aiQuestions, setAiQuestions] = useState([])
  const [selectedQuestions, setSelectedQuestions] = useState([])

  useEffect(() => {
    api.get("/skills/mine", { params: { type: "teach" } })
      .then(({ data }) => {
        setMySkills(data.skills)
        if (data.skills.length > 0) {
          setForm((f) => ({ ...f, skillId: data.skills[0]._id }))
        }
      })
      .catch(() => {})
  }, [])

  const handleLanguageToggle = (lang) => {
    setForm((f) => {
      const exists = f.allowedLanguages.includes(lang)
      const allowedLanguages = exists
        ? f.allowedLanguages.filter((l) => l !== lang)
        : [...f.allowedLanguages, lang]
      return { ...f, allowedLanguages }
    })
  }

  const handleAISearch = async () => {
    setLoading(true)
    setError("")
    try {
      const selectedSkill = mySkills.find((s) => s._id === form.skillId)?.title || ""
      const { data } = await api.post("/assessments/ai-search", {
        prompt: aiPrompt,
        difficulty: form.difficulty,
        count: form.questionCount,
        skill: selectedSkill,
      })
      setAiQuestions(data.questions)
      // Auto-select initial batch
      setSelectedQuestions(data.questions.slice(0, form.questionCount))
    } catch (err) {
      setError(err.response?.data?.message || "Failed to generate AI questions")
    } finally {
      setLoading(false)
    }
  }

  const toggleSelectQuestion = (q) => {
    setSelectedQuestions((prev) => {
      const exists = prev.some((x) => x.id === q.id || x.title === q.title)
      if (exists) return prev.filter((x) => x.id !== q.id && x.title !== q.title)
      return [...prev, q]
    })
  }

  const handleCreateAssessment = async () => {
    if (selectedQuestions.length === 0) {
      setError("Please select at least one question")
      return
    }
    setLoading(true)
    setError("")
    try {
      await api.post("/assessments", {
        ...form,
        selectedQuestions,
      })
      onCreated()
    } catch (err) {
      setError(err.response?.data?.message || "Could not create assessment")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white border border-paper-dim rounded-2xl p-6 mb-6 shadow-sm">
      <div className="flex items-center justify-between border-b border-paper-dim pb-4 mb-6">
        <div>
          <h2 className="font-display text-xl text-ink">Create Coding Assessment</h2>
          <p className="font-body text-xs text-moss">
            AI-assisted assessment generator. No manual question writing required.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs font-mono px-2.5 py-1 rounded-full ${step === 1 ? "bg-coral text-white font-bold" : "bg-paper-dim text-moss"}`}>
            1. Details
          </span>
          <span className="text-moss text-xs">→</span>
          <span className={`text-xs font-mono px-2.5 py-1 rounded-full ${step === 2 ? "bg-coral text-white font-bold" : "bg-paper-dim text-moss"}`}>
            2. AI Questions
          </span>
        </div>
      </div>

      {error && <Banner type="error">{error}</Banner>}

      {step === 1 ? (
        /* STEP 1: Assessment Details */
        <div className="space-y-4">
          <div>
            <label className="block font-body text-xs font-semibold text-ink mb-1">Assessment Name</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. JavaScript Fundamentals Test"
              required
              className="w-full px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink placeholder:text-moss/50 focus:outline-none focus:ring-2 focus:ring-coral/40"
            />
          </div>

          <div>
            <label className="block font-body text-xs font-semibold text-ink mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short instructions or rules for learners"
              rows={2}
              className="w-full px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink placeholder:text-moss/50 focus:outline-none focus:ring-2 focus:ring-coral/40"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-body text-xs font-semibold text-ink mb-1">Skill</label>
              <select
                value={form.skillId}
                onChange={(e) => setForm({ ...form, skillId: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink focus:outline-none focus:ring-2 focus:ring-coral/40"
              >
                {mySkills.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.title} ({s.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-body text-xs font-semibold text-ink mb-1">Difficulty</label>
              <select
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink focus:outline-none focus:ring-2 focus:ring-coral/40"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-4 gap-4">
            <div>
              <label className="block font-body text-xs font-semibold text-ink mb-1">Questions Count</label>
              <input
                type="number"
                min={1}
                max={20}
                value={form.questionCount}
                onChange={(e) => setForm({ ...form, questionCount: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-paper-dim bg-white font-mono text-sm"
              />
            </div>
            <div>
              <label className="block font-body text-xs font-semibold text-ink mb-1">Duration (Min)</label>
              <input
                type="number"
                min={5}
                max={300}
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-paper-dim bg-white font-mono text-sm"
              />
            </div>
            <div>
              <label className="block font-body text-xs font-semibold text-ink mb-1">Passing Marks</label>
              <input
                type="number"
                min={0}
                max={form.totalMarks}
                value={form.passingMarks}
                onChange={(e) => setForm({ ...form, passingMarks: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-paper-dim bg-white font-mono text-sm"
              />
            </div>
            <div>
              <label className="block font-body text-xs font-semibold text-ink mb-1">Total Marks</label>
              <input
                type="number"
                min={10}
                max={500}
                value={form.totalMarks}
                onChange={(e) => setForm({ ...form, totalMarks: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-paper-dim bg-white font-mono text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block font-body text-xs font-semibold text-ink mb-2">Allowed Languages</label>
            <div className="flex flex-wrap gap-3">
              {[
                ["javascript", "JavaScript"],
                ["python", "Python"],
              ].map(([lang, label]) => (
                <label key={lang} className="flex items-center gap-2 font-mono text-xs text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.allowedLanguages.includes(lang)}
                    onChange={() => handleLanguageToggle(lang)}
                  />
                  {label}
                </label>
              ))}
            </div>
            <p className="font-body text-[11px] text-moss/70 mt-1">
              Function-graded assessments currently support JavaScript and Python.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-paper-dim">
            {onCancel && (
              <Button type="button" variant="outline" className="w-auto px-6" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button
              type="button"
              variant="primary"
              className="w-auto px-6"
              disabled={!form.title.trim() || !form.skillId || form.allowedLanguages.length === 0}
              onClick={() => {
                if (form.totalMarks <= 0) {
                  setError("Total marks must be greater than 0")
                  return
                }
                if (form.passingMarks < 0 || form.passingMarks > form.totalMarks) {
                  setError("Passing marks must be between 0 and total marks")
                  return
                }
                setError("")
                setStep(2)
                handleAISearch()
              }}
            >
              Next: Generate AI Questions →
            </Button>
          </div>
        </div>
      ) : (
        /* STEP 2: AI Question Search & Selection */
        <div className="space-y-5">
          <div className="bg-deep/5 border border-deep/15 rounded-xl p-4">
            <label className="block font-body text-xs font-semibold text-deep mb-1.5">
              🤖 AI Prompt for Question Generation
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="e.g. Generate beginner JavaScript array questions"
                className="flex-1 px-4 py-2 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink"
              />
              <button
                type="button"
                onClick={handleAISearch}
                disabled={loading}
                className="px-5 py-2 rounded-lg bg-deep text-paper font-body text-sm font-semibold hover:bg-deep-light transition-colors disabled:opacity-50"
              >
                {loading ? "Generating…" : "Generate AI Questions"}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-moss">
            <span>Showing {aiQuestions.length} AI Generated Questions</span>
            <span className="font-semibold text-coral">
              Selected ({selectedQuestions.length}/{form.questionCount})
            </span>
          </div>

          {/* AI Question Cards */}
          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {aiQuestions.map((q) => {
              const isSelected = selectedQuestions.some((x) => x.id === q.id || x.title === q.title)
              return (
                <div
                  key={q.id}
                  className={`border rounded-xl p-4 transition-all ${
                    isSelected
                      ? "border-coral bg-coral/5 shadow-sm"
                      : "border-paper-dim bg-white hover:border-moss/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-display font-bold text-ink text-base">{q.title}</span>
                        <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-paper-dim text-deep font-semibold">
                          {q.difficulty}
                        </span>
                        <span className="font-mono text-[10px] text-moss bg-paper px-2 py-0.5 rounded">
                          {q.topic}
                        </span>
                      </div>
                      <p className="font-body text-xs text-moss line-clamp-2">{q.description}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleSelectQuestion(q)}
                      className={`px-4 py-1.5 rounded-lg text-xs font-body font-semibold transition-colors shrink-0 ${
                        isSelected
                          ? "bg-emerald-600 text-white"
                          : "border border-paper-dim text-ink hover:bg-paper-dim"
                      }`}
                    >
                      {isSelected ? "✓ Selected" : "+ Select"}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 text-[11px] font-mono text-moss/80 mt-2 pt-2 border-t border-paper-dim">
                    <span>⏱ ~{q.estimatedMinutes} min</span>
                    <span>• {q.sampleTestCases?.length || 2} Sample Cases</span>
                    <span>• {q.hiddenTestCases?.length || 4} Hidden Cases (Secured)</span>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="flex justify-between items-center pt-4 border-t border-paper-dim">
            <Button type="button" variant="outline" className="w-auto px-6" onClick={() => setStep(1)}>
              ← Back to Details
            </Button>

            <Button
              type="button"
              variant="primary"
              className="w-auto px-8"
              disabled={loading || selectedQuestions.length === 0}
              onClick={handleCreateAssessment}
            >
              {loading ? "Creating Assessment…" : `Publish Assessment (${selectedQuestions.length} Questions)`}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default AICodingAssessmentBuilder
