// ---------------------------------------------------------------------------
// AI-generated knowledge-check MCQs (non-technical verification path)
// ---------------------------------------------------------------------------
// Generates 5 multiple-choice questions specific to the exact skill being
// verified - "Public Speaking" and "Guitar" get entirely different
// questions, generated fresh from the skill's own title/category/level,
// instead of both falling back to the same small static bank. Mirrors the
// same Gemini-calling shape as utils/aiQuestionGenerator.js.
//
// Requires GEMINI_API_KEY in the environment (a free key from
// https://aistudio.google.com/apikey).
// ---------------------------------------------------------------------------

const GEMINI_MODEL = "gemini-3.6-flash"
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`

function buildPrompt(title, category, level, count) {
  return `You are writing a short knowledge-check quiz to help verify that someone genuinely knows "${title}" (category: "${category}") at a "${level}" level, on a peer-to-peer skill-teaching platform.

Generate exactly ${count} DISTINCT multiple-choice questions that specifically test real knowledge of "${title}" - not generic teaching trivia, not questions that could apply to any random skill. A quiz for "Guitar" should be unmistakably about guitar (chords, technique, tuning, etc.), and a quiz for "Public Speaking" should be unmistakably about public speaking (delivery, structure, audience, nerves, etc.).

Respond with ONLY a raw JSON array (no markdown code fences, no prose before or after) matching exactly this shape:

[
  {
    "question": "the question text",
    "options": ["option A", "option B", "option C", "option D"],
    "correctIndex": 0
  }
]

Requirements:
- Exactly ${count} items, exactly 4 options each.
- "correctIndex" is the 0-based index of the single correct option.
- Keep questions scoped to "${level}" level (beginner = basic fundamentals, intermediate = applied practice, advanced = nuanced/edge cases).
- Do not repeat the same underlying question across the ${count} items.
- Keep each question and option concise (plain text, no markdown).`
}

async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    const err = new Error(
      "GEMINI_API_KEY isn't set - AI quiz generation needs it. Add it to your backend .env file (get a free key at https://aistudio.google.com/apikey)."
    )
    err.status = 503
    throw err
  }

  const response = await fetch(GEMINI_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 4000,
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

  if (candidate?.finishReason && !["STOP", "MAX_TOKENS"].includes(candidate.finishReason)) {
    const err = new Error(`AI request was blocked or cut short (${candidate.finishReason}) - try again`)
    err.status = 502
    throw err
  }

  return (candidate?.content?.parts || []).map((part) => part.text || "").join("\n")
}

function parseQuestions(rawText, count) {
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
    const err = new Error("The AI didn't return a list of questions - try again")
    err.status = 502
    throw err
  }

  const valid = parsed.filter(
    (q) =>
      q &&
      typeof q.question === "string" &&
      q.question.trim() &&
      Array.isArray(q.options) &&
      q.options.length === 4 &&
      q.options.every((o) => typeof o === "string" && o.trim()) &&
      Number.isInteger(q.correctIndex) &&
      q.correctIndex >= 0 &&
      q.correctIndex <= 3
  )

  if (valid.length < count) {
    const err = new Error("The AI's quiz didn't come back cleanly - try again")
    err.status = 502
    throw err
  }

  return valid.slice(0, count).map((q) => ({
    question: q.question.trim(),
    options: q.options.map((o) => o.trim()),
    correctIndex: q.correctIndex,
  }))
}

// generateMCQs(title, category, level, count) -> [{ question, options, correctIndex }]
export async function generateMCQs(title, category, level, count = 5) {
  const prompt = buildPrompt(title, category, level, count)
  const rawText = await callGemini(prompt)
  return parseQuestions(rawText, count)
}
