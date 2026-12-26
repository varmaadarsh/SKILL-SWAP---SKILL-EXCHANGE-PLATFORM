import { spawn } from "child_process"
import vm from "vm"
import { judge0RunAll, isJudge0Available, LANGUAGE_LABELS } from "./judge0.js"
import { pistonRunAll, isPistonAvailable } from "./piston.js"

// ---------------------------------------------------------------------------
// Sandboxed code execution — four-tier engine:
//
//   1. JUDGE0 (optional, if self-hosted or RapidAPI key configured):
//      When JUDGE0_API_URL is set, code is sent to Judge0 CE for real
//      compilation and execution in an isolated container, with accurate
//      timing/memory stats and no public rate limit.
//
//   2. PISTON (default, free, no signup/API key required):
//      Real multi-language compilation via the public Piston API — this is
//      what makes every language work out of the box. Rate-limited on the
//      public instance; self-host for production (see utils/piston.js).
//
//   3. DOCKER (JS-only fallback):
//      If neither Judge0 nor Piston is reachable, runs Node.js code in an
//      ephemeral Docker container (`docker run --rm -i --network none
//      --memory 128m ...`). Still isolates from the host but only works
//      for JavaScript.
//
//   4. VM (dev-only last resort):
//      If nothing above is available, uses Node's `vm` module — separate
//      V8 context, no require/process/fs/network, hard timeout. NOT
//      container-grade isolation. Dev only, and JavaScript only.
// ---------------------------------------------------------------------------

const DOCKER_IMAGE = "node:20-alpine"
const DEFAULT_TIMEOUT_MS = 5000
// Real solutions are a few hundred lines at most - 20 KB is already very
// generous headroom. Anything past that is either a mistake or someone
// probing the sandbox, so it's rejected up front before any engine runs it.
const MAX_CODE_LENGTH = 20000

// ── Judge0 path ──────────────────────────────────────────────────────────────
// Used when JUDGE0_API_URL is configured — real multi-language execution.
async function runWithJudge0(code, testCases, language, timeoutMs, memLimitMb) {
  const { results, overallVerdict, passedCount, totalCount } = await judge0RunAll({
    sourceCode:   code,
    languageKey:  language || "javascript",
    testCases,
    timeLimit:    Math.ceil(timeoutMs / 1000),
    memoryLimit:  memLimitMb ? memLimitMb * 1024 : 262144, // MB → KB
  })

  // Check for fatal compile error first
  if (results.length > 0 && results[0].verdict === "Compilation Error") {
    return {
      engine: "judge0",
      fatalError: results[0].compileOutput || "Compilation error",
      compileOutput: results[0].compileOutput,
    }
  }

  return {
    engine: "judge0",
    results: results.map((r) => ({
      passed:   r.passed,
      actual:   r.actualOutput,
      error:    r.stderr || null,
      verdict:  r.verdict,
      runtime:  r.runtime,
      memory:   r.memory,
      compileOutput: r.compileOutput || null,
    })),
    overallVerdict,
    passedCount,
    totalCount,
  }
}

// ── Piston path ──────────────────────────────────────────────────────────────
// Free, no API key — real multi-language compilation. Default engine.
async function runWithPiston(code, testCases, language, timeoutMs) {
  const { results, overallVerdict, passedCount, totalCount } = await pistonRunAll({
    sourceCode:  code,
    languageKey: language || "javascript",
    testCases,
    timeoutMs,
  })

  if (results.length > 0 && results[0].verdict === "Compilation Error") {
    return {
      engine: "piston",
      fatalError: results[0].compileOutput || results[0].stderr || "Compilation error",
      compileOutput: results[0].compileOutput,
    }
  }

  return {
    engine: "piston",
    results: results.map((r) => ({
      passed:   r.passed,
      actual:   r.actualOutput,
      error:    r.stderr || null,
      verdict:  r.verdict,
      runtime:  r.runtime,
      memory:   r.memory,
      compileOutput: r.compileOutput || null,
    })),
    overallVerdict,
    passedCount,
    totalCount,
  }
}

// ── Docker path (JS only) ────────────────────────────────────────────────────
function buildHarnessScript() {
  return `
    let inputData = ""
    process.stdin.on("data", (chunk) => { inputData += chunk })
    process.stdin.on("end", () => {
      let payload
      try {
        payload = JSON.parse(inputData)
      } catch (e) {
        console.log(JSON.stringify({ fatalError: "Could not read submission" }))
        return
      }
      const { code, testCases } = payload
      const results = []
      let solve
      try {
        const factory = new Function(code + "\\n;return typeof solve === 'function' ? solve : null;")
        solve = factory()
      } catch (e) {
        console.log(JSON.stringify({ fatalError: "Syntax error: " + e.message }))
        return
      }
      if (typeof solve !== "function") {
        console.log(JSON.stringify({ fatalError: "Your code must define a function named solve(input)" }))
        return
      }
      for (const tc of testCases) {
        let actual, error = null, passed = false
        try {
          const input = JSON.parse(tc.input)
          const output = solve(input)
          actual = JSON.stringify(output === undefined ? null : output)
          passed = actual === JSON.stringify(JSON.parse(tc.expectedOutput))
        } catch (e) {
          error = e.message
          actual = null
        }
        results.push({ passed, actual, error })
      }
      console.log(JSON.stringify({ results }))
    })
  `
}

function runWithDocker(code, testCases, timeoutMs) {
  return new Promise((resolve, reject) => {
    const harness = buildHarnessScript()
    const child = spawn(
      "docker",
      [
        "run", "--rm", "-i",
        "--network", "none",
        "--memory", "128m",
        "--memory-swap", "128m",
        "--cpus", "0.5",
        "--pids-limit", "64",
        DOCKER_IMAGE, "node", "-e", harness,
      ],
      { stdio: ["pipe", "pipe", "pipe"] }
    )

    let stdout = ""
    let stderr = ""
    let settled = false

    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      child.kill("SIGKILL")
      reject(new Error("TIMEOUT"))
    }, timeoutMs + 1000)

    child.stdout.on("data", (d) => (stdout += d.toString()))
    child.stderr.on("data", (d) => (stderr += d.toString()))

    child.on("error", (err) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(err)
    })

    child.on("close", () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      try {
        resolve(JSON.parse(stdout.trim().split("\n").pop()))
      } catch {
        reject(new Error(stderr || "Sandbox produced no output"))
      }
    })

    child.stdin.write(JSON.stringify({ code, testCases }))
    child.stdin.end()
  })
}

// ── VM path (dev fallback) ────────────────────────────────────────────────────
function runWithVm(code, testCases, timeoutMs) {
  const results = []
  let solve

  try {
    const context = vm.createContext({})
    const script = new vm.Script(`(function(){ ${code}\n; return typeof solve === 'function' ? solve : null; })()`)
    solve = script.runInContext(context, { timeout: timeoutMs })
  } catch (e) {
    return { fatalError: "Syntax error: " + e.message }
  }

  if (typeof solve !== "function") {
    return { fatalError: "Your code must define a function named solve(input)" }
  }

  for (const tc of testCases) {
    let actual = null
    let error = null
    let passed = false
    try {
      const input = JSON.parse(tc.input)
      const context = vm.createContext({ __input: input, __solve: solve })
      const output = vm.runInContext("__solve(__input)", context, {
        timeout: Math.max(250, Math.floor(timeoutMs / Math.max(1, testCases.length))),
      })
      actual = JSON.stringify(output === undefined ? null : output)
      passed = actual === JSON.stringify(JSON.parse(tc.expectedOutput))
    } catch (e) {
      error = e.message
    }
    results.push({ passed, actual, error, verdict: passed ? "Accepted" : (error ? "Runtime Error" : "Wrong Answer") })
  }

  return { results }
}

function normalizeComparableOutput(value, mode) {
  const str = String(value ?? "").trim()
  if (mode === "function") {
    try {
      return JSON.stringify(JSON.parse(str))
    } catch {
      return str
    }
  }
  return str
}

function wrapCodeForFunctionMode(code, language) {
  if (language === "javascript") {
    return `${code}
;(function () {
  const fs = require("fs");
  const raw = fs.readFileSync(0, "utf8").trim();
  const input = raw ? JSON.parse(raw) : undefined;
  if (typeof solve !== "function") {
    console.error("Your code must define a function named solve(input)");
    process.exit(1);
  }
  const output = solve(input);
  process.stdout.write(JSON.stringify(output === undefined ? null : output));
})();
`
  }
  if (language === "python") {
    return `${code}
import json, sys

if __name__ == "__main__":
    raw = sys.stdin.read().strip()
    data = json.loads(raw) if raw else None
    if "solve" not in globals() or not callable(globals()["solve"]):
        sys.stderr.write("Your code must define a function named solve(input)\\n")
        sys.exit(1)
    result = solve(data)
    sys.stdout.write(json.dumps(result, separators=(",", ":")))
`
  }
  return null
}

function recheckFunctionResults(outcome, testCases, mode) {
  if (mode !== "function" || outcome.fatalError || !Array.isArray(outcome.results)) return outcome
  let passedCount = 0
  let overallVerdict = "Accepted"
  const results = outcome.results.map((r, i) => {
    if (r.verdict === "Accepted" || r.verdict === "Wrong Answer") {
      const actualNorm = normalizeComparableOutput(r.actual, mode)
      const expectedNorm = normalizeComparableOutput(testCases[i]?.expectedOutput, mode)
      const passed = actualNorm === expectedNorm
      if (passed) passedCount++
      else if (overallVerdict === "Accepted") overallVerdict = "Wrong Answer"
      return { ...r, actual: actualNorm, passed, verdict: passed ? "Accepted" : "Wrong Answer" }
    }
    if (overallVerdict === "Accepted") overallVerdict = r.verdict || "Runtime Error"
    return r
  })
  return { ...outcome, results, overallVerdict, passedCount, totalCount: testCases.length }
}

// ---------------------------------------------------------------------------
// runTests — public API
//   mode: "stdio" (default) — code reads stdin and writes stdout directly.
//   mode: "function"        — code defines solve(input) and returns JSON value
//                             (currently supported for JavaScript & Python).
// ---------------------------------------------------------------------------
export async function runTests(code, testCases, {
  timeoutMs = DEFAULT_TIMEOUT_MS,
  language = "javascript",
  memLimitMb = 256,
  mode = "stdio",
} = {}) {
  if (!Array.isArray(testCases) || testCases.length === 0) {
    return { engine: "none", fatalError: "No test cases to run against" }
  }
  if (typeof code !== "string" || !code.trim()) {
    return { engine: "none", fatalError: "No code submitted" }
  }
  if (code.length > MAX_CODE_LENGTH) {
    return { engine: "none", fatalError: `Code is too long (max ${MAX_CODE_LENGTH.toLocaleString()} characters)` }
  }

  let execCode = code
  if (mode === "function") {
    const wrapped = wrapCodeForFunctionMode(code, language || "javascript")
    if (!wrapped) {
      return {
        engine: "none",
        fatalError: `Function-mode grading isn't supported for ${LANGUAGE_LABELS[language] || language}. Use JavaScript or Python.`,
      }
    }
    execCode = wrapped
  }

  // 1. Try Judge0 first if explicitly configured (self-hosted / RapidAPI —
  //    gives real timing + memory stats and no public rate limit)
  if (process.env.JUDGE0_API_URL) {
    try {
      const available = await isJudge0Available()
      if (available) {
        const res = await runWithJudge0(execCode, testCases, language, timeoutMs, memLimitMb)
        return recheckFunctionResults(res, testCases, mode)
      }
    } catch (err) {
      console.warn("[codeSandbox] Judge0 failed, falling back:", err.message)
    }
  }

  // 2. Piston — requires self-hosted instance (public emkc.org became
  // whitelist-only on 2026-02-15) or a whitelisted API endpoint.
  let pistonError = null
  let pistonReachableEmpty = false
  try {
    const available = await isPistonAvailable()
    if (available) {
      const res = await runWithPiston(execCode, testCases, language, timeoutMs)
      return recheckFunctionResults(res, testCases, mode)
    } else if (process.env.PISTON_API_URL) {
      pistonReachableEmpty = true
    }
  } catch (err) {
    pistonError = err
    console.warn("[codeSandbox] Piston failed, falling back:", err.message)
  }

  // 3. Neither real compiler service is reachable — for anything but
  // JavaScript there is nothing left that can actually run the code safely.
  if (language && language !== "javascript") {
    if (pistonError?.code === "PISTON_UNAUTHORIZED") {
      return {
        engine: "none",
        fatalError:
          `Cannot execute ${LANGUAGE_LABELS[language] || language}: the public Piston API ` +
          `(emkc.org) is now whitelist-only (HTTP 401). Self-host Piston with Docker ` +
          `(set PISTON_API_URL=http://localhost:2000/api/v2) or configure Judge0 ` +
          `(JUDGE0_API_URL + JUDGE0_API_KEY) in BACKEND/skillswap-backend/.env.`,
      }
    }
    if (pistonError) {
      return {
        engine: "none",
        fatalError: `Cannot execute ${LANGUAGE_LABELS[language] || language}: ${pistonError.message}`,
      }
    }
    if (pistonReachableEmpty) {
      return {
        engine: "none",
        fatalError:
          `Piston is configured at ${process.env.PISTON_API_URL}, but no runtime packages are installed for ${LANGUAGE_LABELS[language] || language} (or Piston is still starting). Install packages via POST ${process.env.PISTON_API_URL}/packages.`,
      }
    }
    return {
      engine: "none",
      fatalError:
        `${LANGUAGE_LABELS[language] || language} isn't available right now — both online ` +
        `judge services (Judge0 and Piston) are unreachable or unconfigured. ` +
        `Self-host Piston with Docker (PISTON_API_URL=http://localhost:2000/api/v2) ` +
        `or configure Judge0 (JUDGE0_API_URL + JUDGE0_API_KEY) in BACKEND/skillswap-backend/.env.`,
    }
  }

  // 4. Docker (JS only — expects solve(input))
  try {
    const outcome = await runWithDocker(code, testCases, timeoutMs)
    return { engine: "docker", ...outcome }
  } catch (err) {
    if (err.message === "TIMEOUT") {
      return { engine: "docker", fatalError: "Your code took too long (possible infinite loop)" }
    }
    // Docker not available → fallback to vm
    const outcome = runWithVm(code, testCases, timeoutMs)
    return { engine: "vm", ...outcome }
  }
}
