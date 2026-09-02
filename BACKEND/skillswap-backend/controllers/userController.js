import User from "../models/User.js"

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
    const allowedFields = ["username", "bio", "location", "timezone", "avatar", "experience", "achievements", "skillsAttained"]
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

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        username: user.username,
        avatar: user.avatar,
        bio: user.bio,
        location: user.location,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
      },
      learnSkills: user.skillsWanted,
    })
  } catch (error) {
    next(error)
  }
}
