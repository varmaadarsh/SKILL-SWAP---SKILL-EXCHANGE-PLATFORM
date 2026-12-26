import express from "express"
import {
  searchAIQuestions,
  createAssessment,
  getMentorAssessments,
  getLearnerAssessments,
  getAssessmentById,
  runSampleAssessment,
  submitAssessment,
} from "../controllers/assessmentController.js"
import { protect } from "../middleware/authMiddleware.js"
import { createRateLimiter } from "../middleware/rateLimit.js"

const router = express.Router()

const execLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 20, message: "Too many code runs. Please wait a moment." })
const aiLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 10, message: "Too many AI requests. Please wait a moment." })

router.post("/ai-search", protect, aiLimiter, searchAIQuestions)
router.post("/", protect, createAssessment)
router.get("/mentor", protect, getMentorAssessments)
router.get("/learner", protect, getLearnerAssessments)
router.get("/:id", protect, getAssessmentById)
router.post("/:id/run-sample", protect, execLimiter, runSampleAssessment)
router.post("/:id/submit", protect, execLimiter, submitAssessment)

export default router
