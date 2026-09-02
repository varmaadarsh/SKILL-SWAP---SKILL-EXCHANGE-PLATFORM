import { test, describe } from "node:test"
import assert from "node:assert/strict"
import { runTests } from "../utils/codeSandbox.js"

// These exercise the real sandbox. In this test environment there's no
// Docker daemon available, so every one of these runs through the `vm`
// fallback path - which is exactly the path most local dev/CI environments
// will hit too, so it's a meaningful, non-mocked test of the real logic.

describe("runTests - correct solutions", () => {
  test("a correct solution passes all test cases", async () => {
    const code = "function solve(nums) { return nums.reduce((a,b)=>a+b,0); }"
    const testCases = [
      { input: "[1,2,3]", expectedOutput: "6", isSample: true },
      { input: "[]", expectedOutput: "0", isSample: true },
      { input: "[-2,2]", expectedOutput: "0", isSample: false },
    ]
    const result = await runTests(code, testCases, { timeoutMs: 3000 })
    assert.equal(result.fatalError, undefined)
    assert.equal(result.results.length, 3)
    assert.ok(result.results.every((r) => r.passed === true))
  })

  test("a partially-correct solution reports individual pass/fail per case", async () => {
    // Off-by-one bug: always returns one more than the correct sum
    const code = "function solve(nums) { return nums.reduce((a,b)=>a+b,0) + 1; }"
    const testCases = [
      { input: "[1,2,3]", expectedOutput: "6", isSample: true },
      { input: "[0]", expectedOutput: "1", isSample: true }, // this one happens to pass despite the bug
    ]
    const result = await runTests(code, testCases, { timeoutMs: 3000 })
    assert.equal(result.results[0].passed, false)
    assert.equal(result.results[1].passed, true)
  })
})

describe("runTests - safety", () => {
  test("an infinite loop times out instead of hanging", async () => {
    const code = "function solve(x) { while(true) {} }"
    const result = await runTests(code, [{ input: "1", expectedOutput: "1", isSample: true }], { timeoutMs: 800 })
    // Either a fatalError or a per-case timeout error is acceptable - the
    // important thing is it resolves at all, quickly, rather than hanging.
    const resolvedCleanly = Boolean(result.fatalError) || result.results?.some((r) => r.passed === false)
    assert.ok(resolvedCleanly)
  })

  test("a syntax error is reported as a fatal error, not thrown", async () => {
    const code = "function solve(x) { return x +"
    const result = await runTests(code, [{ input: "1", expectedOutput: "1", isSample: true }], { timeoutMs: 1000 })
    assert.ok(result.fatalError)
    assert.match(result.fatalError, /syntax error/i)
  })

  test("code that doesn't define solve() is reported clearly", async () => {
    const code = "const x = 5;"
    const result = await runTests(code, [{ input: "1", expectedOutput: "1", isSample: true }], { timeoutMs: 1000 })
    assert.ok(result.fatalError)
    assert.match(result.fatalError, /solve/i)
  })

  test("a runtime exception inside solve() is caught per test case", async () => {
    const code = "function solve(x) { return x.doesNotExist(); }"
    const result = await runTests(code, [{ input: "1", expectedOutput: "1", isSample: true }], { timeoutMs: 1000 })
    assert.equal(result.results[0].passed, false)
    assert.ok(result.results[0].error)
  })
})

describe("runTests - input validation", () => {
  test("rejects empty code", async () => {
    const result = await runTests("", [{ input: "1", expectedOutput: "1", isSample: true }])
    assert.ok(result.fatalError)
  })

  test("rejects an empty test case list", async () => {
    const result = await runTests("function solve(x){return x}", [])
    assert.ok(result.fatalError)
  })

  test("rejects absurdly long submissions", async () => {
    const hugeCode = "function solve(x){ return x; } //" + "a".repeat(25000)
    const result = await runTests(hugeCode, [{ input: "1", expectedOutput: "1", isSample: true }])
    assert.ok(result.fatalError)
    assert.match(result.fatalError, /too long/i)
  })
})
