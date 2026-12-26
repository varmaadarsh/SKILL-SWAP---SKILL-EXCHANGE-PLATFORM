import crypto from "crypto"
import { OAuth2Client } from "google-auth-library"
import User from "../models/User.js"
import generateToken from "../utils/generateToken.js"
import sendEmail, {
  verificationEmailTemplate,
  resetPasswordEmailTemplate,
} from "../utils/sendEmail.js"

const getGoogleClientId = () => (process.env.GOOGLE_CLIENT_ID || "").trim()
const googleClient = new OAuth2Client(getGoogleClientId() || undefined)

// Public auth configuration so the frontend always matches the backend's
// Google OAuth audience in both local and deployed environments.
export const getAuthConfig = (req, res) => {
  res.status(200).json({
    success: true,
    googleClientId: getGoogleClientId(),
  })
}

// Helper: create a random token, return both the raw version (goes in the email link)
// and its sha256 hash (what we actually store in the DB, so a leaked DB doesn't
// let anyone forge a valid link).
const createRawAndHashedToken = () => {
  const rawToken = crypto.randomBytes(32).toString("hex")
  const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex")
  return { rawToken, hashedToken }
}

// ---------------------------------------------------------------------------
// @route   POST /api/auth/send-verification
// @desc    Step 1 of signup: user submits username + email. We create (or
//          reuse) a pending, unverified user record and email them a
//          verification link. No password is set yet.
// @access  Public
// ---------------------------------------------------------------------------
export const sendVerification = async (req, res, next) => {
  try {
    const { username, fullName, email, role, acceptedTerms } = req.body
    const displayName = (fullName || username || "").trim()
    const rawUsername = (username || displayName.toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 26) || "").trim()

    if (!displayName || !email) {
      res.status(400)
      throw new Error("Full name and email are required")
    }
    if (acceptedTerms === false) {
      res.status(400)
      throw new Error("You must accept the Terms and Conditions to create an account")
    }

    // Never allow self-registration as admin from the public endpoint
    const safeRole = role === "mentor" ? "mentor" : "learner"

    let user = await User.findOne({ email: email.toLowerCase() })

    if (user && user.isVerified) {
      res.status(409)
      throw new Error("An account with this email already exists. Please log in instead.")
    }

    const { rawToken, hashedToken } = createRawAndHashedToken()
    const expires = Date.now() + 15 * 60 * 1000 // 15 minutes

    // Generate unique username when derived from fullName
    let finalUsername = rawUsername.length >= 3 ? rawUsername : `${rawUsername || "user"}_${crypto.randomBytes(2).toString("hex")}`
    if (!user) {
      const existingUsername = await User.findOne({ username: finalUsername })
      if (existingUsername) {
        finalUsername = `${finalUsername.slice(0, 22)}_${crypto.randomBytes(3).toString("hex")}`
      }
    }

    if (user) {
      // Existing but unverified record (e.g. they abandoned signup last time) - update it
      user.fullName = displayName
      user.role = safeRole
      if (acceptedTerms) user.acceptedTermsAt = new Date()
      user.emailVerificationToken = hashedToken
      user.emailVerificationExpires = expires
      await user.save({ validateBeforeSave: true })
    } else {
      user = await User.create({
        username: finalUsername,
        fullName: displayName,
        role: safeRole,
        acceptedTermsAt: acceptedTerms ? new Date() : null,
        email: email.toLowerCase(),
        isVerified: false,
        emailVerificationToken: hashedToken,
        emailVerificationExpires: expires,
      })
    }

    const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${rawToken}`

    await sendEmail({
      to: user.email,
      subject: "Verify your email for SkillSwap",
      html: verificationEmailTemplate({ username: user.fullName || user.username, verifyUrl }),
    })

    res.status(200).json({
      success: true,
      message: `Verification email sent to ${user.email}. Please check your inbox.`,
    })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/auth/resend-verification
// @desc    Re-send the verification link if the user lost it / it expired
// @access  Public
// ---------------------------------------------------------------------------
export const resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body
    if (!email) {
      res.status(400)
      throw new Error("Email is required")
    }

    const user = await User.findOne({ email: email.toLowerCase() })
    if (!user) {
      res.status(404)
      throw new Error("No account found for that email")
    }
    if (user.isVerified) {
      res.status(400)
      throw new Error("This email is already verified. Please log in.")
    }

    const { rawToken, hashedToken } = createRawAndHashedToken()
    user.emailVerificationToken = hashedToken
    user.emailVerificationExpires = Date.now() + 15 * 60 * 1000
    await user.save()

    const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${rawToken}`
    await sendEmail({
      to: user.email,
      subject: "Verify your email for SkillSwap",
      html: verificationEmailTemplate({ username: user.username, verifyUrl }),
    })

    res.status(200).json({ success: true, message: "Verification email resent." })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/auth/check-email
// @desc    Quick check used by the frontend "Validate" button to see if an
//          email is already registered (verified or unverified).
// @access  Public
// ---------------------------------------------------------------------------
export const checkEmail = async (req, res, next) => {
  try {
    const { email } = req.body
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required", field: "email" })
    }

    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    if (!isEmail) {
      return res.status(400).json({ success: false, message: "Invalid email format", field: "email" })
    }

    const user = await User.findOne({ email: email.toLowerCase() })
    if (!user) {
      return res.status(200).json({ success: true, exists: false })
    }

    if (user.isVerified) {
      return res.status(200).json({ success: true, exists: true, message: "Email already in use" })
    }

    // Unverified record exists (useful to show a different message to the user)
    return res.status(200).json({ success: true, exists: true, message: "An unverified account exists for this email" })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/auth/verify-email/:token
// @desc    Step 2: user clicked the link in their email. Mark them verified.
// @access  Public
// ---------------------------------------------------------------------------
export const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex")

    const user = await User.findOne({
      emailVerificationToken: hashedToken,
      emailVerificationExpires: { $gt: Date.now() },
    }).select("+emailVerificationToken +emailVerificationExpires")

    if (!user) {
      res.status(400)
      throw new Error("Verification link is invalid or has expired. Please request a new one.")
    }

    const { rawToken: completionToken, hashedToken: hashedCompletionToken } = createRawAndHashedToken()

    user.isVerified = true
    user.emailVerificationToken = undefined
    user.emailVerificationExpires = undefined
    user.signupCompletionToken = hashedCompletionToken
    user.signupCompletionExpires = Date.now() + 15 * 60 * 1000 // 15 minutes
    await user.save()

    res.status(200).json({
      success: true,
      message: "Email verified successfully. You can now set your password.",
      email: user.email,
      completionToken,
    })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/auth/complete-signup
// @desc    Step 3: verified user sets their password. Finalizes the account
//          and logs them in (returns a JWT).
// @access  Public
// ---------------------------------------------------------------------------
export const completeSignup = async (req, res, next) => {
  try {
    const { email, password, completionToken } = req.body

    if (!email || !password || !completionToken) {
      res.status(400)
      throw new Error("Email, password, and verification token are required")
    }
    if (password.length < 8) {
      res.status(400)
      throw new Error("Password must be at least 8 characters")
    }

    const hashedToken = crypto.createHash("sha256").update(String(completionToken)).digest("hex")
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password +signupCompletionToken +signupCompletionExpires"
    )

    if (!user) {
      res.status(404)
      throw new Error("No account found for that email. Please start signup again.")
    }
    if (!user.isVerified) {
      res.status(403)
      throw new Error("Please validate your email before completing signup.")
    }
    if (user.password || user.googleId) {
      res.status(409)
      throw new Error("This account is already set up. Please log in instead.")
    }
    if (
      !user.signupCompletionToken ||
      !user.signupCompletionExpires ||
      user.signupCompletionToken !== hashedToken ||
      user.signupCompletionExpires.getTime() < Date.now()
    ) {
      res.status(403)
      throw new Error("Signup verification session is invalid or has expired. Please verify your email again.")
    }

    user.password = password
    user.signupCompletionToken = undefined
    user.signupCompletionExpires = undefined
    user.acceptedTermsAt = user.acceptedTermsAt || new Date()
    await user.save()

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      token: generateToken(user._id, { tokenVersion: user.tokenVersion || 0 }),
      user: user.toSafeObject(),
    })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/auth/login
// @access  Public
// ---------------------------------------------------------------------------
export const login = async (req, res, next) => {
  try {
    // Accept either `email` or `username` (or a generic `identifier`) to allow
    // login via username OR email from the frontend.
    const { email, username, identifier, password, rememberMe = true } = req.body

    if ((!email && !username && !identifier) || !password) {
      return res.status(400).json({ success: false, message: "Identifier and password are required", field: "identifier" })
    }

    // Determine whether the identifier looks like an email, otherwise treat as username
    let user
    const lookUpValue = identifier || email || username
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lookUpValue)
    if (isEmail) {
      user = await User.findOne({ email: lookUpValue.toLowerCase() }).select("+password")
    } else {
      user = await User.findOne({ username: lookUpValue }).select("+password")
    }

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: "Invalid username/email or password", field: "identifier" })
    }

    if (!user.isVerified) {
      res.status(403)
      return res.json({
        success: false,
        code: "EMAIL_NOT_VERIFIED",
        message: "Please validate your email before logging in.",
        email: user.email,
      })
    }

    if (user.accountStatus === "suspended") {
      return res.status(403).json({
        success: false,
        code: "ACCOUNT_SUSPENDED",
        message: "Your account has been suspended. Please contact support.",
      })
    }

    res.status(200).json({
      success: true,
      token: generateToken(user._id, { tokenVersion: user.tokenVersion || 0, rememberMe: Boolean(rememberMe) }),
      user: user.toSafeObject(),
    })
  } catch (error) {
    console.error("[auth/login] Login error:", error.message)
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/auth/google
// @desc    Sign up or log in with a Google ID token obtained on the frontend
//          via Google Identity Services (@react-oauth/google).
// @access  Public
// ---------------------------------------------------------------------------
export const googleAuth = async (req, res, next) => {
  try {
    const { credential, role } = req.body
    const safeRole = role === "mentor" ? "mentor" : "learner"
    if (!credential) {
      res.status(400)
      throw new Error("Missing Google credential")
    }

    const audience = getGoogleClientId()
    if (!audience) {
      return res.status(503).json({
        success: false,
        code: "GOOGLE_NOT_CONFIGURED",
        message: "Google sign-in is not configured on the server. Set GOOGLE_CLIENT_ID in backend .env.",
      })
    }

    let ticket
    try {
      ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience,
      })
    } catch (verifyErr) {
      const msg = String(verifyErr?.message || "")
      if (msg.includes("Wrong recipient") || msg.includes("audience")) {
        console.error("[auth/google] Audience mismatch:", msg)
        return res.status(401).json({
          success: false,
          code: "GOOGLE_AUDIENCE_MISMATCH",
          message:
            "Google sign-in configuration mismatch: frontend VITE_GOOGLE_CLIENT_ID and backend GOOGLE_CLIENT_ID must be identical. Restart both servers after updating .env.",
        })
      }
      console.error("[auth/google] Token verify failed:", msg)
      return res.status(401).json({
        success: false,
        code: "GOOGLE_TOKEN_INVALID",
        message: "Google sign-in token expired or could not be verified. Please try signing in again.",
      })
    }
    const payload = ticket.getPayload()
    const { sub: googleId, email, name, picture, email_verified } = payload
    const safeUsername = name && name.trim() ? name.trim() : email.split("@")[0]

    if (!email_verified) {
      res.status(400)
      throw new Error("Google account email is not verified")
    }

    let user = await User.findOne({ $or: [{ googleId }, { email: email.toLowerCase() }] })

    if (user) {
      // Link Google to an existing local account, or just log in
      if (!user.googleId) user.googleId = googleId
      if (!user.avatar) user.avatar = picture
      if (!user.isVerified) user.isVerified = true
      await user.save()
    } else {
      // The Google display name can collide with an existing username from a
      // totally unrelated account (usernames are unique). Rather than let
      // User.create throw an E11000 duplicate-key error - which previously
      // surfaced to the user as a confusing "username already in use" error
      // with no way to fix it - dedupe against existing usernames up front,
      // and fall back to a random suffix with a couple of retries in case of
      // a race with another signup.
      let candidateUsername = safeUsername
      let attempt = 0
      const maxAttempts = 5

      while (attempt < maxAttempts) {
        const existing = await User.findOne({ username: candidateUsername })
        if (!existing) break
        attempt += 1
        candidateUsername = `${safeUsername}${crypto.randomBytes(3).toString("hex")}`
      }

      try {
        user = await User.create({
          username: candidateUsername,
          fullName: safeUsername,
          role: safeRole,
          email: email.toLowerCase(),
          googleId,
          avatar: picture,
          isVerified: true,
          acceptedTermsAt: new Date(),
        })
      } catch (createError) {
        // Fallback in case of a race between the check above and the create
        // (e.g. two signups picking the same fallback at the same instant).
        if (createError.code === 11000) {
          const retryUsername = `${safeUsername}${crypto.randomBytes(4).toString("hex")}`
          user = await User.create({
            username: retryUsername,
            fullName: safeUsername,
            role: safeRole,
            email: email.toLowerCase(),
            googleId,
            avatar: picture,
            isVerified: true,
            acceptedTermsAt: new Date(),
          })
        } else {
          throw createError
        }
      }
    }

    if (user.accountStatus === "suspended") {
      return res.status(403).json({
        success: false,
        code: "ACCOUNT_SUSPENDED",
        message: "Your account has been suspended. Please contact support.",
      })
    }

    res.status(200).json({
      success: true,
      token: generateToken(user._id, { tokenVersion: user.tokenVersion || 0 }),
      user: user.toSafeObject(),
    })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/auth/forgot-password
// @access  Public
// ---------------------------------------------------------------------------
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body
    if (!email) {
      res.status(400)
      throw new Error("Email is required")
    }

    const user = await User.findOne({ email: email.toLowerCase() })

    // Always respond with success, even if no account exists - avoids leaking
    // which emails are registered.
    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If an account exists for that email, a reset link has been sent.",
      })
    }

    const { rawToken, hashedToken } = createRawAndHashedToken()
    user.resetPasswordToken = hashedToken
    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000
    await user.save()

    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${rawToken}`
    await sendEmail({
      to: user.email,
      subject: "Reset your SkillSwap password",
      html: resetPasswordEmailTemplate({ username: user.username, resetUrl }),
    })

    res.status(200).json({ success: true, message: "If an account exists for that email, a reset link has been sent." })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/auth/reset-password/:token
// @access  Public
// ---------------------------------------------------------------------------
export const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params
    const { password } = req.body

    if (!password || password.length < 8) {
      res.status(400)
      throw new Error("Password must be at least 8 characters")
    }

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex")

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    }).select("+resetPasswordToken +resetPasswordExpires")

    if (!user) {
      res.status(400)
      throw new Error("Reset link is invalid or has expired. Please request a new one.")
    }

    user.password = password
    user.resetPasswordToken = undefined
    user.resetPasswordExpires = undefined
    user.tokenVersion = (user.tokenVersion || 0) + 1
    await user.save()

    res.status(200).json({
      success: true,
      message: "Password reset successfully. You can now log in.",
      token: generateToken(user._id, { tokenVersion: user.tokenVersion }),
      user: user.toSafeObject(),
    })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   PUT /api/auth/change-password
// @access  Private
// ---------------------------------------------------------------------------
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body
    if (!newPassword || newPassword.length < 8) {
      res.status(400)
      throw new Error("New password must be at least 8 characters")
    }

    const user = await User.findById(req.user._id).select("+password")
    if (!user) {
      res.status(404)
      throw new Error("User not found")
    }

    if (user.password) {
      if (!currentPassword || !(await user.matchPassword(currentPassword))) {
        res.status(401)
        throw new Error("Current password is incorrect")
      }
    }

    user.password = newPassword
    user.tokenVersion = (user.tokenVersion || 0) + 1
    await user.save()

    res.status(200).json({
      success: true,
      message: "Password updated successfully",
      token: generateToken(user._id, { tokenVersion: user.tokenVersion }),
      user: user.toSafeObject(),
    })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/auth/me
// @access  Private
// ---------------------------------------------------------------------------
export const getMe = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, user: req.user.toSafeObject() })
  } catch (error) {
    next(error)
  }
}
