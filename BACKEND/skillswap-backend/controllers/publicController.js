import Course from "../models/Course.js"
import Skill from "../models/Skill.js"
import User from "../models/User.js"
import Category from "../models/Category.js"
import { escapeRegex } from "../utils/validators.js"

export const getPublicOverview = async (req, res, next) => {
  try {
    const [
      featuredCourses,
      verifiedSkills,
      categories,
      totalLearners,
      totalMentors,
      totalCourses,
      totalVerifiedSkills,
    ] = await Promise.all([
      Course.find({ status: "published" })
        .populate("mentor", "username fullName avatar bio location isVerified")
        .populate("skill", "title category level verificationStatus verifiedLevel")
        .sort({ enrolledCount: -1, createdAt: -1 })
        .limit(6),
      Skill.find({ type: "teach", verificationStatus: "verified" })
        .populate("user", "username fullName avatar bio location experience education isVerified accountStatus")
        .sort({ updatedAt: -1 })
        .limit(40),
      Category.find({ isActive: true }).sort({ name: 1 }),
      User.countDocuments({ role: "learner", accountStatus: "active" }),
      User.countDocuments({ role: "mentor", accountStatus: "active" }),
      Course.countDocuments({ status: "published" }),
      Skill.countDocuments({ type: "teach", verificationStatus: "verified" }),
    ])

    // Group verified skills by mentor to form real featured mentor cards
    const mentorMap = new Map()
    for (const skill of verifiedSkills) {
      const m = skill.user
      if (!m || m.accountStatus === "suspended") continue
      const key = m._id.toString()
      if (!mentorMap.has(key)) {
        mentorMap.set(key, {
          id: m._id,
          username: m.username,
          fullName: m.fullName || m.username,
          avatar: m.avatar,
          bio: m.bio,
          location: m.location,
          experience: m.experience,
          verifiedSkills: [],
        })
      }
      mentorMap.get(key).verifiedSkills.push({
        id: skill._id,
        title: skill.title,
        category: skill.category,
        level: skill.verifiedLevel || skill.level,
      })
    }

    const featuredMentors = [...mentorMap.values()].slice(0, 6)

    // Fallback category names from published courses if Category collection is empty
    const categoryList = categories.length > 0
      ? categories.map((c) => ({ id: c._id, name: c.name, slug: c.slug, description: c.description, icon: c.icon }))
      : (await Course.distinct("category", { status: "published" }))
          .sort()
          .map((name) => ({ id: name, name, slug: name.toLowerCase().replace(/\s+/g, "-"), description: "", icon: "BookOpen" }))

    res.status(200).json({
      success: true,
      stats: {
        totalLearners,
        totalMentors,
        totalCourses,
        totalVerifiedSkills,
      },
      featuredCourses,
      featuredMentors,
      categories: categoryList,
    })
  } catch (error) {
    next(error)
  }
}

export const getPublicCourses = async (req, res, next) => {
  try {
    const { q, category, level, learningModel, sort = "newest", page = 1, limit = 12 } = req.query
    const filter = { status: "published" }
    if (category) filter.category = new RegExp(`^${escapeRegex(category)}$`, "i")
    if (level && ["beginner", "intermediate", "advanced"].includes(level)) filter.level = level
    if (learningModel && ["one_way", "mutual", "both"].includes(learningModel)) {
      filter.learningModel = learningModel === "both" ? "both" : { $in: [learningModel, "both"] }
    }
    if (q) {
      const safe = escapeRegex(q.trim())
      const matchingMentors = await User.find({
        $or: [
          { username: new RegExp(safe, "i") },
          { fullName: new RegExp(safe, "i") },
        ],
      }).select("_id")
      const mentorIds = matchingMentors.map((m) => m._id)
      filter.$or = [
        { title: new RegExp(safe, "i") },
        { shortDescription: new RegExp(safe, "i") },
        { category: new RegExp(safe, "i") },
        ...(mentorIds.length ? [{ mentor: { $in: mentorIds } }] : []),
      ]
    }

    const sortMap = {
      newest: { publishedAt: -1, createdAt: -1 },
      popular: { enrolledCount: -1, createdAt: -1 },
      rating: { averageRating: -1, ratingCount: -1, createdAt: -1 },
    }
    const pageNum = Math.max(1, parseInt(page, 10) || 1)
    const limitNum = Math.min(48, Math.max(1, parseInt(limit, 10) || 12))

    const [courses, total] = await Promise.all([
      Course.find(filter)
        .populate("mentor", "username fullName avatar bio location isVerified")
        .populate("skill", "title category level verificationStatus verifiedLevel")
        .sort(sortMap[sort] || sortMap.newest)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Course.countDocuments(filter),
    ])

    res.status(200).json({
      success: true,
      courses,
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

export const getPublicCourseById = async (req, res, next) => {
  try {
    const course = await Course.findOne({ _id: req.params.id, status: "published" })
      .populate("mentor", "username fullName avatar bio location timezone education experience achievements skillsAttained isVerified createdAt")
      .populate("skill", "title category level verificationStatus verifiedLevel demoVideo")

    if (!course) {
      res.status(404)
      throw new Error("Course not found")
    }

    const mentorSkills = await Skill.find({
      user: course.mentor._id,
      type: "teach",
      verificationStatus: "verified",
    }).select("title category level verifiedLevel codeTest.lastScore")

    res.status(200).json({
      success: true,
      course,
      mentorVerifiedSkills: mentorSkills,
    })
  } catch (error) {
    next(error)
  }
}
