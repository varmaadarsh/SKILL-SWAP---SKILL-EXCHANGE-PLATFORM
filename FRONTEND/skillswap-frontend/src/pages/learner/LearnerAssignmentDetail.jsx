import { useEffect, useState } from "react"
import { useParams, Link } from "react-router-dom"
import Editor from "@monaco-editor/react"
import {
  ArrowLeft, Play, Upload, History, CheckCircle2, XCircle, Send, RotateCcw, Terminal, AlertTriangle,
} from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"
import { useToast } from "../../components/ui/ToastProvider.jsx"

const LANG_LABELS = {
  c: "C (GCC)",
  cpp: "C++ (G++)",
  java: "Java (OpenJDK)",
  python: "Python 3",
  javascript: "JavaScript (Node.js)",
}

const DEFAULT_SNIPPETS = {
  c: `#include <stdio.h>\n\nint main() {\n    // Read from stdin and print output\n    return 0;\n}\n`,
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    // Read from cin and print output\n    return 0;\n}\n`,
  java: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Read input and print output\n    }\n}\n`,
  python: `import sys\n\ndef main():\n    data = sys.stdin.read().strip()\n    # Process data and print output\n\nif __name__ == "__main__":\n    main()\n`,
  javascript: `const fs = require("fs");\nconst input = fs.readFileSync(0, "utf8").trim();\n// Process input and print with console.log\n`,
}

const verdictColor = (v) => {
  if (v === "Accepted") return "text-emerald-400"
  if (v === "Wrong Answer") return "text-red-400"
  if (v === "Compilation Error") return "text-amber-400"
  if (v === "Time Limit Exceeded") return "text-sky-400"
  return "text-red-400"
}

const LearnerAssignmentDetail = () => {
  const { id } = useParams()
  const toast = useToast()
  const [assignment, setAssignment] = useState(null)
  const [submissions, setSubmissions] = useState([])
  const [format, setFormat] = useState("notes")
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [uploadPct, setUploadPct] = useState(0)

  const [textNote, setTextNote] = useState("")
  const [files, setFiles] = useState([])
  const [videoPreviewUrl, setVideoPreviewUrl] = useState("")

  // LeetCode IDE state
  const [leftTab, setLeftTab] = useState("description") // description | submissions
  const [consoleTab, setConsoleTab] = useState("cases") // cases | custom | result
  const [activeCaseIdx, setActiveCaseIdx] = useState(0)
  const [language, setLanguage] = useState("python")
  const [codeByLang, setCodeByLang] = useState({})
  const [starterByLang, setStarterByLang] = useState({})
  const [customInput, setCustomInput] = useState("")
  const [runResult, setRunResult] = useState(null)
  const [allRunResult, setAllRunResult] = useState(null)
  const [lastSubmitResult, setLastSubmitResult] = useState(null)
  const [running, setRunning] = useState(false)

  const load = async () => {
    try {
      const { data } = await api.get(`/assignments/${id}`)
      setAssignment(data.assignment)
      setSubmissions(data.submissions || [])
      const fmt = data.assignment?.allowedFormats?.[0] || "notes"
      setFormat(fmt === "document" ? "notes" : fmt)
      if (data.assignment?.codeConfig) {
        const langs = data.assignment.codeConfig.supportedLanguages?.length
          ? data.assignment.codeConfig.supportedLanguages
          : ["c", "cpp", "java", "python", "javascript"]
        const starters = {}
        langs.forEach((l) => {
          const found = data.assignment.codeConfig.starterCodes?.find((s) => s.language === l)
          starters[l] = found?.code || DEFAULT_SNIPPETS[l] || ""
        })
        setStarterByLang(starters)
        setCodeByLang((prev) => (Object.keys(prev).length ? prev : starters))
        setLanguage((prev) => (langs.includes(prev) ? prev : langs[0]))
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not load assignment")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => {
    return () => { if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl) }
  }, [videoPreviewUrl])

  const code = codeByLang[language] ?? starterByLang[language] ?? DEFAULT_SNIPPETS[language] ?? ""
  const setCode = (val) => setCodeByLang((prev) => ({ ...prev, [language]: val }))

  const handleResetCode = () => {
    setCode(starterByLang[language] ?? DEFAULT_SNIPPETS[language] ?? "")
    toast.info("Code reset to starter template")
  }

  const handleFilePick = (e) => {
    const picked = Array.from(e.target.files || [])
    setFiles(picked)
    if (format === "video" && picked[0]) {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl)
      setVideoPreviewUrl(URL.createObjectURL(picked[0]))
    }
  }

  const handleRun = async () => {
    if (!code.trim()) return toast.error("Write some code before running")
    const useCustom = consoleTab === "custom" && customInput.length > 0
    setRunning(true)
    setRunResult(null)
    setAllRunResult(null)
    setLastSubmitResult(null)
    setConsoleTab("result")
    setActiveCaseIdx(0)
    try {
      const { data } = await api.post(`/assignments/${id}/run-sample`, {
        code,
        language,
        customInput: useCustom ? customInput : undefined,
      })
      setRunResult(data)
    } catch (err) {
      toast.error(err.response?.data?.message || "Code execution failed")
    } finally {
      setRunning(false)
    }
  }

  const handleRunAll = async () => {
    if (!code.trim()) return toast.error("Write some code before checking")
    setRunning(true)
    setAllRunResult(null)
    setLastSubmitResult(null)
    setRunResult(null)
    setConsoleTab("result")
    try {
      const { data } = await api.post(`/assignments/${id}/run-all`, { code, language })
      setAllRunResult(data)
      setRunResult(null)
      if (data.fatalError) toast.error("Compilation/runtime error — see console.")
      else if (data.completionPct === 100) toast.success(`Accepted! ${data.passedCount}/${data.totalCount} tests passed (100%).`)
      else toast.error(`${data.completionPct}% completed — ${data.passedCount}/${data.totalCount} passed, ${data.failedCount} failed.`)
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not evaluate all test cases")
    } finally {
      setRunning(false)
    }
  }

  const handleSubmitCode = async () => {
    if (!code.trim()) return toast.error("Write your solution code before submitting.")
    setSubmitting(true)
    setLastSubmitResult(null)
    setConsoleTab("result")
    try {
      const { data } = await api.post(`/assignments/${id}/submit`, {
        format: "code",
        code,
        language,
        textNote,
      })
      const sub = data.submission
      setLastSubmitResult({ ...sub, fatalError: data.fatalError, judgeEngine: data.judgeEngine })
      if (sub.judgeVerdict === "Accepted") {
        toast.success(`Accepted! ${sub.judgePassedCount}/${sub.judgeTotalCount} test cases passed.`)
      } else {
        toast.error(`${sub.judgeVerdict || "Failed"} — ${sub.judgePassedCount}/${sub.judgeTotalCount} passed.`)
      }
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || "Submission failed")
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmitFile = async (e) => {
    e.preventDefault()
    if (files.length === 0) return toast.error("Please choose a file before submitting")
    setSubmitting(true)
    setUploadPct(0)
    try {
      const fd = new FormData()
      fd.append("format", format)
      fd.append("textNote", textNote)
      files.forEach((f) => fd.append("files", f))
      await api.post(`/assignments/${id}/submit`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (evt) => {
          if (evt.total) setUploadPct(Math.round((evt.loaded / evt.total) * 100))
        },
      })
      toast.success("Assignment submitted successfully!")
      setFiles([])
      setTextNote("")
      setUploadPct(0)
      if (videoPreviewUrl) { URL.revokeObjectURL(videoPreviewUrl); setVideoPreviewUrl("") }
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || "Submission failed")
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="h-64 bg-white border border-paper-dim rounded-2xl animate-pulse" />
  if (!assignment) return <p className="font-body text-moss">Assignment not found.</p>

  const latest = submissions[0]
  const sampleCases = assignment.codeConfig?.testCases || []
  const allowedLangs = assignment.codeConfig?.supportedLanguages?.length
    ? assignment.codeConfig.supportedLanguages
    : ["c", "cpp", "java", "python", "javascript"]

  // Pre-submit completion indicator
  let completionPct = 0
  let completionDetail = ""
  if (format === "code") {
    if (allRunResult) {
      completionPct = allRunResult.completionPct ?? 0
      completionDetail = `${allRunResult.passedCount}/${allRunResult.totalCount} test cases passed on last run (${allRunResult.hiddenPassed}/${allRunResult.hiddenTotal} hidden)`
    } else if (lastSubmitResult && lastSubmitResult.judgeTotalCount > 0) {
      completionPct = Math.round((lastSubmitResult.judgePassedCount / lastSubmitResult.judgeTotalCount) * 100)
      completionDetail = `${lastSubmitResult.judgePassedCount}/${lastSubmitResult.judgeTotalCount} passed on last submission (${lastSubmitResult.judgeVerdict})`
    } else {
      completionPct = 0
      completionDetail = "Click 'Check All' to verify your completion percentage across sample and hidden tests."
    }
  } else {
    const hasFile = files.length > 0
    const hasNote = textNote.trim().length > 0
    completionPct = (hasFile ? 70 : 0) + (hasNote ? 30 : 0)
    completionDetail = hasFile
      ? hasNote ? "Ready to submit!" : "File attached — add an optional note or submit now."
      : "Attach your required file to complete the submission."
  }

  // ── FULL LEETCODE-STYLE SPLIT IDE FOR CODE ASSIGNMENTS ──
  if (format === "code") {
    const activeRunCase = runResult?.results?.[activeCaseIdx] || null
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/learner/assignments" className="inline-flex items-center gap-1.5 text-sm font-body text-moss hover:text-coral">
            <ArrowLeft className="w-4 h-4" /> Assignments
          </Link>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-deep bg-white border border-paper-dim px-3 py-1 rounded-full">
              {completionPct}% completed
            </span>
            <StatusBadge status={latest ? latest.status : "not_started"} />
          </div>
        </div>

        {/* Completion Progress Bar */}
        <div className="bg-white border border-paper-dim rounded-xl px-4 py-2.5 flex items-center gap-4">
          <div className="flex-1 h-2 bg-paper-dim rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${completionPct === 100 ? "bg-emerald-500" : "bg-coral"}`}
              style={{ width: `${completionPct}%` }}
            />
          </div>
          <span className="font-body text-xs text-moss shrink-0 hidden sm:inline">{completionDetail}</span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 min-h-[700px]">
          {/* LEFT PANE: Problem Description / Submissions */}
          <div className="xl:col-span-5 bg-white border border-paper-dim rounded-2xl flex flex-col overflow-hidden">
            <div className="flex items-center gap-1 px-4 pt-3 border-b border-paper-dim bg-paper/40">
              <button
                type="button"
                onClick={() => setLeftTab("description")}
                className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors ${leftTab === "description" ? "border-coral text-ink" : "border-transparent text-moss hover:text-ink"}`}
              >
                Description
              </button>
              <button
                type="button"
                onClick={() => setLeftTab("submissions")}
                className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors inline-flex items-center gap-1 ${leftTab === "submissions" ? "border-coral text-ink" : "border-transparent text-moss hover:text-ink"}`}
              >
                <History className="w-3.5 h-3.5" /> Submissions ({submissions.length})
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-5 max-h-[660px]">
              {leftTab === "description" ? (
                <>
                  <div>
                    <span className="font-mono text-[10px] uppercase text-coral">{assignment.course?.title} · Max {assignment.maxMarks} pts</span>
                    <h1 className="font-display text-2xl text-ink mt-1">{assignment.title}</h1>
                    {assignment.dueDate && (
                      <p className="font-mono text-[11px] text-moss mt-1">Deadline: {new Date(assignment.dueDate).toLocaleDateString()}</p>
                    )}
                  </div>

                  <p className="font-body text-sm text-ink whitespace-pre-wrap leading-relaxed">
                    {assignment.codeConfig?.problemStatement || assignment.description || assignment.question}
                  </p>

                  {assignment.codeConfig?.inputFormat && (
                    <div>
                      <h3 className="font-mono text-[10px] uppercase text-moss mb-1">Input Format</h3>
                      <p className="font-body text-xs text-ink whitespace-pre-wrap bg-paper/60 p-3 rounded-xl">{assignment.codeConfig.inputFormat}</p>
                    </div>
                  )}
                  {assignment.codeConfig?.outputFormat && (
                    <div>
                      <h3 className="font-mono text-[10px] uppercase text-moss mb-1">Output Format</h3>
                      <p className="font-body text-xs text-ink whitespace-pre-wrap bg-paper/60 p-3 rounded-xl">{assignment.codeConfig.outputFormat}</p>
                    </div>
                  )}

                  {assignment.codeConfig?.examples?.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="font-mono text-[10px] uppercase text-moss">Examples</h3>
                      {assignment.codeConfig.examples.map((ex, i) => (
                        <div key={i} className="p-3.5 rounded-xl bg-paper/70 border border-paper-dim font-mono text-xs space-y-1.5">
                          <p className="text-[10px] uppercase text-deep font-bold">Example {i + 1}</p>
                          <p><span className="text-moss">Input:</span> <span className="whitespace-pre-wrap">{ex.input || "(empty)"}</span></p>
                          <p><span className="text-moss">Output:</span> <span className="whitespace-pre-wrap">{ex.output}</span></p>
                          {ex.explanation && <p className="font-body text-[11px] text-moss pt-0.5">Explanation: {ex.explanation}</p>}
                        </div>
                      ))}
                    </div>
                  )}

                  {assignment.codeConfig?.constraints?.length > 0 && (
                    <div>
                      <h3 className="font-mono text-[10px] uppercase text-moss mb-1">Constraints</h3>
                      <ul className="list-disc list-inside text-xs font-mono text-deep space-y-1">
                        {assignment.codeConfig.constraints.map((c, i) => <li key={i}>{c}</li>)}
                      </ul>
                    </div>
                  )}

                  <p className="font-mono text-[11px] text-moss pt-2 border-t border-paper-dim">
                    Time: {assignment.codeConfig?.timeLimitSeconds || 2}s · Memory: {assignment.codeConfig?.memoryLimitMb || 256}MB · {sampleCases.length} sample + {assignment.codeConfig?.hiddenCount || 0} hidden test cases
                  </p>
                </>
              ) : (
                <div className="space-y-3">
                  {submissions.length === 0 ? (
                    <p className="font-body text-sm text-moss py-8 text-center">No submissions yet.</p>
                  ) : submissions.map((sub) => (
                    <div key={sub._id} className="p-4 rounded-xl border border-paper-dim bg-paper/30 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-mono text-xs font-bold ${sub.judgeVerdict === "Accepted" ? "text-emerald-700" : "text-red-600"}`}>
                          {sub.judgeVerdict || sub.status}
                        </span>
                        <span className="font-mono text-[10px] text-moss">Attempt #{sub.attemptNumber} · {sub.language}</span>
                      </div>
                      <p className="font-mono text-[11px] text-ink">
                        {sub.judgePassedCount}/{sub.judgeTotalCount} passed · Score: {sub.marksObtained ?? sub.autoScore ?? 0}/{assignment.maxMarks}
                      </p>
                      <p className="font-mono text-[10px] text-moss">{new Date(sub.createdAt).toLocaleString()}</p>
                      {sub.mentorComments && (
                        <p className="text-xs font-body bg-white p-2 rounded-lg border border-paper-dim mt-1">
                          <strong>Mentor:</strong> {sub.mentorComments}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT PANE: Dark LeetCode IDE + Console */}
          <div className="xl:col-span-7 bg-[#0F1419] border border-gray-800 rounded-2xl flex flex-col overflow-hidden text-gray-100">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#161D24] border-b border-white/10">
              <div className="flex items-center gap-2">
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs font-mono text-white focus:outline-none"
                >
                  {allowedLangs.map((l) => (
                    <option key={l} value={l} className="text-ink">{LANG_LABELS[l] || l}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleResetCode}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
                  title="Reset to starter code"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRun}
                  disabled={running || submitting}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" /> {running ? "Running…" : "Run"}
                </button>
                <button
                  type="button"
                  onClick={handleRunAll}
                  disabled={running || submitting}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Check All
                </button>
                <button
                  type="button"
                  onClick={handleSubmitCode}
                  disabled={running || submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" /> {submitting ? "Judging…" : "Submit"}
                </button>
              </div>
            </div>

            {/* Monaco Editor */}
            <div className="flex-1 min-h-[360px]">
              <Editor
                height="380px"
                language={language === "c" ? "c" : language}
                theme="vs-dark"
                value={code}
                onChange={(v) => setCode(v ?? "")}
                options={{
                  minimap: { enabled: false },
                  fontSize: 13,
                  scrollBeyondLastLine: false,
                  padding: { top: 12 },
                }}
              />
            </div>

            {/* Console Drawer: Testcase / Custom Input / Result */}
            <div className="border-t border-white/10 bg-[#131920] flex flex-col min-h-[240px]">
              <div className="flex items-center gap-1 px-4 pt-2 border-b border-white/10">
                {[
                  { id: "cases", label: "Testcase" },
                  { id: "custom", label: "Custom Input" },
                  { id: "result", label: "Test Result" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setConsoleTab(t.id)}
                    className={`px-3 py-1.5 text-xs font-mono border-b-2 transition-colors inline-flex items-center gap-1 ${
                      consoleTab === t.id ? "border-coral text-white font-semibold" : "border-transparent text-gray-400 hover:text-gray-200"
                    }`}
                  >
                    {t.id === "result" && <Terminal className="w-3 h-3" />} {t.label}
                  </button>
                ))}
              </div>

              <div className="p-4 flex-1 overflow-y-auto max-h-[260px] font-mono text-xs space-y-3">
                {consoleTab === "cases" && (
                  sampleCases.length === 0 ? (
                    <p className="text-amber-400">No sample test cases configured. Use Custom Input or click Check All.</p>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-1.5">
                        {sampleCases.map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setActiveCaseIdx(idx)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] border ${activeCaseIdx === idx ? "bg-white/15 border-white/40 text-white" : "bg-white/5 border-white/10 text-gray-400"}`}
                          >
                            Case {idx + 1}
                          </button>
                        ))}
                      </div>
                      {sampleCases[activeCaseIdx] && (
                        <div className="space-y-2">
                          <div>
                            <span className="text-gray-400 text-[10px] uppercase block mb-0.5">Input</span>
                            <pre className="p-2.5 rounded-lg bg-black/40 text-gray-100 whitespace-pre-wrap">{sampleCases[activeCaseIdx].input || "(empty)"}</pre>
                          </div>
                          <div>
                            <span className="text-gray-400 text-[10px] uppercase block mb-0.5">Expected Output</span>
                            <pre className="p-2.5 rounded-lg bg-black/40 text-emerald-300 whitespace-pre-wrap">{sampleCases[activeCaseIdx].expectedOutput}</pre>
                          </div>
                        </div>
                      )}
                    </>
                  )
                )}

                {consoleTab === "custom" && (
                  <div className="space-y-2">
                    <p className="text-[11px] text-gray-400">Enter custom stdin and click Run to test your code against it.</p>
                    <textarea
                      rows={4}
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      placeholder="e.g. 2 4 6 7"
                      className="w-full p-2.5 rounded-lg bg-black/40 border border-white/15 text-gray-100 focus:outline-none focus:border-coral"
                    />
                  </div>
                )}

                {consoleTab === "result" && (
                  running || submitting ? (
                    <p className="text-gray-400 animate-pulse">Executing your code in the sandbox…</p>
                  ) : lastSubmitResult ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-sm font-bold inline-flex items-center gap-1.5 ${verdictColor(lastSubmitResult.judgeVerdict)}`}>
                          {lastSubmitResult.judgeVerdict === "Accepted" ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                          {lastSubmitResult.judgeVerdict}
                        </span>
                        <span className="text-[11px] text-gray-400">
                          {lastSubmitResult.judgePassedCount}/{lastSubmitResult.judgeTotalCount} passed · Engine: {lastSubmitResult.judgeEngine || "judge"}
                        </span>
                      </div>
                      {lastSubmitResult.fatalError && (
                        <pre className="p-3 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 whitespace-pre-wrap">{lastSubmitResult.fatalError}</pre>
                      )}
                      {lastSubmitResult.judgeResults?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {lastSubmitResult.judgeResults.map((r, i) => (
                            <span key={i} className={`px-2 py-1 rounded text-[11px] ${r.passed ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-300"}`}>
                              {r.isSample ? `Sample #${i + 1}` : `Hidden #${i + 1}`}: {r.passed ? "Pass" : "Fail"}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : allRunResult ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-sm font-bold inline-flex items-center gap-1.5 ${verdictColor(allRunResult.overallVerdict)}`}>
                          {allRunResult.completionPct === 100 ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                          {allRunResult.fatalError ? "Error" : allRunResult.overallVerdict} ({allRunResult.completionPct}%)
                        </span>
                        <span className="text-[11px] text-gray-400">
                          Total: {allRunResult.passedCount}/{allRunResult.totalCount} · Hidden: {allRunResult.hiddenPassed}/{allRunResult.hiddenTotal}
                        </span>
                      </div>
                      {allRunResult.fatalError ? (
                        <pre className="p-3 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 whitespace-pre-wrap">{allRunResult.fatalError}</pre>
                      ) : allRunResult.sampleResults?.map((r) => (
                        <div key={r.index} className={`p-2.5 rounded-lg border space-y-1 ${r.passed ? "bg-emerald-500/10 border-emerald-500/20" : "bg-red-500/10 border-red-500/20"}`}>
                          <p className={r.passed ? "text-emerald-300 font-semibold" : "text-red-300 font-semibold"}>Sample #{r.index}: {r.verdict}</p>
                          <p>Input: {r.input || "(empty)"}</p>
                          <p>Expected: {r.expectedOutput}</p>
                          <p>Actual: {r.actualOutput || "(empty)"}</p>
                          {r.error && <p className="text-amber-300">Error: {r.error}</p>}
                        </div>
                      ))}
                    </div>
                  ) : runResult ? (
                    <div className="space-y-2.5">
                      <p className="text-[10px] text-gray-400 uppercase">Engine: {runResult.engine}</p>
                      {runResult.fatalError ? (
                        <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 whitespace-pre-wrap">
                          <p className="font-bold flex items-center gap-1 mb-1"><AlertTriangle className="w-3.5 h-3.5" /> Error</p>
                          {runResult.fatalError}
                        </div>
                      ) : runResult.results?.length > 0 && (
                        <>
                          <div className="flex flex-wrap gap-1.5">
                            {runResult.results.map((r, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setActiveCaseIdx(idx)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] border ${activeCaseIdx === idx ? "bg-white/15 border-white/40" : "bg-white/5 border-white/10"}`}
                              >
                                <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${r.passed === false ? "bg-red-400" : "bg-emerald-400"}`} />
                                {runResult.isCustom ? "Custom" : `Case ${r.index}`}
                              </button>
                            ))}
                          </div>
                          {activeRunCase && (
                            <div className="space-y-1.5">
                              <p className={`font-bold ${activeRunCase.passed === false ? "text-red-400" : "text-emerald-400"}`}>
                                {activeRunCase.verdict}
                              </p>
                              <p><span className="text-gray-400">Input:</span> {activeRunCase.input || "(empty)"}</p>
                              {activeRunCase.expectedOutput !== null && (
                                <p><span className="text-gray-400">Expected:</span> <span className="text-emerald-300">{activeRunCase.expectedOutput}</span></p>
                              )}
                              <p><span className="text-gray-400">Actual:</span> {activeRunCase.actualOutput || "(empty)"}</p>
                              {activeRunCase.error && <p className="text-amber-300">Error: {activeRunCase.error}</p>}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  ) : (
                    <p className="text-gray-400">Click <strong>Run</strong>, <strong>Check All</strong>, or <strong>Submit</strong> to see execution output.</p>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── NOTES / VIDEO SUBMISSION VIEW ──
  return (
    <div className="space-y-6">
      <Link to="/learner/assignments" className="inline-flex items-center gap-1.5 text-sm font-body text-moss hover:text-coral">
        <ArrowLeft className="w-4 h-4" /> Back to Assignments
      </Link>

      <div className="bg-white border border-paper-dim rounded-2xl p-6 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="font-mono text-[11px] uppercase text-coral">{assignment.course?.title} · {format}</span>
            <h1 className="font-display text-2xl sm:text-3xl text-ink mt-0.5">{assignment.title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={latest ? latest.status : "not_started"} />
            <span className="font-mono text-xs bg-paper px-3 py-1 rounded-full text-deep font-semibold">Max {assignment.maxMarks} marks</span>
          </div>
        </div>
        {assignment.question && <p className="font-body text-sm font-semibold text-ink">{assignment.question}</p>}
        {assignment.description && <p className="font-body text-sm text-moss">{assignment.description}</p>}
        {assignment.instructions && (
          <div className="p-4 rounded-xl bg-paper/70 border border-paper-dim">
            <p className="font-mono text-[10px] uppercase text-moss mb-1">Instructions</p>
            <p className="font-body text-sm text-ink whitespace-pre-wrap">{assignment.instructions}</p>
          </div>
        )}
      </div>

      <div className="bg-white border border-paper-dim rounded-2xl p-5 space-y-2">
        <div className="flex items-center justify-between gap-3">
          <p className="font-body text-sm font-semibold text-ink">Completion Status Before Submitting</p>
          <span className="font-mono text-sm font-bold text-coral tabular-nums">{completionPct}% completed</span>
        </div>
        <div className="h-2.5 bg-paper-dim rounded-full overflow-hidden">
          <div className="h-full bg-coral rounded-full transition-all duration-300" style={{ width: `${completionPct}%` }} />
        </div>
        <p className="font-body text-xs text-moss">{completionDetail}</p>
      </div>

      <form onSubmit={handleSubmitFile} className="bg-white border border-paper-dim rounded-2xl p-6 space-y-5">
        <label className="block border-2 border-dashed border-paper-dim hover:border-coral/60 rounded-2xl p-8 text-center cursor-pointer transition-colors bg-paper/30">
          <Upload className="w-8 h-8 text-coral mx-auto mb-2" />
          <p className="font-body text-sm font-medium text-ink">
            {format === "video" ? "Choose or replace video file (MP4, WebM, MOV)" : "Upload Notes / Documents (PDF, DOCX, PPT/PPTX, Images)"}
          </p>
          <input
            type="file"
            accept={format === "video" ? "video/*" : ".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.txt,.zip"}
            multiple={format === "notes" && assignment.allowMultipleFiles !== false}
            onChange={handleFilePick}
            className="sr-only"
          />
        </label>
        {files.length > 0 && (
          <div className="text-xs font-mono text-moss space-y-1">
            {files.map((f, i) => <p key={i}>Selected: {f.name} ({Math.round(f.size / 1024)} KB)</p>)}
          </div>
        )}
        {format === "video" && videoPreviewUrl && (
          <video src={videoPreviewUrl} controls className="w-full max-w-xl rounded-xl border border-paper-dim bg-black" />
        )}
        <div>
          <label className="block font-body text-xs font-medium text-moss mb-1">Notes / Comments for Mentor (optional)</label>
          <textarea value={textNote} onChange={(e) => setTextNote(e.target.value)} rows={2} placeholder="Summarize your approach or questions…" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/40 text-sm font-body" />
        </div>
        <button type="submit" disabled={submitting} className="px-6 py-2.5 rounded-xl bg-coral hover:bg-coral-dim text-white font-body text-sm font-semibold disabled:opacity-60">
          {submitting ? (uploadPct ? `Uploading ${uploadPct}%…` : "Submitting…") : "Submit Assignment"}
        </button>
      </form>

      {submissions.length > 0 && (
        <div className="bg-white border border-paper-dim rounded-2xl p-6 space-y-3">
          <h2 className="font-display text-lg text-ink flex items-center gap-2"><History className="w-5 h-5 text-moss" /> Submission History ({submissions.length})</h2>
          {submissions.map((sub) => (
            <div key={sub._id} className="p-4 rounded-xl border border-paper-dim flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-ink">Attempt #{sub.attemptNumber}</span>
                  <StatusBadge status={sub.status} />
                </div>
                <p className="font-body text-xs text-moss mt-1">{new Date(sub.createdAt).toLocaleString()}</p>
              </div>
              <span className="font-mono text-sm font-semibold text-deep">
                {sub.marksObtained !== null && sub.marksObtained !== undefined ? `${sub.marksObtained}/${assignment.maxMarks}` : "Pending"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default LearnerAssignmentDetail
