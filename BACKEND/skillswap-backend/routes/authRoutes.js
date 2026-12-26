import express from "express"
import {
  getAuthConfig,
  sendVerification,
  resendVerification,
  verifyEmail,
  completeSignup,
  login,
  googleAuth,
  forgotPassword,
  resetPassword,
  changePassword,
  getMe,
  checkEmail,
} from "../controllers/authController.js"
import { protect } from "../middleware/authMiddleware.js"
import { createRateLimiter } from "../middleware/rateLimit.js"

const router = express.Router()

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: "Too many authentication attempts. Please wait a few minutes and try again.",
})

// Public auth config (exposes public Google Client ID so frontend always matches backend audience)
router.get("/config", getAuthConfig)

// Signup flow (3 steps)
router.post("/send-verification", authLimiter, sendVerification)      // Step 1: username + email -> sends link
router.post("/resend-verification", authLimiter, resendVerification)  // Resend if expired/lost
router.get("/verify-email/:token", authLimiter, verifyEmail)          // Step 2: user clicks link
router.post("/complete-signup", authLimiter, completeSignup)          // Step 3: set password -> account created

// Login
router.post("/login", authLimiter, login)

// Quick email validation used by frontend
router.post("/check-email", authLimiter, checkEmail)

// Google OAuth (signup or login)
router.post("/google", authLimiter, googleAuth)

// Forgot / reset password
router.post("/forgot-password", authLimiter, forgotPassword)
router.post("/reset-password/:token", authLimiter, resetPassword)

// Current user
router.get("/me", protect, getMe)
router.put("/change-password", protect, authLimiter, changePassword)

export default router
