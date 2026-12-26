import express from "express"
import {
  setSkillType,
  getVerificationMeta,
  startCodingTest,
  runSampleForCodingTest,
  submitCodingTest,
  submitProof,
  getKnowledgeQuiz,
  submitKnowledgeQuiz,
  // Peer review is disabled as of now - see the commented-out block at the
  // bottom of verificationController.js. Uncomment these two imports along
  // with the routes below to bring it back.
  // getReviewQueue,
  // submitPeerReview,
} from "../controllers/verificationController.js"
import { protect } from "../middleware/authMiddleware.js"
import { createRateLimiter } from "../middleware/rateLimit.js"

const router = express.Router()

const execLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 20, message: "Too many code runs. Please wait a moment." })
const aiLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 10, message: "Too many quiz generation requests. Please wait a moment." })

// All verification routes require login; ownership/eligibility is checked
// inside each controller.

// Peer review queue - commented out as of now. The AI knowledge check
// (POST /:id/quiz below) is the verification gate on the non-technical path
// instead. Uncomment to bring peer review back.
// router.get("/review-queue", protect, getReviewQueue)

// Step 1: choose the verification path
router.patch("/:id/skill-type", protect, setSkillType)

// Shared status/meta
router.get("/:id/verification-meta", protect, getVerificationMeta)

// Technical path: sandboxed coding test
router.get("/:id/coding-test", protect, startCodingTest)
router.post("/:id/coding-test/run-sample", protect, execLimiter, runSampleForCodingTest)
router.post("/:id/coding-test/submit", protect, execLimiter, submitCodingTest)

// Non-technical path: proof + AI knowledge check (the check IS the
// verification gate right now - see submitKnowledgeQuiz)
router.post("/:id/proof", protect, submitProof)
router.get("/:id/quiz", protect, aiLimiter, getKnowledgeQuiz)
router.post("/:id/quiz", protect, submitKnowledgeQuiz)
// router.post("/:id/peer-review", protect, submitPeerReview)

export default router
