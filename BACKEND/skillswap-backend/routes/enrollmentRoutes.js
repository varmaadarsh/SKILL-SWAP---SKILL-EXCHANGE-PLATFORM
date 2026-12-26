import express from "express"
import { protect } from "../middleware/authMiddleware.js"
import {
  createCourseRequest,
  getLearnerRequests,
  getMentorRequests,
  respondCourseRequest,
  cancelCourseRequest,
  getMyEnrollments,
  getCourseWorkspace,
  toggleTopicCompletion,
  getMentorLearners,
} from "../controllers/enrollmentController.js"

const router = express.Router()

router.use(protect)

router.post("/requests", createCourseRequest)
router.get("/requests/learner", getLearnerRequests)
router.get("/requests/mentor", getMentorRequests)
router.put("/requests/:id/respond", respondCourseRequest)
router.put("/requests/:id/cancel", cancelCourseRequest)

router.get("/mine", getMyEnrollments)
router.get("/mentor/learners", getMentorLearners)
router.get("/workspace/:courseId", getCourseWorkspace)
router.post("/workspace/:courseId/topics/:topicId/toggle", toggleTopicCompletion)

export default router
