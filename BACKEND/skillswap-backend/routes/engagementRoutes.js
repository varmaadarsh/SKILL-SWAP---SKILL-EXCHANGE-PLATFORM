import express from "express"
import { protect } from "../middleware/authMiddleware.js"
import {
  checkAndIssueCertificate,
  getMyCertificates,
  verifyCertificatePublic,
  downloadCertificatePdf,
  createReview,
  listReviews,
  replyToReview,
  createReport,
  listPublicAnnouncements,
  getLearnerAnalytics,
  getMentorAnalytics,
} from "../controllers/engagementController.js"

const router = express.Router()

// Public certificate verification & PDF download
router.get("/certificates/verify/:code", verifyCertificatePublic)
router.get("/certificates/:code/pdf", downloadCertificatePdf)

// Protected endpoints
router.use(protect)

router.get("/certificates/mine", getMyCertificates)
router.post("/certificates/course/:courseId/issue", checkAndIssueCertificate)

router.get("/reviews", listReviews)
router.post("/reviews", createReview)
router.post("/reviews/:id/reply", replyToReview)

router.post("/reports", createReport)
router.get("/announcements", listPublicAnnouncements)

router.get("/analytics/learner", getLearnerAnalytics)
router.get("/analytics/mentor", getMentorAnalytics)

export default router
