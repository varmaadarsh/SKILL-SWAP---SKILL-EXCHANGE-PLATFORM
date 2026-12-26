// ---------------------------------------------------------------------------
// Judge0 CE Integration (Native fetch — zero npm dependencies)
// ---------------------------------------------------------------------------
// Judge0 is a free, open-source online code execution system.
// Self-host: https://github.com/judge0/judge0
// Or use RapidAPI free tier: https://rapidapi.com/judge0-official/api/judge0-ce
//
// Set in .env:
//   JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com   (RapidAPI)
//      or
//   JUDGE0_API_URL=http://localhost:2358              (self-hosted)
//   JUDGE0_API_KEY=your_rapidapi_key                 (only for RapidAPI)
// ---------------------------------------------------------------------------

function getConfig() {
  const baseUrl = process.env.JUDGE0_API_URL || ""
  const rapidKey = process.env.JUDGE0_API_KEY || ""
  return { baseUrl, rapidKey, isRapidApi: baseUrl.includes("rapidapi.com") }
}

// Judge0 language IDs (CE edition)
export const LANGUAGE_IDS = {
  c:          50,
  cpp:        54,
  java:       62,
  python:     71,
  javascript: 63,
  typescript: 74,
  go:         95,
  rust:       73,
  csharp:     51,
  kotlin:     78,
}

// Human-readable language names
export const LANGUAGE_LABELS = {
  c:          "C (GCC 9.2.0)",
  cpp:        "C++ (GCC 9.2.0)",
  java:       "Java (OpenJDK 13)",
  python:     "Python (3.8.1)",
  javascript: "JavaScript (Node.js 12)",
  typescript: "TypeScript (3.7.4)",
  go:         "Go (1.13.5)",
  rust:       "Rust (1.40.0)",
  csharp:     "C# (Mono 6.6.0)",
  kotlin:     "Kotlin (1.3.70)",
}

// Judge0 status IDs to human-readable verdicts
export const STATUS_MAP = {
  1:  "In Queue",
  2:  "Processing",
  3:  "Accepted",
  4:  "Wrong Answer",
  5:  "Time Limit Exceeded",
  6:  "Compilation Error",
  7:  "Runtime Error (SIGSEGV)",
  8:  "Runtime Error (SIGXFSZ)",
  9:  "Runtime Error (SIGFPE)",
  10: "Runtime Error (SIGABRT)",
  11: "Runtime Error (NZEC)",
  12: "Runtime Error (Other)",
  13: "Internal Error",
  14: "Exec Format Error",
}

// Normalize status to our verdict enum
export function normalizeVerdict(statusId) {
  if (statusId === 3) return "Accepted"
  if (statusId === 4) return "Wrong Answer"
  if (statusId === 5) return "Time Limit Exceeded"
  if (statusId === 6) return "Compilation Error"
  if (statusId >= 7 && statusId <= 12) return "Runtime Error"
  if (statusId === 13 || statusId === 14) return "Internal Error"
  return "Internal Error"
}

// Normalize program output before comparing against the expected output.
// A naive `.trim()` + strict `===` fails correct solutions whenever a
// language's runtime differs in line-ending style (CRLF vs LF) or leaves
// trailing spaces / a trailing blank line — none of which should count as
// "wrong answer". This mirrors standard online-judge comparison: normalize
// line endings, strip trailing whitespace per line, and drop leading/
// trailing blank lines, while still comparing real content exactly.
export function normalizeOutput(str) {
  return (str || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, "")) // strip trailing whitespace per line
    .join("\n")
    .replace(/^\n+|\n+$/g, "") // strip leading/trailing blank lines
}

function getHeaders() {
  const { rapidKey, isRapidApi } = getConfig()
  const h = { "Content-Type": "application/json" }
  if (isRapidApi && rapidKey) {
    h["X-RapidAPI-Key"] = rapidKey
    h["X-RapidAPI-Host"] = "judge0-ce.p.rapidapi.com"
  }
  return h
}

// Check if Judge0 is reachable
export async function isJudge0Available() {
  const { baseUrl } = getConfig()
  if (!baseUrl) return false
  try {
    const res = await fetch(`${baseUrl}/about`, {
      headers: getHeaders(),
      signal: AbortSignal.timeout(5000),
    })
    return res.ok
  } catch {
    return false
  }
}

// Submit a single test case to Judge0 and poll until result
export async function judge0Run({
  sourceCode,
  languageKey,
  stdin = "",
  timeLimit = 2,       // seconds
  memoryLimit = 262144 // KB (256 MB)
}) {
  const { baseUrl } = getConfig()
  const languageId = LANGUAGE_IDS[languageKey] || LANGUAGE_IDS.python
  const headers = getHeaders()

  // Submit
  const postRes = await fetch(`${baseUrl}/submissions?base64_encoded=false&wait=false`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      source_code: sourceCode,
      language_id: languageId,
      stdin,
      cpu_time_limit: timeLimit,
      memory_limit: memoryLimit,
    }),
  })

  if (!postRes.ok) {
    throw new Error(`Judge0 POST failed with status ${postRes.status}`)
  }

  const created = await postRes.json()
  const token = created.token

  // Poll until done (max 30s)
  const MAX_POLLS = 30
  for (let i = 0; i < MAX_POLLS; i++) {
    await new Promise((r) => setTimeout(r, 1000))
    const getRes = await fetch(`${baseUrl}/submissions/${token}?base64_encoded=false`, { headers })
    if (!getRes.ok) continue
    const result = await getRes.json()
    const sid = result.status?.id
    if (!sid || sid <= 2) continue // still in queue / processing

    return {
      token,
      statusId: sid,
      verdict: normalizeVerdict(sid),
      stdout: (result.stdout || "").trim(),
      stderr: (result.stderr || "").trim(),
      compileOutput: (result.compile_output || "").trim(),
      runtime: result.time ? Math.round(parseFloat(result.time) * 1000) : null, // ms
      memory: result.memory || null, // KB
    }
  }

  return {
    token: null,
    statusId: 13,
    verdict: "Time Limit Exceeded",
    stdout: "",
    stderr: "Judge timed out waiting for result",
    compileOutput: "",
    runtime: null,
    memory: null,
  }
}

// Run code against an array of test cases sequentially
export async function judge0RunAll({
  sourceCode,
  languageKey,
  testCases,
  timeLimit = 2,
  memoryLimit = 262144,
}) {
  const results = []
  let overallVerdict = "Accepted"
  let passedCount = 0

  for (const tc of testCases) {
    const result = await judge0Run({
      sourceCode,
      languageKey,
      stdin: tc.input,
      timeLimit,
      memoryLimit,
    })

    let passed = false
    if (result.verdict === "Accepted") {
      const actual = normalizeOutput(result.stdout)
      const expected = normalizeOutput(tc.expectedOutput)
      passed = actual === expected
      if (!passed) {
        result.verdict = "Wrong Answer"
        result.statusId = 4
        if (overallVerdict === "Accepted") overallVerdict = "Wrong Answer"
      } else {
        passedCount++
      }
    } else {
      if (overallVerdict === "Accepted") overallVerdict = result.verdict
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