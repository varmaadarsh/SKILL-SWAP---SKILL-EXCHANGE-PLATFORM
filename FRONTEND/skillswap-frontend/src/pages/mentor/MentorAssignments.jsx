import { useEffect, useState } from "react"
import Editor from "@monaco-editor/react"
import {
  Plus, ClipboardCheck, ExternalLink, FileText, Video, Code2, CheckCircle2,
  Trash2, Play, ArrowRight, ArrowLeft, Sparkles, XCircle, AlertTriangle,
} from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"
import Modal from "../../components/ui/Modal.jsx"
import { useToast } from "../../components/ui/ToastProvider.jsx"

const LANGS = [
  { id: "c", label: "C (GCC)" },
  { id: "cpp", label: "C++ (G++)" },
  { id: "java", label: "Java (OpenJDK)" },
  { id: "python", label: "Python 3" },
  { id: "javascript", label: "JavaScript (Node.js)" },
]

const STARTERS = {
  c: `#include <stdio.h>\n\nint main() {\n    // Read from stdin and print output\n    return 0;\n}\n`,
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    // Read from cin and print output\n    return 0;\n}\n`,
  java: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Read input and print output\n    }\n}\n`,
  python: `import sys\n\ndef main():\n    data = sys.stdin.read().strip()\n    # Process data and print output\n\nif __name__ == "__main__":\n    main()\n`,
  javascript: `const fs = require("fs");\nconst input = fs.readFileSync(0, "utf8").trim();\n// Process input and print with console.log\n`,
}

const STEPS = [
  "1. Course",
  "2. Student",
  "3. Type",
  "4. Details",
  "5. Publish",
]

const initialForm = () => ({
  courseId: "",
  assignAll: true,
  assignedLearners: [],
  type: "notes",
  title: "",
  question: "",
  description: "",
  instructions: "",
  dueDate: "",
  maxMarks: 100,
  // Code-specific
  problemStatement: "",
  inputFormat: "",
  outputFormat: "",
  constraintsText: "",
  examples: [{ input: "", output: "", explanation: "" }],
  supportedLanguages: ["python", "java", "javascript"],
  starterCodes: { ...STARTERS },
  activeStarterLang: "python",
  testCases: [
    { input: "", expectedOutput: "", isSample: true },
    { input: "", expectedOutput: "", isSample: false },
  ],
  timeLimitSeconds: 2,
  memoryLimitMb: 256,
  referenceLanguage: "python",
  referenceCodes: { ...STARTERS },
})

const MentorAssignments = () => {
  const toast = useToast()
  const [assignments, setAssignments] = useState([])
  const [courses, setCourses] = useState([])
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)

  const [createOpen, setCreateOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(initialForm())
  const [autoQuery, setAutoQuery] = useState("sum of two even numbers")
  const [autoDifficulty, setAutoDifficulty] = useState("easy")
  const [fetchingProblem, setFetchingProblem] = useState(false)
  const [validating, setValidating] = useState(false)
  const [validationResult, setValidationResult] = useState(null)
  const [activeValCase, setActiveValCase] = useState(0)
  const [publishing, setPublishing] = useState(false)

  const [reviewData, setReviewData] = useState(null)
  const [evalTarget, setEvalTarget] = useState(null)
  const [evalForm, setEvalForm] = useState({ status: "approved", marksObtained: "", comments: "", suggestions: "" })

  const load = () => {
    setLoading(true)
    Promise.all([api.get("/assignments/mentor"), api.get("/courses/mine")])
      .then(([aRes, cRes]) => {
        setAssignments(aRes.data.assignments || [])
        setCourses(cRes.data.courses || [])
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  useEffect(() => {
    if (!form.courseId) { setStudents([]); return }
    api.get(`/assignments/course/${form.courseId}/students`)
      .then(({ data }) => setStudents(data.students || []))
      .catch(() => setStudents([]))
  }, [form.courseId])

  const resetCreate = () => {
    setForm(initialForm())
    setStep(0)
    setValidationResult(null)
    setCreateOpen(false)
  }

  const invalidateTests = () => setValidationResult(null)

  const toggleLang = (lid) => {
    setForm((f) => {
      const has = f.supportedLanguages.includes(lid)
      const next = has ? f.supportedLanguages.filter((x) => x !== lid) : [...f.supportedLanguages, lid]
      if (next.length === 0) return f
      const nextStarterLang = next.includes(f.activeStarterLang) ? f.activeStarterLang : next[0]
      const nextRefLang = next.includes(f.referenceLanguage) ? f.referenceLanguage : next[0]
      return {
        ...f,
        supportedLanguages: next,
        activeStarterLang: nextStarterLang,
        referenceLanguage: nextRefLang,
      }
    })
    invalidateTests()
  }

  const handleAutoFillProblem = async () => {
    if (!autoQuery.trim()) return toast.error("Enter a problem topic, e.g. 'sum of two even numbers'")
    setFetchingProblem(true)
    invalidateTests()
    try {
      const { data } = await api.post("/assignments/generate-problem", {
        query: autoQuery.trim(),
        difficulty: autoDifficulty,
      })
      const p = data.problem
      if (!p) return toast.error("Could not generate a problem")
      setForm((f) => ({
        ...f,
        title: p.title || f.title,
        problemStatement: p.problemStatement || "",
        inputFormat: p.inputFormat || "",
        outputFormat: p.outputFormat || "",
        constraintsText: Array.isArray(p.constraints) ? p.constraints.join("\n") : (p.constraints || ""),
        examples: Array.isArray(p.examples) && p.examples.length ? p.examples : f.examples,
        testCases: Array.isArray(p.testCases) && p.testCases.length ? p.testCases : f.testCases,
        starterCodes: { ...STARTERS, ...(p.starterCodes || {}) },
        referenceCodes: { ...STARTERS, ...(p.referenceCodes || {}) },
      }))
      toast.success(
        p.source === "gemini"
          ? `Auto-generated "${p.title}" via Gemini! Click Validate Test Cases to verify.`
          : `Auto-filled "${p.title}" with test cases & reference solutions! Click Validate Test Cases.`
      )
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to fetch coding problem")
    } finally {
      setFetchingProblem(false)
    }
  }

  const handleValidateTestCases = async () => {
    const validCases = form.testCases.filter((tc) => String(tc.expectedOutput ?? "").trim() !== "")
    if (validCases.length === 0) return toast.error("Add at least one test case with expected output")
    const refCode = form.referenceCodes[form.referenceLanguage] || ""
    if (!refCode.trim()) return toast.error("Write a reference solution in the selected language first")
    setValidating(true)
    setValidationResult(null)
    setActiveValCase(0)
    try {
      const { data } = await api.post("/assignments/validate-test-cases", {
        code: refCode,
        language: form.referenceLanguage,
        testCases: validCases,
        mode: "stdio",
        timeLimitSeconds: form.timeLimitSeconds,
        memoryLimitMb: form.memoryLimitMb,
      })
      setValidationResult(data)
      if (data.allPassed) toast.success(`Accepted! All ${data.totalCount}/${data.totalCount} test cases validated (${data.engine}).`)
      else toast.error(data.fatalError ? "Compilation / runtime error — check details below." : `${data.passedCount}/${data.totalCount} passed — fix failing cases before publishing.`)
    } catch (err) {
      toast.error(err.response?.data?.message || "Test case validation failed")
    } finally {
      setValidating(false)
    }
  }

  const handlePublish = async () => {
    if (!form.courseId || !form.title.trim()) return toast.error("Course and title are required")
    if (form.type === "code" && !validationResult?.allPassed) {
      return toast.error("Validate all test cases with a passing reference solution before publishing")
    }
    setPublishing(true)
    try {
      const payload = {
        courseId: form.courseId,
        assignedLearners: form.assignAll ? [] : form.assignedLearners,
        title: form.title,
        question: form.question,
        description: form.description,
        instructions: form.instructions,
        dueDate: form.dueDate || null,
        maxMarks: Number(form.maxMarks) || 100,
        allowedFormats: [form.type],
        ...(form.type === "code"
          ? {
              codeConfig: {
                problemStatement: form.problemStatement,
                inputFormat: form.inputFormat,
                outputFormat: form.outputFormat,
                constraints: form.constraintsText.split("\n").map((s) => s.trim()).filter(Boolean),
                examples: form.examples.filter((ex) => ex.input || ex.output),
                supportedLanguages: form.supportedLanguages,
                starterCodes: form.supportedLanguages.map((l) => ({ language: l, code: form.starterCodes[l] || STARTERS[l] })),
                testCases: form.testCases.filter((tc) => String(tc.expectedOutput ?? "").trim() !== ""),
                mode: "stdio",
                timeLimitSeconds: Number(form.timeLimitSeconds) || 2,
                memoryLimitMb: Number(form.memoryLimitMb) || 256,
                referenceSolution: form.referenceCodes[form.referenceLanguage] || "",
                referenceLanguage: form.referenceLanguage,
                testCasesValidated: true,
              },
            }
          : {}),
      }
      await api.post("/assignments", payload)
      toast.success("Assignment published & student(s) notified!")
      resetCreate()
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not publish assignment")
    } finally {
      setPublishing(false)
    }
  }

  const openSubmissions = async (assignmentId) => {
    try {
      const { data } = await api.get(`/assignments/${assignmentId}`)
      setReviewData(data)
    } catch {
      toast.error("Could not load submissions")
    }
  }

  const handleEvaluate = async (e) => {
    e.preventDefault()
    try {
      await api.post(`/assignments/submissions/${evalTarget._id}/evaluate`, evalForm)
      toast.success("Evaluation saved & learner notified!")
      setEvalTarget(null)
      if (reviewData?.assignment?._id) openSubmissions(reviewData.assignment._id)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save evaluation")
    }
  }

  const toggleStudent = (sid) => {
    setForm((f) => ({
      ...f,
      assignAll: false,
      assignedLearners: f.assignedLearners.includes(sid)
        ? f.assignedLearners.filter((x) => x !== sid)
        : [...f.assignedLearners, sid],
    }))
  }

  const selectedLangObjs = LANGS.filter((l) => form.supportedLanguages.includes(l.id))
  const activeValResult = validationResult?.results?.[activeValCase] || null

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-ink">Assignments &amp; Evaluation</h1>
          <p className="font-body text-sm text-moss mt-1">
            Assign <strong>Notes</strong>, <strong>Video</strong>, or <strong>LeetCode-style Code</strong> tasks (manual or auto-generated).
          </p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim">
          <Plus className="w-4 h-4" /> Create Assignment
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-24 bg-white border border-paper-dim rounded-2xl animate-pulse" />)}</div>
      ) : assignments.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
          <ClipboardCheck className="w-10 h-10 text-moss/40 mx-auto mb-3" />
          <p className="font-body text-sm text-moss">No assignments created yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {assignments.map((a) => (
            <div key={a._id} className="bg-white border border-paper-dim rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg text-ink">{a.title}</h3>
                <p className="font-body text-xs text-moss mt-0.5">
                  {a.course?.title} · Type: <span className="uppercase font-mono">{(a.allowedFormats || []).join(", ")}</span> · Max {a.maxMarks} marks
                  {a.codeConfig?.supportedLanguages?.length > 0 && ` · Languages: ${a.codeConfig.supportedLanguages.join(", ")}`}
                </p>
                <p className="font-mono text-[11px] text-deep mt-1">
                  Assigned: {a.assignedLearners?.length ? a.assignedLearners.map((l) => l.fullName || l.username).join(", ") : "All enrolled"} · {a.submissionsReceived || 0} submitted · {a.evaluatedCount || 0} evaluated
                </p>
              </div>
              <button onClick={() => openSubmissions(a._id)} className="px-4 py-2 rounded-xl bg-deep text-paper text-xs font-semibold hover:bg-deep-light shrink-0">
                Review Submissions
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Guided 5-Step Create Assignment Modal */}
      <Modal open={createOpen} onClose={resetCreate} title="Create Assignment" subtitle="Course → Student → Type → Details → Publish" size="xl">
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5 border-b border-paper-dim pb-3">
            {STEPS.map((label, i) => (
              <span key={label} className={`px-3 py-1 rounded-full text-[11px] font-mono ${step === i ? "bg-deep text-paper font-semibold" : i < step ? "bg-emerald-50 text-emerald-700" : "bg-paper text-moss"}`}>
                {label}
              </span>
            ))}
          </div>

          {step === 0 && (
            <div className="space-y-3">
              <label className="block text-sm font-body font-semibold text-ink">Select Course *</label>
              <select
                value={form.courseId}
                onChange={(e) => setForm((f) => ({ ...f, courseId: e.target.value, assignedLearners: [], assignAll: true }))}
                className="w-full px-4 py-3 rounded-xl border border-paper-dim bg-paper/40 text-sm"
              >
                <option value="">Choose one of your courses…</option>
                {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
              </select>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <p className="font-body text-sm font-semibold text-ink">Select Student(s) enrolled in this course</p>
              <label className="flex items-center gap-3 p-3 rounded-xl border border-paper-dim cursor-pointer bg-paper/40">
                <input type="checkbox" checked={form.assignAll} onChange={(e) => setForm((f) => ({ ...f, assignAll: e.target.checked, assignedLearners: [] }))} />
                <span className="font-body text-sm text-ink">Assign to all active enrolled students ({students.length})</span>
              </label>
              {students.length === 0 ? (
                <p className="font-body text-xs text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
                  No students are actively enrolled in this course yet. You can still publish for future/all enrolled learners.
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2">
                  {students.map((st) => {
                    const checked = !form.assignAll && form.assignedLearners.includes(st._id)
                    return (
                      <label key={st._id} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer text-sm ${checked ? "bg-coral/10 border-coral" : "border-paper-dim bg-white"}`}>
                        <input type="checkbox" checked={checked} onChange={() => toggleStudent(st._id)} />
                        <div>
                          <p className="font-medium text-ink">{st.fullName || st.username}</p>
                          <p className="font-mono text-[10px] text-moss">{st.email}</p>
                        </div>
                      </label>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { id: "notes", title: "Notes / Document", desc: "PDF, DOCX, PPT, images or written notes submission.", icon: FileText },
                { id: "video", title: "Video", desc: "Learner records or uploads a video explanation/demo.", icon: Video },
                { id: "code", title: "Code (LeetCode-style)", desc: "Multi-language sandboxed coding problem (manual or auto-generated).", icon: Code2 },
              ].map((t) => {
                const Icon = t.icon
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => { setForm((f) => ({ ...f, type: t.id })); invalidateTests() }}
                    className={`p-5 rounded-2xl border-2 text-left transition-all space-y-2 ${
                      form.type === t.id ? "border-coral bg-coral/5" : "border-paper-dim hover:border-deep/30"
                    }`}
                  >
                    <Icon className="w-6 h-6 text-deep" />
                    <p className="font-display text-lg text-ink">{t.title}</p>
                    <p className="font-body text-xs text-moss">{t.desc}</p>
                  </button>
                )
              })}
            </div>
          )}

          {step === 3 && (form.type === "notes" || form.type === "video") && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Assignment Title *</label>
                <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Week 2 OOP Design Summary" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/40 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Question / Prompt *</label>
                <textarea rows={2} value={form.question} onChange={(e) => setForm((f) => ({ ...f, question: e.target.value }))} placeholder="e.g. Explain inheritance vs composition with a real-world Java example." className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/40 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Description</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="e.g. Cover key trade-offs and include diagrams or short code snippets." className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/40 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Submission Instructions</label>
                <textarea rows={2} value={form.instructions} onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))} placeholder={form.type === "video" ? "e.g. Record a 3–5 minute video walking through your solution." : "e.g. Upload a clean PDF or DOCX file (max 10 pages)."} className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/40 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Deadline</label>
                  <input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/40 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Maximum Marks</label>
                  <input type="number" min={1} value={form.maxMarks} onChange={(e) => setForm((f) => ({ ...f, maxMarks: Number(e.target.value) }))} placeholder="e.g. 100" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/40 text-sm font-mono" />
                </div>
              </div>
            </div>
          )}

          {step === 3 && form.type === "code" && (
            <div className="space-y-4">
              {/* Auto-Fetch / Generate via API (Optional — manual editing always available!) */}
              <div className="p-4 rounded-2xl bg-deep/5 border border-deep/15 space-y-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-coral" />
                  <p className="font-body text-xs font-bold text-deep uppercase tracking-wide">
                    Auto-Fill Coding Problem via API (or edit manually below)
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={autoQuery}
                    onChange={(e) => setAutoQuery(e.target.value)}
                    placeholder="e.g. sum of two even numbers, two sum, palindrome, fibonacci, factorial…"
                    className="flex-1 px-3 py-2 rounded-xl bg-white border border-paper-dim text-xs"
                  />
                  <select value={autoDifficulty} onChange={(e) => setAutoDifficulty(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-paper-dim text-xs font-mono">
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAutoFillProblem}
                    disabled={fetchingProblem}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-coral hover:bg-coral-dim text-white text-xs font-semibold disabled:opacity-60 shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> {fetchingProblem ? "Fetching…" : "Fetch & Auto-Fill"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-ink mb-1">Problem Title *</label>
                  <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Sum of Even Numbers" className="w-full px-3.5 py-2 rounded-xl border border-paper-dim bg-paper/40 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Deadline</label>
                  <input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} className="w-full px-3.5 py-2 rounded-xl border border-paper-dim bg-paper/40 text-sm" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Problem Statement *</label>
                <textarea rows={3} value={form.problemStatement} onChange={(e) => setForm((f) => ({ ...f, problemStatement: e.target.value }))} placeholder="Describe the problem clearly, e.g. Given a line of integers, print the sum of even numbers." className="w-full px-3.5 py-2 rounded-xl border border-paper-dim bg-paper/40 text-sm" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Input Format</label>
                  <textarea rows={2} value={form.inputFormat} onChange={(e) => setForm((f) => ({ ...f, inputFormat: e.target.value }))} placeholder="e.g. Space-separated integers on one line." className="w-full px-3 py-2 rounded-xl border border-paper-dim bg-paper/40 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Output Format</label>
                  <textarea rows={2} value={form.outputFormat} onChange={(e) => setForm((f) => ({ ...f, outputFormat: e.target.value }))} placeholder="e.g. Print a single integer." className="w-full px-3 py-2 rounded-xl border border-paper-dim bg-paper/40 text-xs" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Constraints (one per line)</label>
                <textarea rows={2} value={form.constraintsText} onChange={(e) => setForm((f) => ({ ...f, constraintsText: e.target.value }))} placeholder={"0 <= N <= 10^5\n-10^6 <= a[i] <= 10^6"} className="w-full px-3 py-2 rounded-xl border border-paper-dim bg-paper/40 text-xs font-mono" />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Time Limit (seconds)</label>
                  <input type="number" min={1} max={15} value={form.timeLimitSeconds} onChange={(e) => setForm((f) => ({ ...f, timeLimitSeconds: Number(e.target.value) }))} className="w-full px-3 py-2 rounded-xl border border-paper-dim text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Memory Limit (MB)</label>
                  <input type="number" min={32} max={1024} value={form.memoryLimitMb} onChange={(e) => setForm((f) => ({ ...f, memoryLimitMb: Number(e.target.value) }))} className="w-full px-3 py-2 rounded-xl border border-paper-dim text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Max Marks</label>
                  <input type="number" min={1} value={form.maxMarks} onChange={(e) => setForm((f) => ({ ...f, maxMarks: Number(e.target.value) }))} className="w-full px-3 py-2 rounded-xl border border-paper-dim text-xs font-mono" />
                </div>
              </div>

              {/* Allowed Languages */}
              <div>
                <p className="text-xs font-semibold text-ink mb-1.5">
                  Allowed Languages ({form.supportedLanguages.length} selected — only these will appear in starter code, validation &amp; learner IDE)
                </p>
                <div className="flex flex-wrap gap-2">
                  {LANGS.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => toggleLang(l.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${form.supportedLanguages.includes(l.id) ? "bg-deep text-paper border-deep" : "bg-paper border-paper-dim text-moss hover:text-ink"}`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Examples */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-ink">Examples (shown to learner)</p>
                  <button type="button" onClick={() => setForm((f) => ({ ...f, examples: [...f.examples, { input: "", output: "", explanation: "" }] }))} className="text-xs text-coral font-semibold hover:underline">+ Add Example</button>
                </div>
                {form.examples.map((ex, i) => (
                  <div key={i} className="grid grid-cols-1 md:grid-cols-3 gap-2 p-2.5 rounded-xl bg-paper/40 border border-paper-dim">
                    <input value={ex.input} onChange={(e) => setForm((f) => ({ ...f, examples: f.examples.map((x, j) => (j === i ? { ...x, input: e.target.value } : x)) }))} placeholder="Example input, e.g. 2 4 5" className="px-2.5 py-1.5 rounded-lg bg-white border border-paper-dim text-xs font-mono" />
                    <input value={ex.output} onChange={(e) => setForm((f) => ({ ...f, examples: f.examples.map((x, j) => (j === i ? { ...x, output: e.target.value } : x)) }))} placeholder="Example output, e.g. 6" className="px-2.5 py-1.5 rounded-lg bg-white border border-paper-dim text-xs font-mono" />
                    <input value={ex.explanation} onChange={(e) => setForm((f) => ({ ...f, examples: f.examples.map((x, j) => (j === i ? { ...x, explanation: e.target.value } : x)) }))} placeholder="Explanation, e.g. 2 + 4 = 6" className="px-2.5 py-1.5 rounded-lg bg-white border border-paper-dim text-xs" />
                  </div>
                ))}
              </div>

              {/* Test Cases */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-ink">Test Cases (Sample &amp; Hidden)</p>
                  <button
                    type="button"
                    onClick={() => { setForm((f) => ({ ...f, testCases: [...f.testCases, { input: "", expectedOutput: "", isSample: false }] })); invalidateTests() }}
                    className="text-xs text-coral font-semibold hover:underline"
                  >
                    + Add Test Case
                  </button>
                </div>
                {form.testCases.map((tc, i) => (
                  <div key={i} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-paper/40 border border-paper-dim">
                    <textarea rows={1} value={tc.input} onChange={(e) => { setForm((f) => ({ ...f, testCases: f.testCases.map((x, j) => (j === i ? { ...x, input: e.target.value } : x)) })); invalidateTests() }} placeholder="Stdin input, e.g. 2 4 6" className="md:col-span-4 px-2.5 py-1.5 rounded-lg bg-white border border-paper-dim text-xs font-mono" />
                    <textarea rows={1} value={tc.expectedOutput} onChange={(e) => { setForm((f) => ({ ...f, testCases: f.testCases.map((x, j) => (j === i ? { ...x, expectedOutput: e.target.value } : x)) })); invalidateTests() }} placeholder="Expected stdout, e.g. 12" className="md:col-span-4 px-2.5 py-1.5 rounded-lg bg-white border border-paper-dim text-xs font-mono" />
                    <label className="md:col-span-3 flex items-center gap-1.5 text-[11px] font-mono text-ink cursor-pointer">
                      <input type="checkbox" checked={tc.isSample} onChange={(e) => { setForm((f) => ({ ...f, testCases: f.testCases.map((x, j) => (j === i ? { ...x, isSample: e.target.checked } : x)) })); invalidateTests() }} />
                      {tc.isSample ? "Sample (visible)" : "Hidden"}
                    </label>
                    <button type="button" onClick={() => { setForm((f) => ({ ...f, testCases: f.testCases.filter((_, j) => j !== i) })); invalidateTests() }} className="md:col-span-1 text-red-400 hover:text-red-600 justify-self-end">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Starter Code — ONLY selected languages */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink">Starter Code (only selected languages)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedLangObjs.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, activeStarterLang: l.id }))}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border ${form.activeStarterLang === l.id ? "bg-coral text-white border-coral" : "bg-white border-paper-dim text-moss"}`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="h-36 rounded-xl overflow-hidden border border-paper-dim">
                  <Editor
                    height="100%"
                    language={form.activeStarterLang === "c" ? "c" : form.activeStarterLang}
                    theme="vs-dark"
                    value={form.starterCodes[form.activeStarterLang] ?? STARTERS[form.activeStarterLang]}
                    onChange={(v) => setForm((f) => ({ ...f, starterCodes: { ...f.starterCodes, [f.activeStarterLang]: v ?? "" } }))}
                    options={{ minimap: { enabled: false }, fontSize: 12 }}
                  />
                </div>
              </div>

              {/* Reference Solution & LeetCode-style Validation Console — ONLY selected languages */}
              <div className="p-4 rounded-2xl border-2 border-deep/15 bg-[#0F1419] text-gray-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-base text-white">Validate Test Cases with Reference Solution *</p>
                    <p className="font-body text-[11px] text-gray-400">Runs against every sample &amp; hidden case using the selected language runtime.</p>
                  </div>
                  <select
                    value={form.referenceLanguage}
                    onChange={(e) => { setForm((f) => ({ ...f, referenceLanguage: e.target.value })); invalidateTests() }}
                    className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 text-xs font-mono text-white"
                  >
                    {selectedLangObjs.map((l) => <option key={l.id} value={l.id} className="text-ink">{l.label}</option>)}
                  </select>
                </div>

                <div className="h-48 rounded-xl overflow-hidden border border-white/10">
                  <Editor
                    height="100%"
                    language={form.referenceLanguage === "c" ? "c" : form.referenceLanguage}
                    theme="vs-dark"
                    value={form.referenceCodes[form.referenceLanguage] ?? STARTERS[form.referenceLanguage]}
                    onChange={(v) => {
                      setForm((f) => ({ ...f, referenceCodes: { ...f.referenceCodes, [f.referenceLanguage]: v ?? "" } }))
                      invalidateTests()
                    }}
                    options={{ minimap: { enabled: false }, fontSize: 12 }}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleValidateTestCases}
                  disabled={validating}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-60"
                >
                  <Play className="w-3.5 h-3.5" /> {validating ? "Running Test Cases…" : "Run & Validate Test Cases"}
                </button>

                {validationResult && (
                  <div className="rounded-xl bg-black/40 border border-white/10 p-4 space-y-3 font-mono text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 font-bold ${validationResult.allPassed ? "text-emerald-400" : "text-red-400"}`}>
                        {validationResult.allPassed ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                        {validationResult.fatalError ? "Error" : validationResult.allPassed ? "Accepted" : "Wrong Answer"}
                        {!validationResult.fatalError && ` (${validationResult.passedCount}/${validationResult.totalCount} passed)`}
                      </span>
                      <span className="text-[10px] text-gray-400 uppercase">Engine: {validationResult.engine}</span>
                    </div>

                    {validationResult.fatalError ? (
                      <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 whitespace-pre-wrap">
                        <p className="font-bold flex items-center gap-1 mb-1"><AlertTriangle className="w-3.5 h-3.5" /> Compile / Runtime Error</p>
                        {validationResult.fatalError}
                      </div>
                    ) : validationResult.results?.length > 0 && (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {validationResult.results.map((r, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setActiveValCase(idx)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] flex items-center gap-1 border ${
                                activeValCase === idx ? "border-white/50 bg-white/15" : "border-white/10 bg-white/5"
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${r.passed ? "bg-emerald-400" : "bg-red-400"}`} />
                              Case {r.index} {r.isSample ? "" : "(H)"}
                            </button>
                          ))}
                        </div>
                        {activeValResult && (
                          <div className="space-y-2 pt-1 text-[11px]">
                            <div>
                              <span className="text-gray-400 block mb-0.5">Input</span>
                              <pre className="p-2 rounded bg-white/5 text-gray-100 whitespace-pre-wrap">{activeValResult.input || "(empty)"}</pre>
                            </div>
                            <div className="grid sm:grid-cols-2 gap-2">
                              <div>
                                <span className="text-gray-400 block mb-0.5">Expected Output</span>
                                <pre className="p-2 rounded bg-white/5 text-emerald-300 whitespace-pre-wrap">{activeValResult.expectedOutput}</pre>
                              </div>
                              <div>
                                <span className="text-gray-400 block mb-0.5">Actual Output</span>
                                <pre className={`p-2 rounded bg-white/5 whitespace-pre-wrap ${activeValResult.passed ? "text-emerald-300" : "text-red-300"}`}>{activeValResult.actualOutput || "(empty)"}</pre>
                              </div>
                            </div>
                            {activeValResult.error && (
                              <div>
                                <span className="text-amber-400 block mb-0.5">Stderr / Error</span>
                                <pre className="p-2 rounded bg-amber-500/10 text-amber-200 whitespace-pre-wrap">{activeValResult.error}</pre>
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-paper/60 border border-paper-dim space-y-2 text-sm font-body">
                <p><strong>Course:</strong> {courses.find((c) => c._id === form.courseId)?.title || "—"}</p>
                <p><strong>Students:</strong> {form.assignAll ? `All active enrolled (${students.length})` : `${form.assignedLearners.length} selected`}</p>
                <p><strong>Type:</strong> <span className="uppercase font-mono text-xs">{form.type}</span></p>
                <p><strong>Title:</strong> {form.title || "—"}</p>
                {form.type === "code" && (
                  <p><strong>Allowed Languages:</strong> {selectedLangObjs.map((l) => l.label).join(", ")}</p>
                )}
                <p><strong>Deadline:</strong> {form.dueDate || "No deadline"}</p>
                <p><strong>Max Marks:</strong> {form.maxMarks}</p>
                {form.type === "code" && (
                  <p className="flex items-center gap-1.5 text-xs">
                    <CheckCircle2 className={`w-4 h-4 ${validationResult?.allPassed ? "text-emerald-600" : "text-red-500"}`} />
                    {validationResult?.allPassed
                      ? `Test cases validated (${validationResult.passedCount}/${validationResult.totalCount} passed via ${validationResult.engine})`
                      : "Test cases NOT validated yet — go back to Step 4"}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handlePublish}
                disabled={publishing || (form.type === "code" && !validationResult?.allPassed)}
                className="w-full py-3 rounded-xl bg-coral hover:bg-coral-dim text-white font-body text-sm font-semibold disabled:opacity-50"
              >
                {publishing ? "Publishing…" : "Publish Assignment"}
              </button>
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-paper-dim">
            <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-paper-dim text-xs disabled:opacity-40">
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            {step < STEPS.length - 1 && (
              <button
                type="button"
                onClick={() => {
                  if (step === 0 && !form.courseId) return toast.error("Select a course first")
                  if (step === 1 && !form.assignAll && form.assignedLearners.length === 0) return toast.error("Select at least one student or assign all")
                  setStep((s) => s + 1)
                }}
                className="inline-flex items-center gap-1 px-5 py-2 rounded-xl bg-deep text-paper text-xs font-semibold hover:bg-deep-light"
              >
                Next <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </Modal>

      {/* Review Submissions Modal */}
      <Modal open={Boolean(reviewData)} onClose={() => setReviewData(null)} title={reviewData?.assignment?.title} subtitle="Learner Submissions" size="xl">
        {reviewData?.submissions?.length === 0 ? (
          <p className="font-body text-sm text-moss py-6 text-center">No submissions received yet.</p>
        ) : (
          <div className="space-y-4">
            {reviewData?.submissions?.map((sub) => (
              <div key={sub._id} className="p-4 rounded-xl border border-paper-dim bg-paper/30 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <strong className="font-body text-sm text-ink">{sub.learner?.fullName || sub.learner?.username}</strong>
                    <span className="font-mono text-[11px] text-moss">Attempt #{sub.attemptNumber} · {sub.format}</span>
                    <StatusBadge status={sub.status} />
                  </div>
                  <button
                    onClick={() => {
                      setEvalTarget(sub)
                      setEvalForm({
                        status: "approved",
                        marksObtained: sub.marksObtained ?? sub.autoScore ?? "",
                        comments: sub.mentorComments || "",
                        suggestions: sub.improvementSuggestions || "",
                      })
                    }}
                    className="px-3 py-1.5 rounded-lg bg-coral text-white text-xs font-semibold"
                  >
                    Evaluate
                  </button>
                </div>
                {sub.judgeVerdict && (
                  <p className="font-mono text-xs text-deep">Judge: {sub.judgeVerdict} ({sub.judgePassedCount}/{sub.judgeTotalCount} passed)</p>
                )}
                {sub.textNote && <p className="font-body text-xs text-ink">{sub.textNote}</p>}
                {sub.files?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {sub.files.map((f, i) => (
                      <a key={i} href={f.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-paper-dim text-xs text-deep hover:border-coral">
                        {f.originalName || "File"} <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                )}
                {sub.code && <pre className="p-3 rounded-lg bg-gray-950 text-gray-100 text-[11px] font-mono overflow-x-auto max-h-40">{sub.code}</pre>}
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal open={Boolean(evalTarget)} onClose={() => setEvalTarget(null)} title="Evaluate Submission">
        <form onSubmit={handleEvaluate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <select value={evalForm.status} onChange={(e) => setEvalForm((f) => ({ ...f, status: e.target.value }))} className="px-3 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm">
              <option value="approved">Approved</option>
              <option value="resubmission_required">Resubmission Required</option>
              <option value="under_review">Under Review</option>
              <option value="rejected">Rejected</option>
            </select>
            <input type="number" min={0} value={evalForm.marksObtained} onChange={(e) => setEvalForm((f) => ({ ...f, marksObtained: e.target.value }))} placeholder="Marks, e.g. 90" className="px-3 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-mono" />
          </div>
          <textarea rows={3} value={evalForm.comments} onChange={(e) => setEvalForm((f) => ({ ...f, comments: e.target.value }))} placeholder="Evaluation comments…" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
          <textarea rows={2} value={evalForm.suggestions} onChange={(e) => setEvalForm((f) => ({ ...f, suggestions: e.target.value }))} placeholder="Improvement suggestions (optional)…" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEvalTarget(null)} className="px-4 py-2 rounded-xl border border-paper-dim text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-deep text-paper text-sm font-semibold">Save Evaluation</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default MentorAssignments
