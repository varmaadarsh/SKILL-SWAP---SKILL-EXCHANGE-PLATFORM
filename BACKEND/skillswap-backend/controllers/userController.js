import User from "../models/User.js"
import Booking from "../models/Booking.js"
import { isSafeHttpUrl } from "../utils/validators.js"

const getFeedbackSummaryForUser = async (userId) => {
  const bookings = await Booking.find({
    status: "completed",
    "feedback.to": userId,
  })
    .populate("feedback.from", "username avatar")
    .populate("skill", "title")
    .sort({ updatedAt: -1 })
    .limit(50)

  const reviews = []
  for (const booking of bookings) {
    for (const entry of booking.feedback || []) {
      if (entry.to?.toString() === userId.toString()) {
        reviews.push({
          rating: entry.rating,
          comment: entry.comment,
          createdAt: entry.createdAt,
          skillTitle: booking.skill?.title || "",
          from: entry.from
            ? { id: entry.from._id, username: entry.from.username, avatar: entry.from.avatar }
            : null,
        })
      }
    }
  }
  reviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  const totalRatings = reviews.length
  const averageRating = totalRatings
    ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / totalRatings) * 10) / 10
    : null

  return { averageRating, totalRatings, reviews: reviews.slice(0, 10) }
}

// ---------------------------------------------------------------------------
// @route   GET /api/users/me
// @desc    Get the logged-in user's full profile (same data as /auth/me,
//          kept here too since profile-related reads/writes belong together
//          under /api/users as the app grows).
// @access  Private
// ---------------------------------------------------------------------------
export const getMyProfile = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, user: req.user.toSafeObject() })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   PUT /api/users/me
// @desc    Update the logged-in user's editable profile fields.
//          Only a fixed allow-list of fields can be changed here — this
//          stops someone from sending { isVerified: true } or
//          { isVerified: true } in the request body and having it stick.
// @access  Private
// ---------------------------------------------------------------------------
export const updateMyProfile = async (req, res, next) => {
  try {
    const allowedFields = [
      "username",
      "fullName",
      "bio",
      "location",
      "timezone",
      "avatar",
      "education",
      "teachingInterests",
      "learningInterests",
      "knownSkills",
      "wantedSkillNames",
      "experience",
      "achievements",
      "skillsAttained",
      "notificationPrefs",
    ]
    const updates = {}

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field]
      }
    }

    if (updates.username) {
      const trimmed = updates.username.trim()
      if (trimmed.length < 3) {
        res.status(400)
        throw new Error("Username must be at least 3 characters")
      }
      updates.username = trimmed
    }

    if (updates.bio && updates.bio.length > 280) {
      res.status(400)
      throw new Error("Bio can't be longer than 280 characters")
    }

    if (updates.avatar !== undefined && updates.avatar !== "" && updates.avatar !== null) {
      if (!isSafeHttpUrl(updates.avatar)) {
        res.status(400)
        throw new Error("Avatar URL must be a valid http:// or https:// link")
      }
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true, // return the updated document, not the old one
      runValidators: true,
    })

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: user.toSafeObject(),
    })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/users/:id
// @desc    Public profile view for any user — used by the mentor profile page.
//          Deliberately returns a smaller, public-safe subset (no email,
//          no email) regardless of who's asking.
// @access  Public
// ---------------------------------------------------------------------------
export const getUserPublicProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
    if (!user) {
      res.status(404)
      throw new Error("User not found")
    }

    const ratingStats = await getFeedbackSummaryForUser(user._id)

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        username: user.username,
        avatar: user.avatar,
        bio: user.bio,
        location: user.location,
        timezone: user.timezone,
        experience: user.experience,
        achievements: user.achievements,
        skillsAttained: user.skillsAttained,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
      },
      ratingStats,
    })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/users/:id/learner-profile
// @desc    Public-safe profile view for a learner, used by mentors from the
//          Requests tab / a confirmed booking to see who they're teaching
//          before accepting - same shape as getUserPublicProfile, but swaps
//          "skills they teach" for "skills they want to learn"
//          (skillsWanted), which is what a mentor actually cares about here.
// @access  Public (same visibility level as getUserPublicProfile - no email)
// ---------------------------------------------------------------------------
export const getLearnerProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).populate({
      path: "skillsWanted",
      select: "title category level description",
    })
    if (!user) {
      res.status(404)
      throw new Error("User not found")
    }

    const ratingStats = await getFeedbackSummaryForUser(user._id)

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        username: user.username,
        avatar: user.avatar,
        bio: user.bio,
        location: user.location,
        timezone: user.timezone,
        experience: user.experience,
        achievements: user.achievements,
        skillsAttained: user.skillsAttained,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
      },
      learnSkills: user.skillsWanted,
      ratingStats,
    })
  } catch (error) {
    next(error)
  }
}
