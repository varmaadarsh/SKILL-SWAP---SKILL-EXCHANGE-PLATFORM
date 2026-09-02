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

const router = express.Router()

router.get("/skills/:skillId/learners", protect, getLearnersForSkill)
router.post("/ai/suggest-questions", protect, suggestAIQuestions)

router.post("/tasks",           protect, createTask)
router.put("/tasks/:id",        protect, updateTask)
router.get("/tasks/mentor",     protect, getMentorTasks)
router.get("/tasks/learner",    protect, getLearnerTasks)
router.get("/progress/learner", protect, getLearnerProgress)

router.post("/tasks/:id/run-sample",  protect, runSampleForTask)
router.post("/tasks/:id/submit",      protect, submitTask)
router.post("/tasks/:id/submit-file", protect, uploadPracticeProof.single("file"), submitTaskWithFile)

// New Online Judge routes
router.get("/tasks/:id/submissions", protect, getSubmissionHistory)
router.get("/tasks/:id/analytics",   protect, getTaskAnalytics)

router.post("/submissions/:id/review", protect, reviewSubmission)

export default router
