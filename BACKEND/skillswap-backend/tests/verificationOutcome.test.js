import { test, describe } from "node:test"
import assert from "node:assert/strict"
import { decideCodingTestOutcome, decidePeerReviewConsensus, levelBelow } from "../utils/verificationOutcome.js"

describe("levelBelow", () => {
  test("returns the level one below the given one", () => {
    assert.equal(levelBelow("advanced"), "intermediate")
    assert.equal(levelBelow("intermediate"), "beginner")
  })

  test("returns null when already at the bottom", () => {
    assert.equal(levelBelow("beginner"), null)
  })
})

describe("decideCodingTestOutcome", () => {
  test("verifies at the claimed level when score is at/above the pass threshold", () => {
    const result = decideCodingTestOutcome(85, "advanced", false)
    assert.deepEqual(result, {
      outcomeLabel: "verified_at_claimed",
      verifiedLevel: "advanced",
      verificationStatus: "verified",
    })
  })

  test("exactly at the pass threshold still verifies at claimed level", () => {
    const result = decideCodingTestOutcome(70, "intermediate", false)
    assert.equal(result.verificationStatus, "verified")
    assert.equal(result.outcomeLabel, "verified_at_claimed")
  })

  test("downgrades to one level lower in the middle band", () => {
    const result = decideCodingTestOutcome(60, "advanced", false)
    assert.deepEqual(result, {
      outcomeLabel: "verified_lower",
      verifiedLevel: "intermediate",
      verificationStatus: "verified",
    })
  })

  test("middle-band score at beginner has nowhere to downgrade to, so still verifies at claimed", () => {
    const result = decideCodingTestOutcome(55, "beginner", false)
    assert.deepEqual(result, {
      outcomeLabel: "verified_at_claimed",
      verifiedLevel: "beginner",
      verificationStatus: "verified",
    })
  })

  test("rejects below the downgrade threshold", () => {
    const result = decideCodingTestOutcome(30, "intermediate", false)
    assert.deepEqual(result, {
      outcomeLabel: "rejected",
      verifiedLevel: null,
      verificationStatus: "rejected",
    })
  })

  test("an expired test rejects even with a passing score", () => {
    const result = decideCodingTestOutcome(95, "advanced", true)
    assert.equal(result.verificationStatus, "rejected")
    assert.equal(result.outcomeLabel, "rejected")
  })

  test("boundary just under the downgrade threshold rejects", () => {
    const result = decideCodingTestOutcome(49, "advanced", false)
    assert.equal(result.verificationStatus, "rejected")
  })
})

describe("decidePeerReviewConsensus", () => {
  test("stays pending with fewer reviews than required", () => {
    const reviews = [{ decision: "approve", level: "intermediate" }]
    const result = decidePeerReviewConsensus(reviews, 2)
    assert.equal(result.verificationStatus, "pending")
  })

  test("verifies once enough approvals come in, at the lowest agreed level", () => {
    const reviews = [
      { decision: "approve", level: "advanced" },
      { decision: "approve", level: "intermediate" },
    ]
    const result = decidePeerReviewConsensus(reviews, 2)
    assert.equal(result.verificationStatus, "verified")
    assert.equal(result.verifiedLevel, "intermediate")
  })

  test("verifies at the exact level when both reviewers agree", () => {
    const reviews = [
      { decision: "approve", level: "beginner" },
      { decision: "approve", level: "beginner" },
    ]
    const result = decidePeerReviewConsensus(reviews, 2)
    assert.equal(result.verifiedLevel, "beginner")
  })

  test("rejects once enough rejections come in", () => {
    const reviews = [
      { decision: "reject" },
      { decision: "reject" },
    ]
    const result = decidePeerReviewConsensus(reviews, 2)
    assert.deepEqual(result, { verificationStatus: "rejected", verifiedLevel: null })
  })

  test("mixed reviews below threshold on both sides stay pending", () => {
    const reviews = [{ decision: "approve", level: "advanced" }, { decision: "reject" }]
    const result = decidePeerReviewConsensus(reviews, 2)
    assert.equal(result.verificationStatus, "pending")
  })
})
