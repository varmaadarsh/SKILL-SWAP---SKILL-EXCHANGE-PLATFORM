import Skill from "../models/Skill.js"
import { runTests } from "../utils/codeSandbox.js"
import notify from "../utils/notify.js"
import { decideCodingTestOutcome, LEVELS } from "../utils/verificationOutcome.js"
import { generateMCQs } from "../utils/mcqGenerator.js"
import { isSafeHttpUrl } from "../utils/validators.js"
import {
  getPublicTest,
  getProblemTestCases,
  getSampleTestCases,
  getProblemIds,
  LEVEL_TIME_LIMIT_MINUTES,
} from "../utils/problemBank.js"

const CODE_TEST_COOLDOWN_HOURS = 24
// Peer review is disabled as of now (see getReviewQueue / submitPeerReview
// below) - the AI knowledge check is the verification gate on the
// non-technical path instead. Kept for whenever peer review comes back.
const PEER_REVIEW_COOLDOWN_HOURS = 48
// AI knowledge-check gate: 5 questions, need this % correct to verify.
const MCQ_QUESTION_COUNT = 5
const MCQ_PASS_PERCENT = 60
const MCQ_COOLDOWN_HOURS = 24

const loadOwnedSkill = async (req, res, { requireTeach = true } = {}) => {
  const skill = await Skill.findById(req.params.id)
  if (!skill) {
    res.status(404)
    throw new Error("Skill not found")
  }
  if (skill.user.toString() !== req.user._id.toString()) {
    res.status(403)
    throw new Error("You can only verify your own skills")
  }
  if (requireTeach && skill.type !== "teach") {
    res.status(400)
    throw new Error("Only skills you teach can go through verification")
  }
  return skill
}

const raise = (res, status, message) => {
  res.status(status)
  throw new Error(message)
}

// ---------------------------------------------------------------------------
// @route   PATCH /api/skills/:id/skill-type
// @desc    Step 1 of the verification flow - choose Technical vs Non-Technical.
//          Resets any prior verification progress on this skill (a type change
//          means a fresh verification path).
// @access  Private (owner only)
// ---------------------------------------------------------------------------
export const setSkillType = async (req, res, next) => {
  try {
    const { skillType } = req.body
    if (!["technical", "non-technical"].includes(skillType)) {
      raise(res, 400, "skillType must be 'technical' or 'non-technical'")
    }

    const skill = await loadOwnedSkill(req, res)
    const now = new Date()
    if (skill.cooldownUntil && skill.cooldownUntil > now) {
      raise(res, 429, "You're on a cooldown after your last attempt. You can't reset your verification path yet.")
    }
    if (skill.skillType === skillType) {
      return res.status(200).json({ success: true, skill })
    }

    skill.skillType = skillType
    skill.verificationStatus = "unverified"
    skill.verifiedLevel = null
    skill.cooldownUntil = null
    skill.codeTest = { lastScore: null, lastLevel: null, lastPassed: null, startedAt: null, attempts: [] }
    skill.proof = { type: null, url: "", submittedAt: null }
    skill.quiz = { score: null, passed: null, submittedAt: null, questions: [] }
    skill.peerReviews = []
    await skill.save()

    res.status(200).json({ success: true, skill })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/skills/:id/verification-meta
// @desc    Everything the frontend needs to render the right screen: which
//          flow, current status, cooldown, attempt history, proof/quiz state,
//          and peer review progress.
// @access  Private (owner only)
// ---------------------------------------------------------------------------
export const getVerificationMeta = async (req, res, next) => {
  try {
    const skill = await loadOwnedSkill(req, res)
    const now = new Date()
    const cooldownRemainingMs =
      skill.cooldownUntil && skill.cooldownUntil > now ? skill.cooldownUntil - now : 0

    res.status(200).json({
      success: true,
      skill: {
        id: skill._id,
        title: skill.title,
        category: skill.category,
        level: skill.level,
        skillType: skill.skillType,
      },
      verificationStatus: skill.verificationStatus,
      verifiedLevel: skill.verifiedLevel,
      cooldownRemainingMs,
      codeTest: skill.skillType === "technical" ? skill.codeTest : undefined,
      proof: skill.skillType === "non-technical" ? skill.proof : undefined,
      // Only score/passed/submittedAt - never the stored `questions` answer
      // key (see the schema comment on Skill.quiz.questions).
      quiz:
        skill.skillType === "non-technical"
          ? { score: skill.quiz.score, passed: skill.quiz.passed, submittedAt: skill.quiz.submittedAt }
          : undefined,
      // Peer review is disabled as of now - see getReviewQueue/submitPeerReview.
      peerReviews: undefined,
      reviewsNeeded: skill.reviewsNeeded,
    })
  } catch (error) {
    next(error)
  }
}

// ===========================================================================
// TECHNICAL PATH — sandboxed, timed, auto-graded coding test
// ===========================================================================

// ---------------------------------------------------------------------------
// @route   GET /api/skills/:id/coding-test
// @desc    Starts (or resumes) a timed coding test at the skill's claimed
//          level. Returns problems with starter code + visible samples only —
//          hidden test cases never leave the server.
// @access  Private (owner only)
// ---------------------------------------------------------------------------
export const startCodingTest = async (req, res, next) => {
  try {
    const skill = await loadOwnedSkill(req, res)

    if (skill.skillType !== "technical") {
      raise(res, 400, "This skill isn't set up for the coding test - it's on the non-technical path")
    }

    const now = new Date()
    if (skill.cooldownUntil && skill.cooldownUntil > now) {
      raise(res, 429, `You're on a cooldown after your last attempt. Try again in a bit.`)
    }

    // Starting (or restarting) the test stamps a fresh start time - this is
    // what the timer / grace period on submit is checked against.
    skill.codeTest.startedAt = now
    await skill.save()

    const test = getPublicTest(skill.level)
    res.status(200).json({
      success: true,
      level: skill.level,
      timeLimitMinutes: test.timeLimitMinutes,
      startedAt: skill.codeTest.startedAt,
      problems: test.problems,
    })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/skills/:id/coding-test/run-sample
// @desc    "Run" button - executes the learner's code against only the
//          visible sample cases for one problem. Not graded, not persisted.
// @access  Private (owner only)
// ---------------------------------------------------------------------------
export const runSampleForCodingTest = async (req, res, next) => {
  try {
    const skill = await loadOwnedSkill(req, res)
    const { problemId, code } = req.body

    if (skill.skillType !== "technical") {
      raise(res, 400, "This skill isn't on the technical path")
    }
    if (!getProblemIds(skill.level).includes(problemId)) {
      raise(res, 400, "Unknown problem for this level")
    }

    const samples = getSampleTestCases(skill.level, problemId)
    const outcome = await runTests(code, samples, { timeoutMs: 3000, mode: "function" })

    res.status(200).json({ success: true, ...outcome })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/skills/:id/coding-test/submit
// @desc    Final submission - runs every problem's full test set (samples +
//          hidden) in the sandbox, scores the attempt, and applies the
//          verification outcome rules:
//            score >= 70%           -> verified at the CLAIMED level
//            50% <= score < 70%     -> verified at one level LOWER (if possible)
//            score < 50%            -> rejected, cooldown before retry
// @access  Private (owner only)
// ---------------------------------------------------------------------------
export const submitCodingTest = async (req, res, next) => {
  try {
    const skill = await loadOwnedSkill(req, res)
    const { submissions } = req.body // [{ problemId, code }]

    if (skill.skillType !== "technical") {
      raise(res, 400, "This skill isn't on the technical path")
    }
    const now = new Date()
    if (skill.cooldownUntil && skill.cooldownUntil > now) {
      raise(res, 429, "You're on a cooldown after your last attempt. Try again in a bit.")
    }
    if (!skill.codeTest.startedAt) {
      raise(res, 400, "No test in progress - start the test first")
    }
    const timeLimitMs = (LEVEL_TIME_LIMIT_MINUTES[skill.level] || 30) * 60 * 1000
    const graceMs = 60 * 1000 // small grace period for network latency on submit
    const elapsed = now - skill.codeTest.startedAt
    const expired = elapsed > timeLimitMs + graceMs

    const expectedIds = getProblemIds(skill.level)
    if (!Array.isArray(submissions) || submissions.length === 0) {
      raise(res, 400, "No submissions provided")
    }

    let totalCases = 0
    let passedCases = 0
    const problemBreakdown = []

    for (const problemId of expectedIds) {
      const entry = submissions.find((s) => s.problemId === problemId)
      const testCases = getProblemTestCases(skill.level, problemId)
      if (!entry || !entry.code || !entry.code.trim()) {
        totalCases += testCases.length
        problemBreakdown.push({ problemId, skipped: true, passedCount: 0, totalCount: testCases.length })
        continue
      }
      const outcome = expired
        ? { fatalError: "Time expired before this problem was graded" }
        : await runTests(entry.code, testCases, { timeoutMs: 5000, mode: "function" })

      totalCases += testCases.length
      if (outcome.fatalError) {
        problemBreakdown.push({
          problemId,
          fatalError: outcome.fatalError,
          passedCount: 0,
          totalCount: testCases.length,
        })
        continue
      }
      const results = outcome.results || []
      const passedCount = results.filter((r) => r.passed).length
      passedCases += passedCount
      problemBreakdown.push({
        problemId,
        passedCount,
        totalCount: testCases.length,
        // Only expose actual/expected for SAMPLE cases so hidden answers never leak
        sampleResults: results
          .map((r, i) => ({ ...r, isSample: testCases[i].isSample }))
          .filter((r) => r.isSample),
      })
    }

    const scorePercent = totalCases > 0 ? Math.round((passedCases / totalCases) * 100) : 0
    const claimedLevel = skill.level

    const { outcomeLabel, verifiedLevel, verificationStatus } = decideCodingTestOutcome(
      scorePercent,
      claimedLevel,
      expired
    )

    skill.codeTest.lastScore = scorePercent
    skill.codeTest.lastLevel = claimedLevel
    skill.codeTest.lastPassed = verificationStatus === "verified"
    skill.codeTest.startedAt = null
    skill.codeTest.attempts.push({
      level: claimedLevel,
      score: scorePercent,
      passed: verificationStatus === "verified",
      verifiedLevel,
      submittedAt: now,
    })
    skill.verificationStatus = verificationStatus
    skill.verifiedLevel = verifiedLevel
    skill.cooldownUntil =
      verificationStatus === "rejected"
        ? new Date(now.getTime() + CODE_TEST_COOLDOWN_HOURS * 60 * 60 * 1000)
        : null
    await skill.save()

    res.status(200).json({
      success: true,
      expired,
      score: scorePercent,
      outcome: outcomeLabel,
      claimedLevel,
      verifiedLevel,
      verificationStatus,
      cooldownUntil: skill.cooldownUntil,
      problemBreakdown,
      message:
        outcomeLabel === "verified_at_claimed"
          ? `You scored ${scorePercent}% - verified at ${claimedLevel}!`
          : outcomeLabel === "verified_lower"
          ? `You scored ${scorePercent}% - not quite ${claimedLevel}, but verified at ${verifiedLevel} instead.`
          : expired
          ? "Time ran out before enough of your solutions could be graded."
          : `You scored ${scorePercent}% - that's below the verification bar. You can retry after the cooldown.`,
    })
  } catch (error) {
    next(error)
  }
}

// ===========================================================================
// NON-TECHNICAL PATH — proof-of-work + optional knowledge quiz + peer review
// ===========================================================================

// ---------------------------------------------------------------------------
// @route   POST /api/skills/:id/proof
// @desc    Submit proof-of-work (a link to video/audio/image/document showing
//          the claimed skill at the claimed level). Moves the skill into the
//          peer review queue.
// @access  Private (owner only)
// ---------------------------------------------------------------------------
export const submitProof = async (req, res, next) => {
  try {
    const { proofType, proofUrl } = req.body
    if (!["video", "audio", "image", "document"].includes(proofType)) {
      raise(res, 400, "proofType must be 'video', 'audio', 'image', or 'document'")
    }
    if (!proofUrl || !proofUrl.trim()) {
      raise(res, 400, "A proof URL is required")
    }
    if (!isSafeHttpUrl(proofUrl)) {
      raise(res, 400, "Proof URL must be a valid http:// or https:// link")
    }

    const skill = await loadOwnedSkill(req, res)
    if (skill.skillType !== "non-technical") {
      raise(res, 400, "This skill isn't on the non-technical path")
    }
    const now = new Date()
    if (skill.cooldownUntil && skill.cooldownUntil > now) {
      raise(res, 429, "You're on a cooldown after your last attempt. Try again in a bit.")
    }

    skill.proof = { type: proofType, url: proofUrl.trim(), submittedAt: now }
    skill.verificationStatus = "pending"
    // Peer review is disabled as of now, so a fresh proof submission no
    // longer needs to clear out a review round - just clear any stale quiz
    // state so the next knowledge check starts fresh.
    skill.quiz = { score: null, passed: null, submittedAt: null, questions: [] }
    // Keep legacy fields in sync for any old clients
    skill.proofUrl = proofUrl.trim()
    skill.proofType = proofType === "video" ? "video" : "document"
    await skill.save()

    res.status(200).json({
      success: true,
      verificationStatus: skill.verificationStatus,
      message:
        `Your proof has been submitted. Next, take the ${MCQ_QUESTION_COUNT}-question knowledge check - ` +
        `score at least ${MCQ_PASS_PERCENT}% to get verified at ${skill.level}.`,
    })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/skills/:id/quiz
// @desc    AI-generated knowledge check for the non-technical path. Asks
//          Gemini for 5 questions specific to THIS skill's title/category/
//          level (a "Guitar" skill and a "Public Speaking" skill get
//          entirely different questions) and stores the answer key
//          server-side so grading on submit can't be spoofed by the client.
// @access  Private (owner only)
// ---------------------------------------------------------------------------
export const getKnowledgeQuiz = async (req, res, next) => {
  try {
    const skill = await loadOwnedSkill(req, res)
    if (skill.skillType !== "non-technical") {
      raise(res, 400, "This skill isn't on the non-technical path")
    }
    if (!skill.proof?.url) {
      raise(res, 400, "Please submit proof of work before taking the knowledge check")
    }
    const now = new Date()
    if (skill.cooldownUntil && skill.cooldownUntil > now) {
      raise(res, 429, "You're on a cooldown after your last attempt. Try again in a bit.")
    }

    const questions = await generateMCQs(skill.title, skill.category, skill.level, MCQ_QUESTION_COUNT)

    // Persist the full set (with correctIndex) so submitKnowledgeQuiz grades
    // against exactly what was shown, without trusting anything the client
    // sends back except which option they picked.
    skill.quiz.questions = questions
    await skill.save()

    res.status(200).json({
      success: true,
      questions: questions.map(({ question, options }, index) => ({ index, question, options })),
    })
  } catch (error) {
    if (error.status) res.status(error.status)
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/skills/:id/quiz
// @desc    Submit answers to the AI knowledge check. This is now the
//          verification gate on the non-technical path (peer review is
//          disabled as of now - see the commented-out block below):
//            score >= 60%  -> verified at the claimed level
//            score < 60%   -> rejected, cooldown before retry
//          Same shape as the technical path's coding-test outcome.
// @access  Private (owner only)
// ---------------------------------------------------------------------------
export const submitKnowledgeQuiz = async (req, res, next) => {
  try {
    const { answers } = req.body // [{ index, selected }]
    if (!Array.isArray(answers) || answers.length === 0) {
      raise(res, 400, "Answers array is required")
    }
    const skill = await loadOwnedSkill(req, res)
    if (skill.skillType !== "non-technical") {
      raise(res, 400, "This skill isn't on the non-technical path")
    }
    if (!skill.proof?.url) {
      raise(res, 400, "Please submit proof of work before taking the knowledge check")
    }
    const now = new Date()
    if (skill.cooldownUntil && skill.cooldownUntil > now) {
      raise(res, 429, "You're on a cooldown after your last attempt. Try again in a bit.")
    }

    const questions = skill.quiz.questions || []
    if (questions.length === 0) {
      raise(res, 400, "No knowledge check in progress - load the quiz first")
    }

    let correct = 0
    for (const answer of answers) {
      const q = questions[answer.index]
      if (q && q.correctIndex === answer.selected) correct += 1
    }
    const scorePercent = Math.round((correct / questions.length) * 100)
    const passed = scorePercent >= MCQ_PASS_PERCENT

    skill.quiz.score = scorePercent
    skill.quiz.passed = passed
    skill.quiz.submittedAt = now
    // The answer key has done its job - clear it so a retry always grades
    // against a freshly generated set, never a stale/reused one.
    skill.quiz.questions = []
    skill.quizScore = scorePercent

    if (passed) {
      skill.verificationStatus = "verified"
      skill.verifiedLevel = skill.level
      skill.cooldownUntil = null
    } else {
      skill.verificationStatus = "rejected"
      skill.verifiedLevel = null
      skill.cooldownUntil = new Date(now.getTime() + MCQ_COOLDOWN_HOURS * 60 * 60 * 1000)
    }
    await skill.save()

    res.status(200).json({
      success: true,
      score: scorePercent,
      passed,
      verificationStatus: skill.verificationStatus,
      verifiedLevel: skill.verifiedLevel,
      message: passed
        ? `You scored ${scorePercent}% - verified at ${skill.level}!`
        : `You scored ${scorePercent}% - that's below the ${MCQ_PASS_PERCENT}% bar. You can retry after the cooldown.`,
    })
  } catch (error) {
    next(error)
  }
}

// ===========================================================================
// PEER REVIEW — commented out as of now. The AI knowledge check above is the
// verification gate on the non-technical path instead. To bring peer review
// back: uncomment this whole block, uncomment the matching routes and
// imports in routes/verificationRoutes.js, and uncomment the "Peer Review"
// tab in MentorDashboard.jsx and the PeerReviewStatus section in
// VerifySkill.jsx.
// ===========================================================================

/*
// ---------------------------------------------------------------------------
// @route   GET /api/skills/review-queue
// @desc    Peer/community review queue. Eligible reviewers are teachers with
//          at least one skill of their own VERIFIED THROUGH THE NON-TECHNICAL
//          PATH (proof + peer review, not the auto-graded coding test) AND
//          in the SAME category as the submission - a mentor verified in Web
//          Development can't review a Public Speaking claim, and a mentor
//          only verified via the coding test can't review anything here even
//          if a category label happens to match. This keeps reviewers
//          reviewing within real, proven expertise. Since this platform has
//          no formal admin role yet, this pool doubles as the "admin review"
//          fallback mentioned in the spec for early-stage bootstrap - worth
//          adding a real admin role once the reviewer pool is bigger.
// @access  Private (eligible reviewers only, within their verified category)
// ---------------------------------------------------------------------------
export const getReviewQueue = async (req, res, next) => {
  try {
    const reviewerVerifiedSkills = await Skill.find({
      user: req.user._id,
      type: "teach",
      // Must be verified through the SAME (non-technical, proof + peer
      // review) path this queue is for. A skill verified via the
      // auto-graded coding test says nothing about real-world expertise
      // in a category like "Public Speaking" - category is a free-text
      // field the mentor types on any skill, technical or not, so without
      // this filter a mentor verified in an unrelated technical skill
      // could end up reviewing claims in a category they've never
      // actually proven themselves in, just because the category label
      // happened to match.
      skillType: "non-technical",
      verificationStatus: "verified",
    })

    if (reviewerVerifiedSkills.length === 0) {
      raise(res, 403, "Get at least one of your own skills verified first to unlock peer reviewing")
    }
    const reviewerCategories = new Set(reviewerVerifiedSkills.map((s) => s.category.toLowerCase()))

    const pending = await Skill.find({
      type: "teach",
      skillType: "non-technical",
      verificationStatus: "pending",
      user: { $ne: req.user._id },
      // Only categories this reviewer is actually verified in.
      category: { $in: [...reviewerCategories].map((c) => new RegExp(`^${c}$`, "i")) },
    })
      .populate("user", "username avatar")
      .sort({ "proof.submittedAt": 1 })

    const notYetReviewedByMe = pending.filter(
      (s) => !s.peerReviews.some((r) => r.reviewer?.toString() === req.user._id.toString())
    )

    const queue = notYetReviewedByMe.map((s) => ({
      id: s._id,
      title: s.title,
      category: s.category,
      claimedLevel: s.level,
      mentor: s.user,
      proof: s.proof,
      quiz: s.quiz,
      reviewCount: s.peerReviews.length,
      reviewsNeeded: s.reviewsNeeded,
      isCategoryMatch: true, // queue is now category-restricted by definition
      submittedAt: s.proof?.submittedAt,
    }))

    res.status(200).json({ success: true, queue })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/skills/:id/peer-review
// @desc    A reviewer confirms or rejects a pending non-technical submission,
//          optionally at a lower level than claimed. Reviewer must have a
//          skill of their own VERIFIED THROUGH THE NON-TECHNICAL PATH in the
//          SAME category as the submission - a mentor verified in Web
//          Development cannot review a Public Speaking claim, and a coding-
//          test verification doesn't count even if its category label
//          matches. Consensus rule: 2 approvals -> verified (at the lower of
//          the approved levels, if reviewers differ); 2 rejections ->
//          rejected + cooldown.
// @access  Private (eligible reviewers only, within their verified category)
// ---------------------------------------------------------------------------
export const submitPeerReview = async (req, res, next) => {
  try {
    const { decision, level, comment } = req.body
    if (!["approve", "reject"].includes(decision)) {
      raise(res, 400, "decision must be 'approve' or 'reject'")
    }
    if (decision === "approve" && !LEVELS.includes(level)) {
      raise(res, 400, "A valid level is required when approving")
    }

    const skill = await Skill.findById(req.params.id)
    if (!skill) raise(res, 404, "Skill not found")
    if (skill.user.toString() === req.user._id.toString()) {
      raise(res, 400, "You can't review your own skill")
    }
    if (skill.skillType !== "non-technical" || skill.verificationStatus !== "pending") {
      raise(res, 400, "This skill isn't currently awaiting review")
    }

    const reviewerHasVerifiedInCategory = await Skill.exists({
      user: req.user._id,
      type: "teach",
      // Same restriction as the queue itself - see comment in
      // getReviewQueue. Re-checked here too since this is the endpoint
      // that actually records a review, not just the listing.
      skillType: "non-technical",
      verificationStatus: "verified",
      category: new RegExp(`^${skill.category}$`, "i"),
    })
    if (!reviewerHasVerifiedInCategory) {
      raise(
        res,
        403,
        `You need a verified skill in "${skill.category}" of your own to review this submission`
      )
    }

    const existingIdx = skill.peerReviews.findIndex((r) => r.reviewer?.toString() === req.user._id.toString())
    const reviewEntry = {
      reviewer: req.user._id,
      decision,
      level: decision === "approve" ? level : undefined,
      comment: (comment || "").trim(),
      createdAt: new Date(),
    }
    if (existingIdx >= 0) skill.peerReviews[existingIdx] = reviewEntry
    else skill.peerReviews.push(reviewEntry)

    const consensus = decidePeerReviewConsensus(skill.peerReviews, skill.reviewsNeeded)
    if (consensus.verificationStatus === "verified") {
      skill.verificationStatus = "verified"
      skill.verifiedLevel = consensus.verifiedLevel
      skill.cooldownUntil = null
    } else if (consensus.verificationStatus === "rejected") {
      skill.verificationStatus = "rejected"
      skill.verifiedLevel = null
      skill.cooldownUntil = new Date(Date.now() + PEER_REVIEW_COOLDOWN_HOURS * 60 * 60 * 1000)
    }

    await skill.save()

    if (skill.verificationStatus === "verified" || skill.verificationStatus === "rejected") {
      await notify({
        user: skill.user,
        type: "peer_review_outcome",
        title: skill.verificationStatus === "verified" ? "Your skill was verified!" : "Verification didn't pass this time",
        message:
          skill.verificationStatus === "verified"
            ? `Peer reviewers verified "${skill.title}" at ${skill.verifiedLevel}.`
            : `Peer reviewers didn't verify "${skill.title}" this time. You can resubmit after the cooldown.`,
        link: `/skills/${skill._id}/verify`,
      })
    }

    res.status(200).json({
      success: true,
      verificationStatus: skill.verificationStatus,
      reviewCount: skill.peerReviews.length,
      reviewsNeeded: skill.reviewsNeeded,
      message: "Review recorded",
    })
  } catch (error) {
    next(error)
  }
}
*/
