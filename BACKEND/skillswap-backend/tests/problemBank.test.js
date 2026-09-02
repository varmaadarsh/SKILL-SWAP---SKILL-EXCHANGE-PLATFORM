import { test, describe } from "node:test"
import assert from "node:assert/strict"
import {
  getPublicTest,
  getProblemTestCases,
  getSampleTestCases,
  getProblemIds,
  getQuizForCategory,
  LEVEL_TIME_LIMIT_MINUTES,
} from "../utils/problemBank.js"

describe("getPublicTest", () => {
  for (const level of ["beginner", "intermediate", "advanced"]) {
    test(`${level} test never leaks hidden test cases to the client`, () => {
      const publicTest = getPublicTest(level)
      for (const problem of publicTest.problems) {
        assert.equal(problem.hidden, undefined, "hidden cases must not appear in the public test payload")
        assert.ok(Array.isArray(problem.samples))
        assert.ok(problem.starterCode)
      }
    })

    test(`${level} has a positive time limit`, () => {
      const publicTest = getPublicTest(level)
      assert.equal(publicTest.timeLimitMinutes, LEVEL_TIME_LIMIT_MINUTES[level])
      assert.ok(publicTest.timeLimitMinutes > 0)
    })
  }

  test("harder levels get more time", () => {
    assert.ok(LEVEL_TIME_LIMIT_MINUTES.advanced >= LEVEL_TIME_LIMIT_MINUTES.intermediate)
    assert.ok(LEVEL_TIME_LIMIT_MINUTES.intermediate >= LEVEL_TIME_LIMIT_MINUTES.beginner)
  })
})

describe("getProblemTestCases / getSampleTestCases", () => {
  test("full test case set includes both sample and hidden cases", () => {
    const [problemId] = getProblemIds("beginner")
    const full = getProblemTestCases("beginner", problemId)
    const samplesOnly = getSampleTestCases("beginner", problemId)
    assert.ok(full.length > samplesOnly.length, "full set should include more than just the samples")
    assert.ok(full.every((tc) => "input" in tc && "expectedOutput" in tc))
  })

  test("every sample case is marked isSample: true", () => {
    const [problemId] = getProblemIds("intermediate")
    const samples = getSampleTestCases("intermediate", problemId)
    assert.ok(samples.length > 0)
    assert.ok(samples.every((s) => s.isSample === true))
  })

  test("unknown problem id returns null, not a throw", () => {
    assert.equal(getProblemTestCases("beginner", "does-not-exist"), null)
  })

  test("test case inputs/outputs are valid JSON (the sandbox harness JSON.parses them)", () => {
    for (const level of ["beginner", "intermediate", "advanced"]) {
      for (const problemId of getProblemIds(level)) {
        const cases = getProblemTestCases(level, problemId)
        for (const tc of cases) {
          assert.doesNotThrow(() => JSON.parse(tc.input), `bad input JSON in ${level}/${problemId}`)
          assert.doesNotThrow(() => JSON.parse(tc.expectedOutput), `bad expectedOutput JSON in ${level}/${problemId}`)
        }
      }
    }
  })
})

describe("getQuizForCategory", () => {
  test("returns the matching quiz for a known category", () => {
    const quiz = getQuizForCategory("Music")
    assert.ok(quiz.length > 0)
    assert.ok(quiz.every((q) => Array.isArray(q.options) && typeof q.correctIndex === "number"))
  })

  test("falls back to the general quiz for an unknown category", () => {
    const quiz = getQuizForCategory("underwater basket weaving")
    assert.ok(quiz.length > 0)
  })

  test("category matching is case-insensitive", () => {
    const lower = getQuizForCategory("cooking")
    const upper = getQuizForCategory("COOKING")
    assert.deepEqual(lower, upper)
  })

  test("every quiz question's correctIndex points at a real option", () => {
    for (const category of ["music", "language", "cooking", "fitness", "design", "public speaking", "general"]) {
      const quiz = getQuizForCategory(category)
      for (const q of quiz) {
        assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length, `bad correctIndex in ${category}`)
      }
    }
  })
})
