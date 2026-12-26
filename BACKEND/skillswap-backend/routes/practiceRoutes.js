import express from "express"
import {
  getLearnersForSkill,
  suggestAIQuestions,
  createTask,
  updateTask,
  getMentorTasks,
  getLearnerTasks,
  getLearnerProgress,
  runSampleForTask,
  submitTask,
  submitTaskWithFile,
  getSubmissionHistory,
  getTaskAnalytics,
  reviewSubmission,
} from "../controllers/practiceController.js"
import { protect } from "../middleware/authMiddleware.js"
import { uploadPracticeProof } from "../middleware/uploadMiddleware.js"
import { createRateLimiter } from "../middleware/rateLimit.js"

const router = express.Router()

const execLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 20, message: "Too many code runs. Please wait a moment." })
const aiLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 10, message: "Too many AI requests. Please wait a moment." })

router.get("/skills/:skillId/learners", protect, getLearnersForSkill)
router.post("/ai/suggest-questions", protect, aiLimiter, suggestAIQuestions)

router.post("/tasks",           protect, createTask)
router.put("/tasks/:id",        protect, updateTask)
router.get("/tasks/mentor",     protect, getMentorTasks)
router.get("/tasks/learner",    protect, getLearnerTasks)
router.get("/progress/learner", protect, getLearnerProgress)

router.post("/tasks/:id/run-sample",  protect, execLimiter, runSampleForTask)
router.post("/tasks/:id/submit",      protect, execLimiter, submitTask)
router.post("/tasks/:id/submit-file", protect, uploadPracticeProof.single("file"), submitTaskWithFile)

// New Online Judge routes
router.get("/tasks/:id/submissions", protect, getSubmissionHistory)
router.get("/tasks/:id/analytics",   protect, getTaskAnalytics)

router.post("/submissions/:id/review", protect, reviewSubmission)

export default router
