import Skill from "../models/Skill.js"
import User from "../models/User.js"

// ---------------------------------------------------------------------------
// @route   POST /api/skills
// @desc    Create a skill — either "I can teach this" or "I want to learn this"
// @access  Private
// ---------------------------------------------------------------------------
export const createSkill = async (req, res, next) => {
  try {
    const { title, category, level, description, type, durationWeeks, daysPerWeek, totalClasses, syllabus } = req.body

    if (!title || !category || !type) {
      res.status(400)
      throw new Error("Title, category, and type are required")
    }
    if (!["teach", "learn"].includes(type)) {
      res.status(400)
      throw new Error("Type must be 'teach' or 'learn'")
    }

    // Course details (duration + syllabus table) only make sense for skills
    // someone is teaching - silently ignored for "learn" wishlist entries.
    const cleanSyllabus = Array.isArray(syllabus)
      ? syllabus
          .filter((row) => row && row.topic && row.topic.trim())
          .map((row, i) => ({
            week: Number(row.week) || i + 1,
            topic: row.topic.trim(),
            description: (row.description || "").trim(),
          }))
      : []

    const calculatedTotalClasses = totalClasses
      ? Number(totalClasses)
      : (durationWeeks && daysPerWeek ? Number(durationWeeks) * Number(daysPerWeek) : null)

    const skill = await Skill.create({
      user: req.user._id,
      title: title.trim(),
      category: category.trim(),
      level: level || "beginner",
      description: (description || "").trim(),
      type,
      durationWeeks: type === "teach" && durationWeeks ? Number(durationWeeks) : null,
      daysPerWeek: type === "teach" && daysPerWeek ? Number(daysPerWeek) : null,
      totalClasses: type === "teach" ? calculatedTotalClasses : null,
      syllabus: type === "teach" ? cleanSyllabus : [],
    })

    // Keep the denormalized list on User in sync (used for quick profile counts)
    const field = type === "teach" ? "skillsOffered" : "skillsWanted"
    await User.findByIdAndUpdate(req.user._id, { $push: { [field]: skill._id } })

    res.status(201).json({ success: true, skill })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/skills/mine?type=teach|learn
// @desc    Get the logged-in user's own skills
// @access  Private
// ---------------------------------------------------------------------------
export const getMySkills = async (req, res, next) => {
  try {
    const filter = { user: req.user._id }
    if (req.query.type && ["teach", "learn"].includes(req.query.type)) {
      filter.type = req.query.type
    }
    const skills = await Skill.find(filter).sort({ createdAt: -1 })
    res.status(200).json({ success: true, skills })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   PUT /api/skills/:id
// @desc    Update a skill (owner only)
// @access  Private (owner only)
// ---------------------------------------------------------------------------
export const updateSkill = async (req, res, next) => {
  try {
    const skill = await Skill.findById(req.params.id)
    if (!skill) {
      res.status(404)
      throw new Error("Skill not found")
    }
    if (skill.user.toString() !== req.user._id.toString()) {
      res.status(403)
      throw new Error("You can only edit your own skills")
    }

    const { title, category, level, description, durationWeeks, daysPerWeek, totalClasses, syllabus } = req.body

    if (title) skill.title = title.trim()
    if (category) skill.category = category.trim()
    if (level) skill.level = level
    if (description !== undefined) skill.description = (description || "").trim()

    if (skill.type === "teach") {
      skill.durationWeeks = durationWeeks ? Number(durationWeeks) : null
      skill.daysPerWeek = daysPerWeek ? Number(daysPerWeek) : null
      skill.totalClasses = totalClasses
        ? Number(totalClasses)
        : (durationWeeks && daysPerWeek ? Number(durationWeeks) * Number(daysPerWeek) : null)

      if (Array.isArray(syllabus)) {
        skill.syllabus = syllabus
          .filter((row) => row && row.topic && row.topic.trim())
          .map((row, i) => ({
            week: Number(row.week) || i + 1,
            topic: row.topic.trim(),
            description: (row.description || "").trim(),
          }))
      }
    }

    await skill.save()
    res.status(200).json({ success: true, skill })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   DELETE /api/skills/:id
// @access  Private (owner only)
// ---------------------------------------------------------------------------
export const deleteSkill = async (req, res, next) => {
  try {
    const skill = await Skill.findById(req.params.id)
    if (!skill) {
      res.status(404)
      throw new Error("Skill not found")
    }
    if (skill.user.toString() !== req.user._id.toString()) {
      res.status(403)
      throw new Error("You can only delete your own skills")
    }

    await skill.deleteOne()

    const field = skill.type === "teach" ? "skillsOffered" : "skillsWanted"
    await User.findByIdAndUpdate(skill.user, { $pull: { [field]: skill._id } })

    res.status(200).json({ success: true, message: "Skill removed" })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/skills/browse?q=&category=&level=&page=&limit=
// @desc    Public search/browse of "teach" skills — this powers Explore Skills.
//          Excludes the logged-in user's own skills (if logged in) so people
//          don't see themselves as a match.
// @access  Public
// ---------------------------------------------------------------------------
export const browseSkills = async (req, res, next) => {
  try {
    const { q, category, level, page = 1, limit = 12 } = req.query

    const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    const filter = { type: "teach" }
    if (category) filter.category = new RegExp(`^${escapeRegex(category)}$`, "i")
    if (level) filter.level = level
    if (q) {
      const safeQ = escapeRegex(q)
      filter.$or = [
        { title: new RegExp(safeQ, "i") },
        { category: new RegExp(safeQ, "i") },
        { description: new RegExp(safeQ, "i") },
      ]
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1)
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12))

    const [skills, total] = await Promise.all([
      Skill.find(filter)
        .populate("user", "username avatar bio location isVerified")
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Skill.countDocuments(filter),
    ])

    res.status(200).json({
      success: true,
      skills,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/skills/categories
// @desc    Distinct list of categories currently in use, for the filter dropdown
// @access  Public
// ---------------------------------------------------------------------------
export const getCategories = async (req, res, next) => {
  try {
    const categories = await Skill.distinct("category", { type: "teach" })
    res.status(200).json({ success: true, categories: categories.sort() })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/skills/:id
// @desc    Public - full detail for one skill (the Skill Detail page): who
//          teaches it, whether they/it are verified, duration, and the full
//          syllabus table. This is what the Enroll button sits underneath.
// @access  Public
// ---------------------------------------------------------------------------
export const getSkillById = async (req, res, next) => {
  try {
    const skill = await Skill.findById(req.params.id).populate(
      "user",
      "username avatar bio location isVerified"
    )
    if (!skill) {
      res.status(404)
      throw new Error("Skill not found")
    }
    res.status(200).json({ success: true, skill })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/skills/user/:userId
// @desc    Public — a specific user's "teach" skills, for their mentor profile page
// @access  Public
// ---------------------------------------------------------------------------
export const getSkillsByUser = async (req, res, next) => {
  try {
    const skills = await Skill.find({ user: req.params.userId, type: "teach" }).sort({
      createdAt: -1,
    })
    res.status(200).json({ success: true, skills })
  } catch (error) {
    next(error)
  }
}
