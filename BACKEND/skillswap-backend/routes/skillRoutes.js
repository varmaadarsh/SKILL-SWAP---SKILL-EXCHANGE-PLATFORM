import express from "express"
import {
  createSkill,
  getMySkills,
  updateSkill,
  deleteSkill,
  browseSkills,
  getCategories,
  getSkillsByUser,
  getSkillById,
} from "../controllers/skillController.js"
import { protect } from "../middleware/authMiddleware.js"

const router = express.Router()

// Public
router.get("/browse", browseSkills)
router.get("/categories", getCategories)
router.get("/user/:userId", getSkillsByUser)

// Private
router.post("/", protect, createSkill)
router.get("/mine", protect, getMySkills)
router.put("/:id", protect, updateSkill)
router.delete("/:id", protect, deleteSkill)

// Public - must come after the more specific routes above, or it would
// swallow them (e.g. "/mine" would be parsed as an :id value).
router.get("/:id", getSkillById)

export default router
