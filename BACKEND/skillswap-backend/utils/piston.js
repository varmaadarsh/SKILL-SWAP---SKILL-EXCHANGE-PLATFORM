// ---------------------------------------------------------------------------
// Piston Integration (Native fetch — zero npm dependencies)
// ---------------------------------------------------------------------------
// Piston is a free, open-source multi-language code execution engine.
// https://github.com/engineer-man/piston
//
// No signup and no API key needed — the public instance at emkc.org is used
// by default, which is what makes every language work out of the box for a
// project without any paid or self-hosted infra. It IS rate-limited
// (~5 requests/sec per IP), so for real production traffic self-host Piston
// (see the repo above) and point PISTON_API_URL at your own instance:
//
//   PISTON_API_URL=http://localhost:2000/api/v2   (self-hosted, optional)
//
// If PISTON_API_URL isn't set, the public https://emkc.org/api/v2/piston
// instance is used automatically.
// ---------------------------------------------------------------------------

import { normalizeOutput } from "./judge0.js"

function getBaseUrl() {
  return process.env.PISTON_API_URL || "https://emkc.org/api/v2/piston"
}

// Candidate Piston language names/aliases to try for each of our language
// keys, in priority order. Piston's exact slugs can differ slightly by
// instance/version, so we cross-check these against the live /runtimes
// list rather than hardcoding one name + version.
const LANGUAGE_ALIASES = {
  javascript: ["javascript", "node", "js"],
  typescript: ["typescript", "ts"],
  python:     ["python", "python3", "py"],
  cpp:        ["c++", "cpp"],
  c:          ["c"],
  java:       ["java"],
  go:         ["go", "golang"],
  rust:       ["rust", "rs"],
  csharp:     ["csharp", "c#", "cs", "mono"],
  kotlin:     ["kotlin", "kt"],
}

const FILE_NAMES = {
  javascript: "main.js",
  typescript: "main.ts",
  python:     "main.py",
  cpp:        "main.cpp",
  c:          "main.c",
  java:       "Main.java",
  go:         "main.go",
  rust:       "main.rs",
  csharp:     "main.cs",
  kotlin:     "main.kt",
}

// ── Runtime discovery (cached) ───────────────────────────────────────────────
let runtimesCache = null
let runtimesCacheAt = 0
const RUNTIMES_TTL_MS = 10 * 60 * 1000 // 10 min — runtimes rarely change

async function getRuntimes() {
  const now = Date.now()
  if (runtimesCache && now - runtimesCacheAt < RUNTIMES_TTL_MS) return runtimesCache
  const res = await fetch(`${getBaseUrl()}/runtimes`, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error(`Piston runtimes fetch failed with status ${res.status}`)
  runtimesCache = await res.json()
  runtimesCacheAt = now
  return runtimesCache
}

// Resolve our language key to the exact { language, version } Piston expects
// by matching against whatever the live instance actually reports.
async function resolveRuntime(languageKey) {
  const runtimes = await getRuntimes()
  const candidates = LANGUAGE_ALIASES[languageKey] || [languageKey]
  for (const name of candidates) {
    const match = runtimes.find(
      (rt) => rt.language === name || (rt.aliases || []).includes(name)
    )
    if (match) return { language: match.language, version: match.version }
  }
  return null
}

export async function isPistonAvailable() {
  try {
    const runtimes = await getRuntimes()
    return Array.isArray(runtimes) && runtimes.length > 0
  } catch {
    return false
  }
}

// Run a single test case's stdin through Piston
export async function pistonRun({ sourceCode, languageKey, stdin = "", timeoutMs = 5000 }) {
  const runtime = await resolveRuntime(languageKey)
  if (!runtime) {
    throw new Error(`Piston has no runtime available for "${languageKey}"`)
  }

  const res = await fetch(`${getBaseUrl()}/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      language: runtime.language,
      version:  runtime.version,
      files:    [{ name: FILE_NAMES[languageKey] || "main.txt", content: sourceCode }],
      stdin,
      compile_timeout: Math.min(Math.max(timeoutMs, 5000), 10000),
      run_timeout:     Math.min(timeoutMs, 3000),
    }),
    signal: AbortSignal.timeout(timeoutMs + 8000),
  })

  if (res.status === 401 || res.status === 403) {
    let detail = ""
    try { detail = (await res.json())?.message || "" } catch {}
    const err = new Error(
      `PISTON_UNAUTHORIZED: ${detail || "Public Piston API rejected the request (401/403). Self-host Piston or configure Judge0."}`
    )
    err.code = "PISTON_UNAUTHORIZED"
    throw err
  }
  if (res.status === 429) {
    throw new Error("RATE_LIMITED")
  }
  if (!res.ok) {
    let detail = ""
    try { detail = (await res.json())?.message || "" } catch {}
    throw new Error(`Piston execute failed with status ${res.status}${detail ? `: ${detail}` : ""}`)
  }

  const data = await res.json()
  const compile = data.compile
  const run = data.run || {}

  // Compile-time failure (compiled languages only: C/C++/Java/Go/Rust/C#/Kotlin)
  if (compile && compile.code !== 0) {
    return {
      verdict:       "Compilation Error",
      stdout:        "",
      stderr:        compile.stderr || compile.output || "",
      compileOutput: compile.stderr || compile.output || "",
      runtime:       null,
      memory:        null,
    }
  }

  // Killed by signal — SIGKILL from the timeout wrapper reads as TLE,
  // anything else (SIGSEGV, SIGABRT, ...) is a genuine runtime crash.
  if (run.signal) {
    return {
      verdict:       run.signal === "SIGKILL" ? "Time Limit Exceeded" : "Runtime Error",
      stdout:        run.stdout || "",
      stderr:        run.stderr || run.signal,
      compileOutput: "",
      runtime:       null,
      memory:        null,
    }
  }
  if (run.code !== 0) {
    return {
      verdict:       "Runtime Error",
      stdout:        run.stdout || "",
      stderr:        run.stderr || "",
      compileOutput: "",
      runtime:       null,
      memory:        null,
    }
  }

  return {
    verdict:       "Accepted", // provisional — caller still compares actual vs expected output
    stdout:        run.stdout || "",
    stderr:        run.stderr || "",
    compileOutput: "",
    runtime:       null, // Piston doesn't report timing
    memory:        null, // ...or memory usage
  }
}

// Run against an array of test cases sequentially — same result shape as
// judge0RunAll() so codeSandbox.js can treat either engine identically.
// Sequential + a small delay between calls keeps us under the public
// instance's rate limit.
export async function pistonRunAll({ sourceCode, languageKey, testCases, timeoutMs = 5000 }) {
  const results = []
  let overallVerdict = "Accepted"
  let passedCount = 0

  for (let i = 0; i < testCases.length; i++) {
    const tc = testCases[i]
    if (i > 0) await new Promise((r) => setTimeout(r, 250))

    const result = await pistonRun({ sourceCode, languageKey, stdin: tc.input, timeoutMs })

    // A compile error is fatal for the whole run, same contract as Judge0
    if (result.verdict === "Compilation Error") {
      return {
        results: [{
          ...result,
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          actualOutput: "",
          passed: false,
        }],
        overallVerdict: "Compilation Error",
        passedCount: 0,
        totalCount: testCases.length,
      }
    }

    let passed = false
    if (result.verdict === "Accepted") {
      passed = normalizeOutput(result.stdout) === normalizeOutput(tc.expectedOutput)
      if (!passed) {
        result.verdict = "Wrong Answer"
        if (overallVerdict === "Accepted") overallVerdict = "Wrong Answer"
      } else {
        passedCount++
      }
    } else if (overallVerdict === "Accepted") {
      overallVerdict = result.verdict
    }

    results.push({
      ...result,
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      actualOutput: result.stdout,
      passed,
    })
  }

  return { results, overallVerdict, passedCount, totalCount: testCases.length }
}
