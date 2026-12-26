import { useState, useEffect, useCallback, useRef } from "react"
import Editor from "@monaco-editor/react"
import api from "../../api/axios.js"

const DEFAULT_STARTERS = {
  javascript: `function solve(input) {\n  // Write your code here\n  return null;\n}\n`,
  python:     `def solve(input):\n    # Write your code here\n    pass\n`,
  cpp:        `#include <bits/stdc++.h>\nusing namespace std;\n\n// Write your solution here\n`,
  java:       `import java.util.*;\n\nclass Solution {\n    public static Object solve(Object input) {\n        // Write your solution here\n        return null;\n    }\n}\n`,
  go:         `package main\n\nimport "fmt"\n\nfunc solve(input interface{}) interface{} {\n    // Write your code here\n    return nil\n}\n`,
}

const LearnerAssessmentRunner = ({ assessmentId, onClose }) => {
  const [assessment, setAssessment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0)
  const [language, setLanguage] = useState("javascript")
  const [solutions, setSolutions] = useState({}) // { [qId]: { code, language } }

  // Execution state
  const [running, setRunning] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [runResult, setRunResult] = useState(null)
  const [submitError, setSubmitError] = useState("")
  const [finalSubmission, setFinalSubmission] = useState(null)

  // Timer
  const [timeLeft, setTimeLeft] = useState(null)
  const autoSubmittedRef = useRef(false)
  const solutionsRef = useRef({})
  useEffect(() => {
    solutionsRef.current = solutions
  }, [solutions])

  useEffect(() => {
    api.get(`/assessments/${assessmentId}`)
      .then(({ data }) => {
        const a = data.assessment
        setAssessment(a)
        const allowed = a.allowedLanguages?.[0] || "javascript"
        setLanguage(allowed)

        // Initialize solutions with language-specific starter codes
        const initialSols = {}
        a.questions.forEach((q) => {
          const starterObj = (q.starterCodes || []).find((s) => s.language === allowed)
          initialSols[q._id] = {
            code: starterObj?.code || DEFAULT_STARTERS[allowed] || "",
            language: allowed,
          }
        })
        setSolutions(initialSols)
        setTimeLeft((a.durationMinutes || 45) * 60)
      })
      .catch((err) => setError(err.response?.data?.message || "Could not load assessment"))
      .finally(() => setLoading(false))
  }, [assessmentId])

  const submitSolutions = useCallback(async (payloadSolutions) => {
    if (!assessment) return
    setSubmitting(true)
    setSubmitError("")
    try {
      const { data } = await api.post(`/assessments/${assessment._id}/submit`, {
        solutions: payloadSolutions,
      })
      setFinalSubmission(data.submission)
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Failed to submit assessment")
      autoSubmittedRef.current = false
    } finally {
      setSubmitting(false)
    }
  }, [assessment])

  // Countdown timer with automatic submission at 00:00
  useEffect(() => {
    if (timeLeft === null || finalSubmission) return
    if (timeLeft <= 0) {
      if (!autoSubmittedRef.current && assessment) {
        autoSubmittedRef.current = true
        submitSolutions(solutionsRef.current)
      }
      return
    }
    const timer = setInterval(() => setTimeLeft((t) => (t === null ? null : Math.max(0, t - 1))), 1000)
    return () => clearInterval(timer)
  }, [timeLeft, finalSubmission, assessment, submitSolutions])

  const fmtTime = (seconds) => {
    const safe = Math.max(0, seconds || 0)
    const m = Math.floor(safe / 60)
    const s = safe % 60
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
  }

  const currentQ = assessment?.questions?.[activeQuestionIdx]
  const currentSol = currentQ ? (solutions[currentQ._id] || { code: "", language }) : { code: "", language }
  const activeLanguage = currentSol.language || language

  const handleCodeChange = (newCode) => {
    if (!currentQ) return
    setSolutions((prev) => ({
      ...prev,
      [currentQ._id]: {
        code: newCode,
        language: activeLanguage,
      },
    }))
  }

  const handleLanguageChange = (newLang) => {
    if (newLang === activeLanguage) return
    if (!currentQ) return

    const existingCode = currentSol.code.trim()
    const starterObj = (currentQ.starterCodes || []).find((s) => s.language === newLang)
    const newStarter = starterObj?.code || DEFAULT_STARTERS[newLang] || ""

    // Check if code was modified from previous starter
    const prevStarterObj = (currentQ.starterCodes || []).find((s) => s.language === activeLanguage)
    const prevStarter = prevStarterObj?.code || DEFAULT_STARTERS[activeLanguage] || ""

    if (existingCode && existingCode !== prevStarter.trim()) {
      const confirmChange = window.confirm("Changing language will replace your current code. Continue?")
      if (!confirmChange) return
    }

    setLanguage(newLang)
    setSolutions((prev) => ({
      ...prev,
      [currentQ._id]: {
        code: newStarter,
        language: newLang,
      },
    }))
  }

  // Run Code against visible sample test cases only
  const handleRunCode = async () => {
    if (!currentQ) return
    setRunning(true)
    setRunResult(null)
    try {
      const { data } = await api.post(`/assessments/${assessment._id}/run-sample`, {
        questionId: currentQ._id,
        code: currentSol.code,
        language: activeLanguage,
      })
      setRunResult(data)
    } catch (err) {
      setRunResult({ fatalError: err.response?.data?.message || "Execution failed" })
    } finally {
      setRunning(false)
    }
  }

  // Submit Assessment against ALL hidden test cases via backend sandbox
  const handleSubmitAssessment = async () => {
    const confirmSubmit = window.confirm("Are you sure you want to submit your final assessment?")
    if (!confirmSubmit) return
    autoSubmittedRef.current = true
    await submitSolutions(solutions)
  }

  if (loading) {
    return (
      <div className="fixed inset-0 z-[60] bg-[#1e1e1e] text-white flex items-center justify-center font-mono text-sm">
        Loading Assessment Environment…
      </div>
    )
  }

  if (error || !assessment) {
    return (
      <div className="fixed inset-0 z-[60] bg-[#1e1e1e] text-white flex flex-col items-center justify-center gap-4 font-mono">
        <p className="text-red-400">{error || "Assessment not found"}</p>
        <button onClick={onClose} className="px-4 py-2 bg-gray-800 text-white rounded-lg">Close</button>
      </div>
    )
  }

  // Final Results Screen
  if (finalSubmission) {
    return (
      <div className="fixed inset-0 z-[60] bg-[#1e1e1e] text-white flex flex-col items-center justify-center p-6 font-mono">
        <div className="max-w-lg w-full bg-[#252526] border border-white/10 rounded-2xl p-8 text-center space-y-6">
          <div className="text-5xl">{finalSubmission.passed ? "🎉" : "🎯"}</div>
          <h2 className="text-2xl font-bold font-sans">Assessment Completed</h2>
          
          <div className="bg-white/5 p-4 rounded-xl space-y-2">
            <p className="text-sm text-gray-400">Total Score</p>
            <p className="text-4xl font-bold text-blue-400">
              {finalSubmission.totalScore} / {finalSubmission.maxScore}
            </p>
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
              finalSubmission.passed ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
            }`}>
              {finalSubmission.passed ? "PASSED" : "NEEDS IMPROVEMENT"}
            </span>
          </div>

          <p className="text-xs text-gray-400 font-sans">
            Your evaluation has been recorded and submitted to your mentor.
          </p>

          <button
            onClick={onClose}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-sans font-semibold rounded-xl transition-colors"
          >
            Return to Learner Hub
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-[60] bg-[#1e1e1e] text-gray-200 font-mono flex flex-col overflow-hidden">
      {/* ── TOP ACTION BAR ── */}
      <div className="flex items-center justify-between px-5 py-2.5 bg-[#2d2d2d] border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={onClose} className="text-gray-400 hover:text-white text-lg">←</button>
          <span className="font-sans font-bold text-sm text-white">{assessment.title}</span>
          <span className="text-xs text-gray-400 font-mono">({assessment.questions?.length} Questions)</span>
        </div>

        {/* Question Selector Tabs */}
        <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1">
          {assessment.questions.map((q, idx) => (
            <button
              key={q._id}
              onClick={() => {
                setActiveQuestionIdx(idx)
                setLanguage(solutions[q._id]?.language || assessment.allowedLanguages?.[0] || "javascript")
                setRunResult(null)
              }}
              className={`px-3 py-1 rounded text-xs font-mono transition-colors ${
                activeQuestionIdx === idx
                  ? "bg-blue-600 text-white font-bold"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Q{idx + 1}
            </button>
          ))}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-4">
          <span className={`text-xs font-mono font-bold ${timeLeft < 300 ? "text-red-400 animate-pulse" : "text-emerald-400"}`}>
            ⏱ {fmtTime(timeLeft)}
          </span>

          <select
            value={activeLanguage}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="bg-[#3c3c3c] text-xs font-mono border border-white/10 rounded-lg px-3 py-1.5 text-gray-200 focus:outline-none"
          >
            {(assessment.allowedLanguages || ["javascript", "python"]).map((lang) => (
              <option key={lang} value={lang}>{lang.toUpperCase()}</option>
            ))}
          </select>

          <button
            onClick={handleRunCode}
            disabled={running || submitting}
            className="px-4 py-1.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-xs font-sans font-semibold transition-colors disabled:opacity-40"
          >
            {running ? "Running…" : "▶ Run Code"}
          </button>

          <button
            onClick={handleSubmitAssessment}
            disabled={running || submitting}
            className="px-5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-sans font-semibold transition-colors disabled:opacity-40"
          >
            {submitting ? "Evaluating…" : "↑ Submit Assessment"}
          </button>
        </div>
      </div>

      {submitError && (
        <div className="px-5 py-2 bg-red-900/40 border-b border-red-500/30 text-red-300 text-xs flex items-center justify-between">
          <span>⚠ {submitError}</span>
          <button onClick={() => setSubmitError("")} className="text-red-300 hover:text-white">✕</button>
        </div>
      )}

      {/* ── MAIN TWO-PANEL CONTENT ── */}
      <div className="flex flex-1 min-h-0">
        {/* LEFT PANEL — Problem Statement (Clean, Distraction-Free) */}
        <div className="w-[42%] border-r border-white/10 overflow-y-auto p-6 space-y-6 scrollbar-thin">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <h1 className="font-sans text-xl font-bold text-white">{currentQ.title}</h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-bold uppercase">
                {currentQ.difficulty}
              </span>
            </div>
            <p className="text-xs text-gray-400">Marks: {currentQ.marks || 20} pts</p>
          </div>

          <div>
            <h3 className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-2">Problem Statement</h3>
            <p className="font-sans text-sm leading-relaxed text-gray-200 whitespace-pre-line">{currentQ.description}</p>
          </div>

          {currentQ.constraints && (
            <div>
              <h3 className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-2">Constraints</h3>
              <pre className="text-xs bg-white/5 p-3 rounded-lg border border-white/10 text-gray-300 font-mono whitespace-pre-wrap">
                {currentQ.constraints}
              </pre>
            </div>
          )}

          {(currentQ.inputFormat || currentQ.outputFormat) && (
            <div className="grid grid-cols-2 gap-4">
              {currentQ.inputFormat && (
                <div>
                  <h3 className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-1">Input Format</h3>
                  <p className="font-sans text-xs text-gray-300">{currentQ.inputFormat}</p>
                </div>
              )}
              {currentQ.outputFormat && (
                <div>
                  <h3 className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-1">Output Format</h3>
                  <p className="font-sans text-xs text-gray-300">{currentQ.outputFormat}</p>
                </div>
              )}
            </div>
          )}

          {/* Sample Examples */}
          {currentQ.sampleTestCases?.length > 0 && (
            <div>
              <h3 className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-3">Examples</h3>
              <div className="space-y-3">
                {currentQ.sampleTestCases.map((tc, idx) => (
                  <div key={idx} className="border border-white/10 rounded-xl overflow-hidden bg-white/5 p-4 space-y-2">
                    <p className="text-xs text-blue-400 font-bold">Example {idx + 1}</p>
                    <div className="text-xs">
                      <span className="text-gray-400">Input: </span>
                      <code className="text-gray-200">{tc.input}</code>
                    </div>
                    <div className="text-xs">
                      <span className="text-gray-400">Output: </span>
                      <code className="text-gray-200">{tc.expectedOutput}</code>
                    </div>
                    {tc.explanation && (
                      <p className="text-xs font-sans text-gray-400 pt-1 border-t border-white/5">
                        {tc.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PANEL — Monaco Editor + Run Results Drawer */}
        <div className="flex-1 flex flex-col">
          <div className="flex-1 min-h-0">
            <Editor
              height="100%"
              language={activeLanguage === "cpp" ? "cpp" : activeLanguage}
              theme="vs-dark"
              value={currentSol.code}
              onChange={(val) => handleCodeChange(val ?? "")}
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 4,
                wordWrap: "on",
                lineNumbers: "on",
                autoClosingBrackets: "always",
                autoClosingQuotes: "always",
                bracketPairColorization: { enabled: true },
              }}
            />
          </div>

          {/* Bottom Results Drawer */}
          {runResult && (
            <div className="h-48 border-t border-white/10 bg-[#252526] p-4 overflow-y-auto font-mono text-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-gray-300">Run Results (Sample Cases)</span>
                <button onClick={() => setRunResult(null)} className="text-gray-500 hover:text-white">✕</button>
              </div>

              {runResult.fatalError ? (
                <p className="text-red-400">⚠ {runResult.fatalError}</p>
              ) : (
                <div className="space-y-2">
                  {(runResult.results || []).map((r, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg border ${
                        r.passed ? "border-emerald-500/30 bg-emerald-950/20" : "border-red-500/30 bg-red-950/20"
                      }`}
                    >
                      <div className="flex justify-between font-bold mb-1">
                        <span className={r.passed ? "text-emerald-400" : "text-red-400"}>
                          {r.passed ? "✓ Passed" : "✗ Failed"} — Case {idx + 1}
                        </span>
                        {r.runtime != null && <span className="text-gray-500">{r.runtime}ms</span>}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px] mt-1">
                        <div>
                          <span className="text-gray-500">Expected: </span>
                          <span>{currentQ.sampleTestCases?.[idx]?.expectedOutput}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Actual: </span>
                          <span className={r.passed ? "text-emerald-300" : "text-red-300"}>{r.actual || "(no output)"}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default LearnerAssessmentRunner
