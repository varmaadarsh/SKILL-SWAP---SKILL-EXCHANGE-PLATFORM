import { useState, useRef, useEffect, useCallback } from "react"
import Editor from "@monaco-editor/react"
import api from "../api/axios.js"

// ── Language config ──────────────────────────────────────────────────────────
export const LANGUAGES = {
  javascript: { label: "JavaScript",  monacoLang: "javascript", ext: "js"  },
  python:     { label: "Python",      monacoLang: "python",     ext: "py"  },
  cpp:        { label: "C++",         monacoLang: "cpp",        ext: "cpp" },
  java:       { label: "Java",        monacoLang: "java",       ext: "java"},
  c:          { label: "C",           monacoLang: "c",          ext: "c"   },
  typescript: { label: "TypeScript",  monacoLang: "typescript", ext: "ts"  },
  go:         { label: "Go",          monacoLang: "go",         ext: "go"  },
  rust:       { label: "Rust",        monacoLang: "rust",       ext: "rs"  },
  csharp:     { label: "C#",          monacoLang: "csharp",     ext: "cs"  },
  kotlin:     { label: "Kotlin",      monacoLang: "kotlin",     ext: "kt"  },
}

const DEFAULT_STARTERS = {
  javascript: `function solve(nums) {\n  // your code here\n}\n`,
  python:     `def solve(nums):\n    # your code here\n    pass\n`,
  cpp:        `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // read input from cin\n    // write output to cout\n    return 0;\n}\n`,
  java:       `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // your code here\n    }\n}\n`,
  c:          `#include <stdio.h>\nint main() {\n    // your code here\n    return 0;\n}\n`,
  typescript: `function solve(nums: number[]): number {\n  // your code here\n  return 0;\n}\n`,
  go:         `package main\nimport "fmt"\nfunc main() {\n    // your code here\n    fmt.Println("")\n}\n`,
  rust:       `use std::io::{self, BufRead};\nfn main() {\n    let stdin = io::stdin();\n    // your code here\n}\n`,
  csharp:     `using System;\nclass Program {\n    static void Main() {\n        // your code here\n    }\n}\n`,
  kotlin:     `fun main() {\n    // your code here\n}\n`,
}

// ── Difficulty badge ─────────────────────────────────────────────────────────
const DiffBadge = ({ level }) => {
  const map = {
    easy:   "bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30",
    medium: "bg-amber-500/15  text-amber-400  ring-1 ring-amber-500/30",
    hard:   "bg-red-500/15    text-red-400    ring-1 ring-red-500/30",
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold uppercase tracking-wide ${map[level] || map.easy}`}>
      {level}
    </span>
  )
}

// ── Verdict badge ────────────────────────────────────────────────────────────
const VerdictBadge = ({ verdict }) => {
  const map = {
    "Accepted":             "bg-emerald-500/20 text-emerald-300 ring-emerald-500/40",
    "Wrong Answer":         "bg-red-500/20     text-red-300     ring-red-500/40",
    "Compilation Error":    "bg-amber-500/20   text-amber-300   ring-amber-500/40",
    "Runtime Error":        "bg-orange-500/20  text-orange-300  ring-orange-500/40",
    "Time Limit Exceeded":  "bg-blue-500/20    text-blue-300    ring-blue-500/40",
    "Memory Limit Exceeded":"bg-purple-500/20  text-purple-300  ring-purple-500/40",
    "Internal Error":       "bg-gray-500/20    text-gray-300    ring-gray-500/40",
  }
  const cls = map[verdict] || map["Internal Error"]
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-lg text-sm font-mono font-bold ring-1 ${cls}`}>
      {verdict === "Accepted" ? "✓ " : verdict?.startsWith("Time") ? "⏱ " : "✗ "}{verdict || "—"}
    </span>
  )
}

// ── Editor themes ────────────────────────────────────────────────────────────
const THEMES = [
  { id: "vs-dark",    label: "Dark"    },
  { id: "light",      label: "Light"   },
  { id: "hc-black",   label: "High Contrast" },
]

// ── Main JudgeArena ──────────────────────────────────────────────────────────
const JudgeArena = ({ task, onClose }) => {
  const editorRef = useRef(null)

  // ── Editor state ──────────────────────────────────────────────────────────
  const [language, setLanguage]       = useState(() => {
    const supported = task.supportedLanguages || ["javascript"]
    return supported[0] || "javascript"
  })
  const [theme, setTheme]             = useState("vs-dark")
  const [fontSize, setFontSize]       = useState(14)
  const [code, setCode]               = useState("")
  const [fullscreen, setFullscreen]   = useState(false)

  // ── Bottom panel state ────────────────────────────────────────────────────
  const [bottomTab, setBottomTab]     = useState("results")
  const [running, setRunning]         = useState(false)
  const [submitting, setSubmitting]   = useState(false)
  const [runResult, setRunResult]     = useState(null)
  const [submitResult, setSubmitResult] = useState(null)
  const [submissions, setSubmissions] = useState([])
  const [loadingSubs, setLoadingSubs] = useState(false)
  const [customInput, setCustomInput] = useState("")
  const [showCustom, setShowCustom]   = useState(false)

  // ── Left panel state ──────────────────────────────────────────────────────
  const [leftTab, setLeftTab]         = useState("problem")
  const [hintsOpen, setHintsOpen]     = useState(false)
  const [showHint, setShowHint]       = useState(-1) // index of revealed hint

  // ── Timer ─────────────────────────────────────────────────────────────────
  const [elapsed, setElapsed]         = useState(0)
  useEffect(() => {
    const t = setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])
  const fmtTime = (s) => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`

  // ── Sample test cases ─────────────────────────────────────────────────────
  const sampleCases = (task.testCases || []).filter((tc) => tc.isSample)

  // ── Resolve starter code for a given language ─────────────────────────────
  // Priority: (1) a starterCodes[] entry authored specifically for this
  // language, (2) the legacy single-language `task.starterCode` field, but
  // ONLY when the requested language is the one it was actually written in
  // (task.language — defaults to "javascript" for older tasks), (3) the
  // generic per-language template. Without step (2)'s language guard, the
  // legacy JS-shaped snippet would leak into every other language's editor.
  const getStarterCode = useCallback((lang) => {
    const perLang = (task.starterCodes || []).find((sc) => sc.language === lang)
    if (perLang?.code) return perLang.code
    const legacyLang = task.language || "javascript"
    if (lang === legacyLang && task.starterCode) return task.starterCode
    return DEFAULT_STARTERS[lang] || ""
  }, [task])

  // ── Set initial code from starterCodes or defaults ────────────────────────
  useEffect(() => {
    setCode(getStarterCode(language))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, task])

  const handleLanguageChange = (newLang) => {
    if (newLang === language) return
    const isModified = code.trim() !== getStarterCode(language).trim()
    if (isModified) {
      if (!window.confirm("Changing language will replace your current code. Continue?")) return
    }
    setLanguage(newLang)
    setCode(getStarterCode(newLang))
  }

  const handleReset = () => {
    if (!window.confirm("Reset code to starter template?")) return
    setCode(getStarterCode(language))
  }

  // ── Run against sample cases ──────────────────────────────────────────────
  const handleRun = async () => {
    setRunning(true)
    setBottomTab("results")
    setRunResult(null)
    try {
      const { data } = await api.post(`/practice/tasks/${task._id}/run-sample`, {
        code,
        language,
        customInput: showCustom && customInput.trim() ? customInput.trim() : undefined,
      })
      setRunResult(data)
    } catch (err) {
      setRunResult({ fatalError: err.response?.data?.message || "Execution failed" })
    } finally {
      setRunning(false)
    }
  }

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    setSubmitting(true)
    setBottomTab("submit")
    setSubmitResult(null)
    try {
      const { data } = await api.post(`/practice/tasks/${task._id}/submit`, { code, language })
      setSubmitResult(data.submission)
    } catch (err) {
      setSubmitResult({ verdict: "Internal Error", error: err.response?.data?.message || "Submission failed" })
    } finally {
      setSubmitting(false)
    }
  }

  // ── Load submission history ───────────────────────────────────────────────
  const loadHistory = useCallback(async () => {
    setLoadingSubs(true)
    try {
      const { data } = await api.get(`/practice/tasks/${task._id}/submissions`)
      setSubmissions(data.submissions || [])
    } catch { /* silent */ }
    finally { setLoadingSubs(false) }
  }, [task._id])

  useEffect(() => {
    if (bottomTab === "history") loadHistory()
  }, [bottomTab, loadHistory])

  // ── Result rendering helpers ──────────────────────────────────────────────
  const renderRunResult = () => {
    if (!runResult) return <p className="text-gray-500 font-mono text-sm">Click "Run Code" to test against sample cases.</p>
    if (runResult.fatalError) return (
      <div className="space-y-2">
        <p className="text-red-400 font-mono text-sm font-semibold">⚠ {runResult.fatalError}</p>
        {runResult.compileOutput && <pre className="text-red-300/70 text-xs font-mono bg-red-900/20 p-3 rounded-lg overflow-x-auto">{runResult.compileOutput}</pre>}
      </div>
    )
    const cases = showCustom && customInput.trim()
      ? runResult.results || []
      : (runResult.results || [])
    return (
      <div className="space-y-3">
        {cases.map((r, i) => (
          <div key={i} className={`rounded-xl border p-4 ${r.passed ? "border-emerald-500/30 bg-emerald-900/10" : "border-red-500/30 bg-red-900/10"}`}>
            <div className="flex items-center justify-between mb-2">
              <span className={`font-mono text-xs font-bold ${r.passed ? "text-emerald-400" : "text-red-400"}`}>
                {r.passed ? "✓ Passed" : "✗ Failed"} — Case {i + 1}
              </span>
              <div className="flex gap-3 text-xs font-mono text-gray-500">
                {r.runtime != null && <span>⏱ {r.runtime}ms</span>}
                {r.memory  != null && <span>💾 {Math.round(r.memory/1024)}MB</span>}
              </div>
            </div>
            {!showCustom && sampleCases[i] && (
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div>
                  <p className="text-gray-500 mb-1">Input</p>
                  <pre className="bg-gray-900 text-gray-300 p-2 rounded-lg overflow-x-auto">{sampleCases[i].input}</pre>
                </div>
                <div>
                  <p className="text-gray-500 mb-1">Expected</p>
                  <pre className="bg-gray-900 text-gray-300 p-2 rounded-lg overflow-x-auto">{sampleCases[i].expectedOutput}</pre>
                </div>
              </div>
            )}
            {r.actual != null && (
              <div className="mt-2 text-xs font-mono">
                <p className="text-gray-500 mb-1">Your Output</p>
                <pre className={`p-2 rounded-lg overflow-x-auto ${r.passed ? "bg-emerald-900/20 text-emerald-300" : "bg-red-900/20 text-red-300"}`}>{r.actual}</pre>
              </div>
            )}
            {r.error && <p className="mt-2 text-xs text-orange-400 font-mono">{r.error}</p>}
          </div>
        ))}
      </div>
    )
  }

  const renderSubmitResult = () => {
    if (!submitResult) return <p className="text-gray-500 font-mono text-sm">Click "Submit" to evaluate against all test cases.</p>
    if (submitResult.error && !submitResult.verdict) return <p className="text-red-400 font-mono text-sm">⚠ {submitResult.error}</p>
    const passed = submitResult.passedCount ?? 0
    const total  = submitResult.totalCount  ?? (submitResult.testResults?.length ?? 0)
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <VerdictBadge verdict={submitResult.verdict} />
          <span className="font-mono text-gray-400 text-sm">{passed}/{total} test cases passed</span>
          {submitResult.runtime != null && <span className="font-mono text-gray-500 text-xs">⏱ {submitResult.runtime}ms</span>}
          {submitResult.memory  != null && <span className="font-mono text-gray-500 text-xs">💾 {Math.round(submitResult.memory/1024)}MB</span>}
        </div>
        {/* Score bar */}
        <div>
          <div className="flex justify-between text-xs font-mono text-gray-500 mb-1">
            <span>Score</span>
            <span>{submitResult.score ?? 0} / {task.totalMarks || 100}</span>
          </div>
          <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${submitResult.verdict === "Accepted" ? "bg-emerald-500" : "bg-red-500"}`}
              style={{ width: `${Math.round(((submitResult.score??0)/(task.totalMarks||100))*100)}%` }}
            />
          </div>
        </div>
        {/* Test case breakdown (sample only) */}
        {(submitResult.testResults || []).filter((r) => r.isSample).map((r, i) => (
          <div key={i} className={`rounded-xl border p-3 ${r.passed ? "border-emerald-500/30 bg-emerald-900/10" : "border-red-500/30 bg-red-900/10"}`}>
            <p className={`text-xs font-mono font-bold mb-2 ${r.passed ? "text-emerald-400" : "text-red-400"}`}>
              {r.passed ? "✓" : "✗"} Sample Case {i + 1}
            </p>
            {r.input != null && (
              <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                <div><p className="text-gray-500 mb-1">Input</p><pre className="bg-gray-900 text-gray-300 p-2 rounded overflow-x-auto">{r.input}</pre></div>
                <div><p className="text-gray-500 mb-1">Expected</p><pre className="bg-gray-900 text-gray-300 p-2 rounded overflow-x-auto">{r.expectedOutput}</pre></div>
                <div><p className="text-gray-500 mb-1">Got</p><pre className={`p-2 rounded overflow-x-auto ${r.passed ? "bg-emerald-900/20 text-emerald-300" : "bg-red-900/20 text-red-300"}`}>{r.actualOutput || "(no output)"}</pre></div>
              </div>
            )}
            {r.compileOutput && <pre className="mt-2 text-xs text-amber-300 font-mono bg-amber-900/20 p-2 rounded overflow-x-auto">{r.compileOutput}</pre>}
          </div>
        ))}
      </div>
    )
  }

  const verdictColor = (v) => {
    if (!v) return "text-gray-500"
    if (v === "Accepted") return "text-emerald-400"
    if (v === "Wrong Answer") return "text-red-400"
    if (v === "Compilation Error") return "text-amber-400"
    return "text-orange-400"
  }

  // ── Dark theme for left panel ─────────────────────────────────────────────
  const isDark = theme === "vs-dark" || theme === "hc-black"
  const panelBg = isDark ? "bg-[#1e1e1e]" : "bg-white"
  const panelBorder = isDark ? "border-white/10" : "border-gray-200"
  const textPrimary = isDark ? "text-gray-100" : "text-gray-900"
  const textSecondary = isDark ? "text-gray-400" : "text-gray-600"
  const tabBg = isDark ? "bg-[#252526]" : "bg-gray-100"
  const rootBg = isDark ? "bg-[#1e1e1e]" : "bg-gray-50"
  const toolbarBg = isDark ? "bg-[#2d2d2d]" : "bg-gray-100"
  const bottomBg = isDark ? "bg-[#1e1e1e]" : "bg-white"
  const codeBg = isDark ? "bg-[#1e1e1e]" : "bg-white"

  return (
    <div className={`fixed inset-0 z-[60] flex flex-col ${rootBg} ${textPrimary} font-mono overflow-hidden`}>
      {/* ── TOP HEADER BAR ── */}
      <div className={`flex items-center justify-between px-4 py-2 ${toolbarBg} border-b ${panelBorder} shrink-0`}>
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors text-lg leading-none"
            title="Exit arena"
          >
            ←
          </button>
          <span className="font-sans text-sm font-semibold text-blue-400 truncate max-w-[180px]">{task.title}</span>
          <DiffBadge level={task.difficulty || "easy"} />
        </div>

        {/* Language selector */}
        <div className="flex items-center gap-2">
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className={`text-xs font-mono rounded-lg px-2 py-1.5 border ${isDark ? "bg-[#3c3c3c] border-white/10 text-gray-200" : "bg-white border-gray-300 text-gray-700"} focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer`}
          >
            {(task.supportedLanguages || Object.keys(LANGUAGES)).map((lang) => (
              <option key={lang} value={lang}>{LANGUAGES[lang]?.label || lang}</option>
            ))}
          </select>

          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            className={`text-xs font-mono rounded-lg px-2 py-1.5 border ${isDark ? "bg-[#3c3c3c] border-white/10 text-gray-200" : "bg-white border-gray-300 text-gray-700"} focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer`}
          >
            {THEMES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>

          <div className="flex items-center gap-1 border rounded-lg px-2 py-1 ${isDark ? 'border-white/10' : 'border-gray-300'}">
            <button onClick={() => setFontSize((s) => Math.max(10, s - 1))} className="text-gray-400 hover:text-white w-4 text-center">−</button>
            <span className="text-xs text-gray-400 w-6 text-center">{fontSize}</span>
            <button onClick={() => setFontSize((s) => Math.min(24, s + 1))} className="text-gray-400 hover:text-white w-4 text-center">+</button>
          </div>
        </div>

        {/* Timer + action buttons */}
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-gray-500 tabular-nums">⏱ {fmtTime(elapsed)}</span>
          <button
            onClick={handleReset}
            className={`text-xs px-3 py-1.5 rounded-lg border ${isDark ? "border-white/10 text-gray-400 hover:text-white hover:border-white/30" : "border-gray-300 text-gray-500 hover:text-gray-900"} transition-colors`}
          >
            Reset
          </button>
          <button
            onClick={handleRun}
            disabled={running || submitting}
            className="text-xs px-4 py-1.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-white font-sans font-semibold transition-colors disabled:opacity-40 flex items-center gap-1.5"
          >
            {running ? <><span className="inline-block w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Running…</> : "▶ Run Code"}
          </button>
          <button
            onClick={handleSubmit}
            disabled={running || submitting}
            className="text-xs px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-sans font-semibold transition-colors disabled:opacity-40 flex items-center gap-1.5"
          >
            {submitting ? <><span className="inline-block w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Submitting…</> : "↑ Submit"}
          </button>
        </div>
      </div>

      {/* ── MAIN CONTENT AREA ── */}
      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* LEFT PANEL — Problem description */}
        <div className={`w-[38%] flex flex-col border-r ${panelBorder} overflow-hidden shrink-0`}>
          {/* Left tabs */}
          <div className={`flex items-center gap-0 ${tabBg} border-b ${panelBorder} shrink-0`}>
            {[["problem","Problem"],["editorial","Editorial"]].map(([id, label]) => (
              <button
                key={id}
                onClick={() => setLeftTab(id)}
                className={`px-4 py-2.5 text-xs font-sans font-semibold border-b-2 transition-colors ${leftTab === id
                  ? "border-blue-500 text-blue-400"
                  : `border-transparent ${textSecondary} hover:text-blue-400`
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5 scrollbar-thin">
            {leftTab === "problem" ? (
              <>
                {/* Title + meta */}
                <div>
                  <h1 className={`font-sans text-lg font-bold mb-2 ${textPrimary}`}>{task.title}</h1>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <DiffBadge level={task.difficulty || "easy"} />
                    {(task.tags || []).map((tag) => (
                      <span key={tag} className={`text-xs px-2 py-0.5 rounded-full ${isDark ? "bg-blue-500/10 text-blue-400 ring-1 ring-blue-500/20" : "bg-blue-50 text-blue-600"}`}>
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className={`flex gap-4 text-xs ${textSecondary}`}>
                    <span>⏱ Time: {task.timeLimit || 2}s</span>
                    <span>💾 Memory: {task.memoryLimit || 256}MB</span>
                    <span>🏆 Marks: {task.totalMarks || 100}</span>
                    {task.dueDate && (
                      <span>📅 Due: {new Date(task.dueDate).toLocaleDateString()}</span>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <h3 className={`text-xs font-sans font-semibold uppercase tracking-wide ${textSecondary} mb-2`}>Description</h3>
                  <p className={`text-sm font-sans leading-relaxed whitespace-pre-line ${textPrimary}`}>{task.instructions}</p>
                </div>

                {/* Constraints */}
                {task.constraints && (
                  <div>
                    <h3 className={`text-xs font-sans font-semibold uppercase tracking-wide ${textSecondary} mb-2`}>Constraints</h3>
                    <pre className={`text-xs font-mono leading-relaxed whitespace-pre-wrap ${textPrimary} p-3 rounded-lg ${isDark ? "bg-white/5" : "bg-gray-50"} border ${panelBorder}`}>{task.constraints}</pre>
                  </div>
                )}

                {/* Input / Output format */}
                {(task.inputFormat || task.outputFormat) && (
                  <div className="grid grid-cols-2 gap-3">
                    {task.inputFormat && (
                      <div>
                        <h3 className={`text-xs font-sans font-semibold uppercase tracking-wide ${textSecondary} mb-2`}>Input Format</h3>
                        <p className={`text-xs font-sans leading-relaxed ${textPrimary}`}>{task.inputFormat}</p>
                      </div>
                    )}
                    {task.outputFormat && (
                      <div>
                        <h3 className={`text-xs font-sans font-semibold uppercase tracking-wide ${textSecondary} mb-2`}>Output Format</h3>
                        <p className={`text-xs font-sans leading-relaxed ${textPrimary}`}>{task.outputFormat}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Sample test cases */}
                {sampleCases.length > 0 && (
                  <div>
                    <h3 className={`text-xs font-sans font-semibold uppercase tracking-wide ${textSecondary} mb-3`}>Examples</h3>
                    <div className="space-y-3">
                      {sampleCases.map((tc, i) => (
                        <div key={tc._id || i} className={`rounded-xl border ${panelBorder} overflow-hidden`}>
                          <div className={`px-3 py-1.5 text-xs font-mono font-semibold ${isDark ? "bg-white/5 text-gray-400" : "bg-gray-50 text-gray-500"}`}>
                            Example {i + 1}
                          </div>
                          <div className="p-3 space-y-2">
                            <div>
                              <span className={`text-xs ${textSecondary}`}>Input: </span>
                              <code className={`text-xs font-mono ${textPrimary}`}>{tc.input}</code>
                            </div>
                            <div>
                              <span className={`text-xs ${textSecondary}`}>Output: </span>
                              <code className={`text-xs font-mono ${textPrimary}`}>{tc.expectedOutput}</code>
                            </div>
                            {tc.explanation && (
                              <div>
                                <span className={`text-xs ${textSecondary}`}>Explanation: </span>
                                <span className={`text-xs font-sans ${textPrimary}`}>{tc.explanation}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Hints */}
                {(task.hints || []).length > 0 && (
                  <div>
                    <button
                      onClick={() => setHintsOpen((o) => !o)}
                      className={`flex items-center gap-2 text-xs font-sans font-semibold ${textSecondary} hover:text-blue-400 transition-colors`}
                    >
                      💡 Hints ({task.hints.length})
                      <span>{hintsOpen ? "▲" : "▼"}</span>
                    </button>
                    {hintsOpen && (
                      <div className="mt-2 space-y-2">
                        {task.hints.map((h, i) => (
                          <div key={i} className={`rounded-lg border ${panelBorder} overflow-hidden`}>
                            <button
                              onClick={() => setShowHint((cur) => cur === i ? -1 : i)}
                              className={`w-full text-left px-3 py-2 text-xs font-sans ${textSecondary} hover:text-blue-400 transition-colors`}
                            >
                              Hint {i + 1} — click to reveal
                            </button>
                            {showHint === i && (
                              <div className={`px-3 pb-3 text-xs font-sans ${textPrimary} border-t ${panelBorder} pt-2`}>{h}</div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              /* Editorial tab */
              <div>
                <h3 className={`text-xs font-sans font-semibold uppercase tracking-wide ${textSecondary} mb-3`}>Editorial / Solution Approach</h3>
                {task.editorial ? (
                  <p className={`text-sm font-sans leading-relaxed whitespace-pre-line ${textPrimary}`}>{task.editorial}</p>
                ) : (
                  <p className={`text-sm font-sans ${textSecondary} italic`}>No editorial available yet.</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL — Editor + Console */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Monaco Editor */}
          <div className={`flex-1 min-h-0 ${codeBg}`}>
            <Editor
              height="100%"
              language={LANGUAGES[language]?.monacoLang || language}
              theme={theme}
              value={code}
              onChange={(v) => setCode(v ?? "")}
              onMount={(editor) => { editorRef.current = editor }}
              options={{
                fontSize,
                minimap:              { enabled: true },
                scrollBeyondLastLine: false,
                automaticLayout:      true,
                tabSize:              4,
                wordWrap:             "on",
                lineNumbers:          "on",
                folding:              true,
                bracketPairColorization: { enabled: true },
                suggest:              { showKeywords: true },
                formatOnType:         true,
                autoClosingBrackets:  "always",
                autoClosingQuotes:    "always",
                cursorBlinking:       "smooth",
                smoothScrolling:      true,
                renderLineHighlight:  "all",
                stickyScroll:         { enabled: true },
              }}
            />
          </div>

          {/* BOTTOM CONSOLE PANEL */}
          <div className={`h-56 shrink-0 flex flex-col border-t ${panelBorder} ${bottomBg}`}>
            {/* Bottom tabs */}
            <div className={`flex items-center gap-0 ${tabBg} border-b ${panelBorder} shrink-0`}>
              {[
                ["results",  "Test Results"],
                ["submit",   "Submission"],
                ["history",  "History"],
                ["console",  "Console"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setBottomTab(id)}
                  className={`px-4 py-2 text-xs font-sans font-semibold border-b-2 transition-colors ${bottomTab === id
                    ? "border-blue-500 text-blue-400"
                    : `border-transparent ${textSecondary} hover:text-blue-400`
                  }`}
                >
                  {label}
                  {id === "submit" && submitResult && (
                    <span className={`ml-1.5 inline-block w-2 h-2 rounded-full ${submitResult.verdict === "Accepted" ? "bg-emerald-400" : "bg-red-400"}`} />
                  )}
                </button>
              ))}
              {/* Custom input toggle */}
              {bottomTab === "results" && (
                <button
                  onClick={() => setShowCustom((v) => !v)}
                  className={`ml-auto mr-3 text-xs px-2.5 py-1 rounded-lg transition-colors ${showCustom
                    ? "bg-blue-600/20 text-blue-400"
                    : `${isDark ? "text-gray-500 hover:text-gray-300" : "text-gray-400 hover:text-gray-600"}`
                  }`}
                >
                  Custom Input
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 scrollbar-thin">
              {/* Test Results tab */}
              {bottomTab === "results" && (
                <div className="space-y-3">
                  {showCustom && (
                    <div>
                      <p className={`text-xs ${textSecondary} mb-1`}>Custom stdin input:</p>
                      <textarea
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                        rows={3}
                        className={`w-full text-xs font-mono p-2 rounded-lg border ${isDark ? "bg-[#2d2d2d] border-white/10 text-gray-200" : "bg-gray-50 border-gray-300 text-gray-700"} focus:outline-none resize-none`}
                        placeholder="Enter your own test input here…"
                      />
                    </div>
                  )}
                  {renderRunResult()}
                </div>
              )}

              {/* Submission tab */}
              {bottomTab === "submit" && renderSubmitResult()}

              {/* History tab */}
              {bottomTab === "history" && (
                loadingSubs
                  ? <p className={`text-xs ${textSecondary}`}>Loading…</p>
                  : submissions.length === 0
                    ? <p className={`text-xs ${textSecondary}`}>No submissions yet.</p>
                    : (
                      <div className="space-y-2">
                        {submissions.map((s) => (
                          <div key={s._id} className={`flex items-center justify-between rounded-lg border ${panelBorder} px-3 py-2.5`}>
                            <div className="flex items-center gap-3">
                              <VerdictBadge verdict={s.verdict || "Pending"} />
                              <span className={`text-xs font-mono ${textSecondary}`}>{LANGUAGES[s.language]?.label || s.language}</span>
                              <span className={`text-xs font-mono ${textSecondary}`}>Attempt #{s.attemptNumber}</span>
                            </div>
                            <div className="flex items-center gap-4">
                              {s.passedCount != null && s.totalCount != null && (
                                <span className="text-xs font-mono text-gray-500">{s.passedCount}/{s.totalCount}</span>
                              )}
                              {s.runtime != null && <span className="text-xs font-mono text-gray-500">⏱ {s.runtime}ms</span>}
                              {s.memory  != null && <span className="text-xs font-mono text-gray-500">💾 {Math.round(s.memory/1024)}MB</span>}
                              <span className={`text-xs font-mono ${textSecondary}`}>
                                {new Date(s.createdAt).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )
              )}

              {/* Console tab */}
              {bottomTab === "console" && (
                <div className={`text-xs font-mono ${textSecondary} space-y-1`}>
                  <p>Language: <span className="text-blue-400">{LANGUAGES[language]?.label}</span></p>
                  <p>Editor theme: <span className="text-blue-400">{theme}</span></p>
                  <p>Font size: <span className="text-blue-400">{fontSize}px</span></p>
                  <p>Time limit: <span className="text-blue-400">{task.timeLimit || 2}s</span></p>
                  <p>Memory limit: <span className="text-blue-400">{task.memoryLimit || 256}MB</span></p>
                  <p>Supported languages: <span className="text-blue-400">{(task.supportedLanguages || []).join(", ")}</span></p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default JudgeArena
