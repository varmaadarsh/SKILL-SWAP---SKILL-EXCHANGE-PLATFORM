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

const router = express.Router()

router.post("/ai-search", protect, searchAIQuestions)
router.post("/", protect, createAssessment)
router.get("/mentor", protect, getMentorAssessments)
router.get("/learner", protect, getLearnerAssessments)
router.get("/:id", protect, getAssessmentById)
router.post("/:id/run-sample", protect, runSampleAssessment)
router.post("/:id/submit", protect, submitAssessment)

export default router
