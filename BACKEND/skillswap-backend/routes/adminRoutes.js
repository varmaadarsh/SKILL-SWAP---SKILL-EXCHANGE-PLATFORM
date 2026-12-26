import express from "express"
import { protect, requireRole } from "../middleware/authMiddleware.js"
import {
  getAdminOverview,
  listUsers,
  updateUserStatus,
  listVerificationRequests,
  decideSkillVerification,
  listAdminCourses,
  moderateCourse,
  listCategories,
  createCategory,
  deleteCategory,
  listReports,
  resolveReport,
  listAnnouncements,
  createAnnouncement,
  listAuditLogs,
} from "../controllers/adminController.js"

const router = express.Router()

// Every admin route requires BOTH a valid JWT AND backend role === "admin"
router.use(protect, requireRole("admin"))

router.get("/overview", getAdminOverview)
router.get("/users", listUsers)
router.patch("/users/:id/status", updateUserStatus)

router.get("/verifications", listVerificationRequests)
router.post("/verifications/:id/decide", decideSkillVerification)

router.get("/courses", listAdminCourses)
router.patch("/courses/:id/moderate", moderateCourse)

router.get("/categories", listCategories)
router.post("/categories", createCategory)
router.delete("/categories/:id", deleteCategory)

router.get("/reports", listReports)
router.patch("/reports/:id/resolve", resolveReport)

router.get("/announcements", listAnnouncements)
router.post("/announcements", createAnnouncement)

router.get("/audit-logs", listAuditLogs)

export default router
