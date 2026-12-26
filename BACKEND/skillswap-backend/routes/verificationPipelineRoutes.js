import express from "express"
import { protect } from "../middleware/authMiddleware.js"
import { uploadCertificate, uploadDemoVideo } from "../middleware/uploadMiddleware.js"
import { createRateLimiter } from "../middleware/rateLimit.js"
import {
  uploadSkillCertificate,
  getSkillSpecificAssessment,
  runSkillSpecificAssessmentSample,
  submitSkillSpecificAssessment,
  uploadSkillDemoVideo,
  toggleDemoVisibility,
  submitSkillForAdminReview,
} from "../controllers/verificationPipelineController.js"

const router = express.Router()
const aiLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 10, message: "Too many analysis requests. Please wait a moment." })
const runLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 25, message: "Too many code runs. Please wait a moment." })

router.post("/:id/certificate", protect, aiLimiter, uploadCertificate.single("file"), uploadSkillCertificate)
router.get("/:id/skill-assessment", protect, getSkillSpecificAssessment)
router.post("/:id/skill-assessment/run", protect, runLimiter, runSkillSpecificAssessmentSample)
router.post("/:id/skill-assessment/submit", protect, submitSkillSpecificAssessment)
router.post("/:id/demo-video", protect, uploadDemoVideo.single("file"), uploadSkillDemoVideo)
router.patch("/:id/demo-video/visibility", protect, toggleDemoVisibility)
router.post("/:id/submit-for-review", protect, submitSkillForAdminReview)

export default router
