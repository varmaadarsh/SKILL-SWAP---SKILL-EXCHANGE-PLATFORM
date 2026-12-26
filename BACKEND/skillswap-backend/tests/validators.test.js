import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { isSafeHttpUrl, escapeRegex } from "../utils/validators.js"
import { runTests } from "../utils/codeSandbox.js"

describe("isSafeHttpUrl", () => {
  it("allows http and https URLs", () => {
    assert.equal(isSafeHttpUrl("https://example.com/proof"), true)
    assert.equal(isSafeHttpUrl("http://localhost:3000/file.pdf"), true)
  })

  it("rejects javascript:, data:, and malformed URLs", () => {
    assert.equal(isSafeHttpUrl("javascript:alert(1)"), false)
    assert.equal(isSafeHttpUrl("data:text/html,<script>alert(1)</script>"), false)
    assert.equal(isSafeHttpUrl("not a url"), false)
    assert.equal(isSafeHttpUrl(""), false)
  })

  it("allows relative /uploads/ paths only when enabled and safe", () => {
    assert.equal(isSafeHttpUrl("/uploads/practice/video.webm"), false)
    assert.equal(isSafeHttpUrl("/uploads/practice/video.webm", { allowRelativeUploads: true }), true)
    assert.equal(isSafeHttpUrl("/uploads/../secret", { allowRelativeUploads: true }), false)
  })
})

describe("escapeRegex", () => {
  it("escapes metacharacters so strings like C++ match literally", () => {
    const re = new RegExp(`^${escapeRegex("C++")}$`, "i")
    assert.equal(re.test("c++"), true)
    assert.equal(re.test("CCC"), false)
    assert.doesNotThrow(() => new RegExp(`^${escapeRegex("C# (Basics)")}$`, "i"))
  })
})

describe("runTests function mode", () => {
  it("runs JS solve(input) cleanly in function mode", async () => {
    const outcome = await runTests(
      "function solve([a, b]) { return a + b; }",
      [
        { input: "[2, 3]", expectedOutput: "5" },
        { input: "[-1, 4]", expectedOutput: "3" },
      ],
      { language: "javascript", mode: "function", timeoutMs: 3000 }
    )
    assert.equal(outcome.fatalError, undefined)
    assert.equal(outcome.results.every((r) => r.passed), true)
  })

  it("rejects unsupported languages cleanly in function mode", async () => {
    const outcome = await runTests(
      "int main() { return 0; }",
      [{ input: "1", expectedOutput: "1" }],
      { language: "cpp", mode: "function", timeoutMs: 3000 }
    )
    assert.match(outcome.fatalError, /Function-mode grading isn't supported/)
  })
})
