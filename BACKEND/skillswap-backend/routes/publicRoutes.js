import express from "express"
import { getPublicOverview, getPublicCourses, getPublicCourseById } from "../controllers/publicController.js"

const router = express.Router()

router.get("/overview", getPublicOverview)
router.get("/courses", getPublicCourses)
router.get("/courses/:id", getPublicCourseById)

export default router
