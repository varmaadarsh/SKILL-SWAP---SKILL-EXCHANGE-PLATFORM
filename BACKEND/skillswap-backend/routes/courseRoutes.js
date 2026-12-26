import express from "express"
import { protect } from "../middleware/authMiddleware.js"
import {
  createCourse,
  getMyCourses,
  updateCourse,
  deleteCourse,
  browseCourses,
  getCourseDetail,
} from "../controllers/courseController.js"

const router = express.Router()

router.use(protect)

router.get("/browse", browseCourses)
router.get("/mine", getMyCourses)
router.post("/", createCourse)
router.get("/:id", getCourseDetail)
router.put("/:id", updateCourse)
router.delete("/:id", deleteCourse)

export default router
