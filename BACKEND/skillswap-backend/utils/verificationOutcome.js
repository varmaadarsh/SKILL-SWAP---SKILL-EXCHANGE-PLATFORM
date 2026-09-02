// ---------------------------------------------------------------------------
// Pure decision logic for the skill verification flow, extracted out of
// verificationController.js so it can be unit tested directly (no Express
// req/res, no MongoDB) - see tests/verificationOutcome.test.js.
// ---------------------------------------------------------------------------

export const LEVELS = ["beginner", "intermediate", "advanced"]
export const PASS_THRESHOLD = 70 // % to verify at the claimed level
export const DOWNGRADE_THRESHOLD = 50 // % to verify at one level lower instead of failing outright

export const levelBelow = (level) => {
  const idx = LEVELS.indexOf(level)
  return idx > 0 ? LEVELS[idx - 1] : null
}

// decideCodingTestOutcome(scorePercent, claimedLevel, expired) -> {
//   outcomeLabel: "verified_at_claimed" | "verified_lower" | "rejected",
//   verifiedLevel: string | null,
//   verificationStatus: "verified" | "rejected",
// }
export function decideCodingTestOutcome(scorePercent, claimedLevel, expired) {
  if (!expired && scorePercent >= PASS_THRESHOLD) {
    return { outcomeLabel: "verified_at_claimed", verifiedLevel: claimedLevel, verificationStatus: "verified" }
  }
  if (!expired && scorePercent >= DOWNGRADE_THRESHOLD && levelBelow(claimedLevel)) {
    return { outcomeLabel: "verified_lower", verifiedLevel: levelBelow(claimedLevel), verificationStatus: "verified" }
  }
  if (!expired && scorePercent >= DOWNGRADE_THRESHOLD && !levelBelow(claimedLevel)) {
    // Already at beginner - there's nowhere lower to downgrade to, so a
    // middling score at beginner still verifies at beginner.
    return { outcomeLabel: "verified_at_claimed", verifiedLevel: claimedLevel, verificationStatus: "verified" }
  }
  return { outcomeLabel: "rejected", verifiedLevel: null, verificationStatus: "rejected" }
}

// decidePeerReviewConsensus(peerReviews, reviewsNeeded) -> {
//   verificationStatus: "verified" | "rejected" | "pending",
//   verifiedLevel: string | null,
// }
// Consensus rule: `reviewsNeeded` approvals -> verified at the LOWEST level
// any approver agreed on (conservative - a claim needs everyone comfortable
// with at least that level); `reviewsNeeded` rejections -> rejected.
export function decidePeerReviewConsensus(peerReviews, reviewsNeeded) {
  const approvals = peerReviews.filter((r) => r.decision === "approve")
  const rejections = peerReviews.filter((r) => r.decision === "reject")

  if (approvals.length >= reviewsNeeded) {
    const levelsChosen = approvals.map((r) => r.level)
    const consensusLevel = LEVELS.filter((l) => levelsChosen.includes(l))[0] // lowest agreed level
    return { verificationStatus: "verified", verifiedLevel: consensusLevel || null }
  }
  if (rejections.length >= reviewsNeeded) {
    return { verificationStatus: "rejected", verifiedLevel: null }
  }
  return { verificationStatus: "pending", verifiedLevel: null }
}
