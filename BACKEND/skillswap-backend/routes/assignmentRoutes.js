import express from "express"
import { protect } from "../middleware/authMiddleware.js"
import { uploadCourseFile } from "../middleware/uploadMiddleware.js"
import { createRateLimiter } from "../middleware/rateLimit.js"
import {
  getCourseStudentsForAssignment,
  generateAssignmentProblem,
  validateAssignmentTestCases,
  createAssignment,
  listMentorAssignments,
  listLearnerAssignments,
  getAssignmentDetail,
  runAssignmentSample,
  runAssignmentAll,
  submitAssignment,
  evaluateSubmission,
} from "../controllers/assignmentController.js"

const router = express.Router()
const execLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 30, message: "Too many code executions. Please wait." })
const aiLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 15, message: "Too many generate requests. Please wait." })

router.use(protect)

router.get("/course/:courseId/students", getCourseStudentsForAssignment)
router.post("/generate-problem", aiLimiter, generateAssignmentProblem)
router.post("/validate-test-cases", execLimiter, validateAssignmentTestCases)
router.post("/", createAssignment)
router.get("/mentor", listMentorAssignments)
router.get("/learner", listLearnerAssignments)
router.get("/:id", getAssignmentDetail)
router.post("/:id/run-sample", execLimiter, runAssignmentSample)
router.post("/:id/run-all", execLimiter, runAssignmentAll)
router.post("/:id/submit", uploadCourseFile.array("files", 8), submitAssignment)
router.post("/submissions/:submissionId/evaluate", evaluateSubmission)

export default router
