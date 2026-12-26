import express from "express"
import { protect } from "../middleware/authMiddleware.js"
import { uploadCourseFile } from "../middleware/uploadMiddleware.js"
import {
  createLiveClass,
  listClasses,
  getLiveClassById,
  updateLiveClass,
  getAttendance,
  markAttendance,
  createMaterial,
  listMaterials,
  viewMaterial,
  downloadMaterial,
  deleteMaterial,
} from "../controllers/classController.js"

const router = express.Router()

router.use(protect)

router.get("/classes", listClasses)
router.post("/classes", createLiveClass)
router.get("/classes/:id", getLiveClassById)
router.put("/classes/:id", updateLiveClass)

router.get("/attendance", getAttendance)
router.post("/attendance", markAttendance)

router.get("/materials", listMaterials)
router.get("/materials/:id/view", viewMaterial)
router.get("/materials/:id/download", downloadMaterial)
router.post("/materials", uploadCourseFile.single("file"), createMaterial)
router.delete("/materials/:id", deleteMaterial)

export default router
