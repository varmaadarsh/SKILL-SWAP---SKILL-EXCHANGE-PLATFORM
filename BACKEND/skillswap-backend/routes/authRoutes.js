import express from "express"
import {
  sendVerification,
  resendVerification,
  verifyEmail,
  completeSignup,
  login,
  googleAuth,
  forgotPassword,
  resetPassword,
  getMe,
  checkEmail,
} from "../controllers/authController.js"
import { protect } from "../middleware/authMiddleware.js"

const router = express.Router()

// Signup flow (3 steps)
router.post("/send-verification", sendVerification)      // Step 1: username + email -> sends link
router.post("/resend-verification", resendVerification)  // Resend if expired/lost
router.get("/verify-email/:token", verifyEmail)           // Step 2: user clicks link
router.post("/complete-signup", completeSignup)           // Step 3: set password -> account created

// Login
router.post("/login", login)

// Quick email validation used by frontend
router.post("/check-email", checkEmail)

// Google OAuth (signup or login)
router.post("/google", googleAuth)

// Forgot / reset password
router.post("/forgot-password", forgotPassword)
router.post("/reset-password/:token", resetPassword)

// Current user
router.get("/me", protect, getMe)

export default router
