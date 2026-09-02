import express from "express"
import {
  getMyAvailability,
  setMyAvailability,
  getMentorAvailability,
} from "../controllers/availabilityController.js"
import { protect } from "../middleware/authMiddleware.js"

const router = express.Router()

router.get("/mine", protect, getMyAvailability)
router.put("/mine", protect, setMyAvailability)
// Must come after /mine, or Express would try to treat "mine" as a :mentorId value
router.get("/:mentorId", protect, getMentorAvailability)

export default router
