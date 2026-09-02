import express from "express"
import {
  createBooking,
  getMyBookingsAsLearner,
  getMyBookingsAsMentor,
  getBookingById,
  respondToBooking,
  scheduleBooking,
  cancelBooking,
  completeBooking,
  submitFeedback,
} from "../controllers/bookingController.js"
import { protect } from "../middleware/authMiddleware.js"

const router = express.Router()

router.post("/", protect, createBooking)
router.get("/learner", protect, getMyBookingsAsLearner)
router.get("/mentor", protect, getMyBookingsAsMentor)
router.get("/:id", protect, getBookingById)
router.put("/:id/respond", protect, respondToBooking)
router.put("/:id/schedule", protect, scheduleBooking)
router.put("/:id/cancel", protect, cancelBooking)
router.put("/:id/complete", protect, completeBooking)
router.post("/:id/feedback", protect, submitFeedback)

export default router
