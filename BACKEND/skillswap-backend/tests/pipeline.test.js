import test from "node:test"
import assert from "node:assert/strict"
import {
  resolveSkillTrack,
  getTrackPublicAssessment,
  CODING_LANGUAGES,
  DEFAULT_STARTERS_BY_LANG,
} from "../utils/skillAssessmentBank.js"
import { fetchOrGenerateCodingProblem } from "../utils/assignmentProblemBank.js"
import { requireRole } from "../middleware/authMiddleware.js"

test("resolveSkillTrack matches Java, React, Python, and UI/UX tracks", () => {
  const java = resolveSkillTrack("Java Spring Boot", "Programming")
  assert.ok(java, "Java track should resolve")
  assert.ok(java.mcqs.length > 0)

  const react = resolveSkillTrack("React.js Hooks", "Web Development")
  assert.ok(react, "React track should resolve")

  const python = resolveSkillTrack("Python Basics", "Programming")
  assert.ok(python, "Python track should resolve")

  const uiux = resolveSkillTrack("UI/UX Design", "Design")
  assert.ok(uiux, "UI/UX track should resolve")
})

test("getTrackPublicAssessment strips correctIndex and hidden test cases and includes LeetCode metadata", () => {
  const java = resolveSkillTrack("Java", "Programming")
  const pub = getTrackPublicAssessment(java)
  for (const q of pub.mcqs) {
    assert.equal("correctIndex" in q, false, "correctIndex must not be exposed to clients")
  }
  assert.ok(pub.coding, "Java track should include coding problem")
  assert.equal("hidden" in pub.coding, false, "hidden test cases must not be exposed")
  assert.ok(pub.coding.hiddenCount > 0, "hiddenCount should be exposed")
  assert.ok(Array.isArray(pub.coding.constraints) && pub.coding.constraints.length > 0)
  assert.ok(Array.isArray(pub.coding.examples) && pub.coding.examples.length > 0)
  for (const lang of CODING_LANGUAGES) {
    assert.ok(DEFAULT_STARTERS_BY_LANG[lang]?.length > 0, `Starter code missing for ${lang}`)
  }
})

test("requireRole blocks unauthorized roles and allows matching roles", () => {
  const mw = requireRole("admin")

  // Blocked non-admin
  let err = null
  const res403 = { statusCode: 200, status(c) { this.statusCode = c; return this } }
  mw({ user: { role: "learner" } }, res403, (e) => { err = e })
  assert.equal(res403.statusCode, 403)
  assert.ok(err instanceof Error)

  // Allowed admin
  let calledNextWith = "sentinel"
  const res200 = { statusCode: 200, status(c) { this.statusCode = c; return this } }
  mw({ user: { role: "admin" } }, res200, (e) => { calledNextWith = e })
  assert.equal(res200.statusCode, 200)
  assert.equal(calledNextWith, undefined)
})

test("fetchOrGenerateCodingProblem returns verified Sum of Even Numbers problem for all 5 languages", async () => {
  const prob = await fetchOrGenerateCodingProblem({ query: "sum of two even numbers", difficulty: "easy" })
  assert.equal(prob.source, "curated")
  assert.ok(prob.title.toLowerCase().includes("even"))
  assert.ok(Array.isArray(prob.testCases) && prob.testCases.length >= 5)
  assert.ok(prob.testCases.some((t) => t.isSample))
  assert.ok(prob.testCases.some((t) => !t.isSample))
  for (const lang of CODING_LANGUAGES) {
    assert.ok(prob.starterCodes?.[lang]?.length > 0, `starterCode missing for ${lang}`)
    assert.ok(prob.referenceCodes?.[lang]?.length > 0, `referenceCode missing for ${lang}`)
  }
})
