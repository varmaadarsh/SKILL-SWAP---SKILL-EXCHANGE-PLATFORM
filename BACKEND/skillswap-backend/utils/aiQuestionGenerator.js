import { runTests } from "./codeSandbox.js"

// ---------------------------------------------------------------------------
// AI-assisted coding question generation
// ---------------------------------------------------------------------------
// Mentor flow: pick a topic + level -> this asks Claude to draft a handful of
// LeetCode-style problems (title, prompt, starter code, sample + hidden test
// cases) *and* a reference solution for each -> before any candidate is ever
// shown to the mentor, we actually RUN that reference solution through the
// exact same sandbox (utils/codeSandbox.js) that grades real learner
// submissions, against its own test cases. If the reference solution doesn't
// pass its own test cases, the AI hallucinated something wrong (a bad
// example, an inconsistent edge case) and that candidate is thrown out
// instead of ever reaching a mentor. This is the "AI solves and suggests
// the question" part - it's not just writing prose, it's proving the
// problem is actually solvable and internally consistent before it's
// trusted.
//
// Requires GEMINI_API_KEY in the environment (a free key from
// https://aistudio.google.com/apikey - no credit card required for the
// Flash tier used here). Uses plain `fetch` (built into Node 18+) rather
// than adding an SDK dependency - one HTTP call, no extra package to
// install.
// ---------------------------------------------------------------------------

const GEMINI_MODEL = "gemini-3.6-flash"
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`

function buildPrompt(topic, level, count) {
  return `You are setting coding assessment questions for a mentor to assign to a learner on a coding practice platform, similar in spirit to LeetCode.

Generate exactly ${count} DISTINCT coding problems about "${topic}" at "${level}" difficulty.

Every problem's solution must be a single JavaScript function named exactly \`solve\` that takes ONE argument called \`input\` and returns a value. If a problem needs multiple pieces of data, bundle them into one object or array as the single input - e.g. { edges, start, end } or [arr, target] - never multiple function parameters.

Respond with ONLY a raw JSON array (no markdown code fences, no prose before or after) matching exactly this shape:

[
  {
    "title": "short title, under 8 words",
    "prompt": "the full problem statement as plain text - explain the task clearly, then include an 'Example:' section showing solve(input) -> output in words",
    "starterCode": "function solve(input) {\\n  // your code here\\n}\\n",
    "referenceSolution": "function solve(input) {\\n  ...a real, correct, working implementation...\\n}\\n",
    "samples": [
      { "input": "<valid JSON-encoded input value>", "output": "<valid JSON-encoded expected output value>" },
      { "input": "...", "output": "..." }
    ],
    "hidden": [
      { "input": "...", "output": "..." },
      { "input": "...", "output": "..." },
      { "input": "...", "output": "..." }
    ]
  }
]

Requirements:
- "samples" needs at least 2 entries, "hidden" needs at least 3, and hidden cases should cover edge cases (empty input, negative numbers, duplicates, etc. as relevant to the problem).
- Every "input" and "output" value must be a syntactically valid JSON string (e.g. "[1,2,3]", "\\"hello\\"", "42", "null", "{\\"a\\":1}") - not a bare JS expression.
- "referenceSolution" must be a genuinely correct, working solution - it will be executed and checked against every sample and hidden case before this problem is ever used.
- Keep problems appropriately scoped for "${level}" level (beginner = basic loops/conditionals, intermediate = data structures/recursion, advanced = algorithmic/optimization).
- Do not repeat the same underlying problem across the ${count} items.`
}

async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    const err = new Error(
      "GEMINI_API_KEY isn't set - AI question generation needs it. Add it to your backend .env file (get a free key at https://aistudio.google.com/apikey)."
    )
    err.status = 503
    throw err
  }

  // Google's current key format ("AQ." auth keys, replacing the older
  // "AIza..." standard keys) is passed as a request header rather than a
  // "?key=" query parameter - the header form works for both key formats.
  const response = await fetch(GEMINI_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      // Gemini 3.x models spend part of maxOutputTokens on internal
      // "thinking" before producing visible text - keep thinking low and
      // the budget generous so the actual JSON answer doesn't get cut off.
      // Leave temperature/top_p/top_k at their defaults - Google's own
      // guidance is that Gemini 3.x's reasoning is tuned for them.
      generationConfig: {
        maxOutputTokens: 8000,
        thinkingConfig: { thinkingLevel: "low" },
      },
    }),
  })

  if (!response.ok) {
    const text = await response.text().catch(() => "")
    const err = new Error(`AI request failed (${response.status}): ${text.slice(0, 300)}`)
    err.status = 502
    throw err
  }

  const data = await response.json()
  const candidate = (data.candidates || [])[0]

  // Gemini can stop early for safety/length reasons - surface that clearly
  // instead of silently returning an empty/partial response to parse.
  if (candidate?.finishReason && !["STOP", "MAX_TOKENS"].includes(candidate.finishReason)) {
    const err = new Error(`AI request was blocked or cut short (${candidate.finishReason}) - try a different topic`)
    err.status = 502
    throw err
  }

  const text = (candidate?.content?.parts || [])
    .map((part) => part.text || "")
    .join("\n")

  return text
}

function parseCandidates(rawText) {
  // Defensive parsing - strip markdown fences if the model added them anyway,
  // and find the outermost JSON array if there's any stray prose around it.
  let cleaned = rawText.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "")
  const firstBracket = cleaned.indexOf("[")
  const lastBracket = cleaned.lastIndexOf("]")
  if (firstBracket !== -1 && lastBracket !== -1) {
    cleaned = cleaned.slice(firstBracket, lastBracket + 1)
  }

  let parsed
  try {
    parsed = JSON.parse(cleaned)
  } catch {
    const err = new Error("The AI's response wasn't valid JSON - try again")
    err.status = 502
    throw err
  }
  if (!Array.isArray(parsed)) {
    const err = new Error("The AI didn't return a list of problems - try again")
    err.status = 502
    throw err
  }
  return parsed
}

// Actually runs each candidate's reference solution through the sandbox
// against its own test cases. Only candidates that fully pass survive.
async function selfValidate(candidates) {
  const validated = []
  for (const candidate of candidates) {
    if (
      !candidate?.title ||
      !candidate?.prompt ||
      !candidate?.referenceSolution ||
      !Array.isArray(candidate?.samples) ||
      !Array.isArray(candidate?.hidden)
    ) {
      continue // malformed candidate, skip rather than fail the whole batch
    }

    const allCases = [
      ...candidate.samples.map((s) => ({ input: s.input, expectedOutput: s.output, isSample: true })),
      ...candidate.hidden.map((h) => ({ input: h.input, expectedOutput: h.output, isSample: false })),
    ]

    let outcome
    try {
      outcome = await runTests(candidate.referenceSolution, allCases, { timeoutMs: 5000, mode: "function" })
    } catch {
      continue
    }

    if (outcome.fatalError) continue // reference solution itself didn't run cleanly
    const allPassed = outcome.results?.every((r) => r.passed)
    if (!allPassed) continue // AI's own solution didn't match its own expected outputs - discard

    validated.push({
      title: candidate.title,
      prompt: candidate.prompt,
      starterCode: candidate.starterCode || "function solve(input) {\n  // your code here\n}\n",
      referenceSolution: candidate.referenceSolution,
      testCases: [
        ...candidate.samples.map((s) => ({ input: s.input, expectedOutput: s.output, isSample: true })),
        ...candidate.hidden.map((h) => ({ input: h.input, expectedOutput: h.output, isSample: false })),
      ],
    })
  }
  return validated
}

// generateQuestions(topic, level, count) -> validated candidate problems.
// May return fewer than `count` if some candidates failed self-validation -
// that's intentional (a bad question is worse than a missing one).
export async function generateQuestions(topic, level, count = 3) {
  const prompt = buildPrompt(topic, level, count)
  const rawText = await callGemini(prompt)
  const candidates = parseCandidates(rawText)
  const validated = await selfValidate(candidates)

  if (validated.length === 0) {
    const err = new Error("The AI's suggestions didn't pass their own test cases - try again or use a different topic")
    err.status = 502
    throw err
  }

  return validated
}
