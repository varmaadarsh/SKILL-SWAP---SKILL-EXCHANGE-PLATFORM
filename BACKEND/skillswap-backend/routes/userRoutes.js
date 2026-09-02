import express from "express"
import { getMyProfile, updateMyProfile, getUserPublicProfile, getLearnerProfile } from "../controllers/userController.js"
import { protect } from "../middleware/authMiddleware.js"

const router = express.Router()

// Private
router.get("/me", protect, getMyProfile)
router.put("/me", protect, updateMyProfile)

// Public - must come before "/:id" so it isn't swallowed by the generic
// :id route below, and after "/me" so "me" is never matched as an :id
router.get("/:id/learner-profile", getLearnerProfile)

// Public - must come after /me so "me" is never matched as an :id
router.get("/:id", getUserPublicProfile)

export default router
