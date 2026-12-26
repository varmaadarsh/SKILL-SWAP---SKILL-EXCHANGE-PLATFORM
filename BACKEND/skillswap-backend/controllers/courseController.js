import Course from "../models/Course.js"
import Skill from "../models/Skill.js"
import User from "../models/User.js"
import Enrollment from "../models/Enrollment.js"
import LiveClass from "../models/LiveClass.js"
import Assignment from "../models/Assignment.js"
import Material from "../models/Material.js"
import Review from "../models/Review.js"
import notify from "../utils/notify.js"
import { escapeRegex, isSafeHttpUrl } from "../utils/validators.js"

const raise = (res, status, message) => {
  res.status(status)
  throw new Error(message)
}

const isSkillApproved = (skill) =>
  skill && (skill.approvalState === "approved" || skill.verificationStatus === "verified")

const cleanModules = (modules) => {
  if (!Array.isArray(modules)) return []
  return modules
    .filter((m) => m && m.title?.trim())
    .map((m, mi) => ({
      ...(m._id ? { _id: m._id } : {}),
      title: m.title.trim(),
      description: (m.description || "").trim(),
      learningOutcomes: Array.isArray(m.learningOutcomes) ? m.learningOutcomes.filter(Boolean).map((x) => x.trim()) : [],
      plannedClasses: Math.max(1, Number(m.plannedClasses) || 1),
      estimatedDurationMinutes: Math.max(10, Number(m.estimatedDurationMinutes) || 60),
      durationDays: Math.max(1, Number(m.durationDays) || 7),
      order: Number.isFinite(Number(m.order)) ? Number(m.order) : mi,
      topics: Array.isArray(m.topics)
        ? m.topics
            .filter((t) => t && t.title?.trim())
            .map((t, ti) => ({
              ...(t._id ? { _id: t._id } : {}),
              title: t.title.trim(),
              description: (t.description || "").trim(),
              durationMinutes: Math.max(5, Number(t.durationMinutes) || 45),
              order: Number.isFinite(Number(t.order)) ? Number(t.order) : ti,
            }))
        : [],
    }))
}

export const createCourse = async (req, res, next) => {
  try {
    const {
      skillId,
      title,
      shortDescription = "",
      description = "",
      category,
      level = "beginner",
      thumbnail = "",
      prerequisites = [],
      objectives = [],
      outcomes = [],
      skillsGained = [],
      learningModel = "both",
      exchangeExpectation = "",
      durationWeeks = 4,
      plannedLiveClasses = 4,
      classDurationMinutes = 60,
      expectedSchedule = "",
      teachingMethod = "Live 1:1 sessions & hands-on practice",
      modules = [],
      classPlan = [],
      completionRules = {},
      status = "draft",
    } = req.body

    if (!skillId || !title?.trim()) {
      raise(res, 400, "An approved skill and course title are required")
    }
    if (thumbnail && !isSafeHttpUrl(thumbnail, { allowRelativeUploads: true })) {
      raise(res, 400, "Thumbnail must be a valid http:// or https:// URL")
    }

    const skill = await Skill.findById(skillId)
    if (!skill) raise(res, 404, "Skill not found")
    if (skill.user.toString() !== req.user._id.toString()) {
      raise(res, 403, "You can only create courses for your own skills")
    }
    if (status === "published" && !isSkillApproved(skill)) {
      raise(res, 403, `Skill "${skill.title}" must be verified and approved by an admin before publishing a course`)
    }

    const safeStatus = status === "published" ? "published" : "draft"

    const course = await Course.create({
      mentor: req.user._id,
      skill: skill._id,
      title: title.trim(),
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      category: (category || skill.category || "General").trim(),
      level,
      thumbnail: thumbnail.trim(),
      prerequisites: Array.isArray(prerequisites) ? prerequisites.filter(Boolean) : [],
      objectives: Array.isArray(objectives) ? objectives.filter(Boolean) : [],
      outcomes: Array.isArray(outcomes) ? outcomes.filter(Boolean) : [],
      skillsGained: Array.isArray(skillsGained) ? skillsGained.filter(Boolean) : [],
      learningModel: ["one_way", "mutual", "both"].includes(learningModel) ? learningModel : "both",
      exchangeExpectation: exchangeExpectation.trim(),
      durationWeeks: Math.max(1, Number(durationWeeks) || 4),
      plannedLiveClasses: Math.max(1, Number(plannedLiveClasses) || 4),
      classDurationMinutes: Math.max(15, Number(classDurationMinutes) || 60),
      expectedSchedule: expectedSchedule.trim(),
      teachingMethod: teachingMethod.trim(),
      modules: cleanModules(modules),
      classPlan: Array.isArray(classPlan) ? classPlan.filter((c) => c?.topic?.trim()) : [],
      completionRules: {
        requireAllAssignments: Boolean(completionRules.requireAllAssignments),
        requireAllModules: completionRules.requireAllModules !== false,
      },
      status: safeStatus,
      publishedAt: safeStatus === "published" ? new Date() : null,
    })

    res.status(201).json({ success: true, course })
  } catch (error) {
    next(error)
  }
}

export const getMyCourses = async (req, res, next) => {
  try {
    const { status } = req.query
    const filter = { mentor: req.user._id }
    if (status && status !== "all") filter.status = status
    const courses = await Course.find(filter)
      .populate("skill", "title category level approvalState verificationStatus verifiedLevel")
      .sort({ updatedAt: -1 })
    res.status(200).json({ success: true, courses })
  } catch (error) {
    next(error)
  }
}

export const updateCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id).populate("skill")
    if (!course) raise(res, 404, "Course not found")
    if (course.mentor.toString() !== req.user._id.toString()) {
      raise(res, 403, "You can only edit your own courses")
    }

    const wasPublished = course.status === "published"
    const nextStatus = req.body.status
    if (nextStatus === "published" && !isSkillApproved(course.skill)) {
      raise(res, 403, `Skill "${course.skill?.title}" must be approved by an admin before publishing`)
    }

    const fields = [
      "title", "shortDescription", "description", "category", "level",
      "thumbnail", "prerequisites", "objectives", "outcomes", "skillsGained",
      "learningModel", "exchangeExpectation", "durationWeeks", "plannedLiveClasses",
      "classDurationMinutes", "expectedSchedule", "teachingMethod", "completionRules",
    ]
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        if (f === "thumbnail" && req.body[f] && !isSafeHttpUrl(req.body[f], { allowRelativeUploads: true })) {
          raise(res, 400, "Thumbnail must be a valid http:// or https:// URL")
        }
        course[f] = req.body[f]
      }
    }
    if (Array.isArray(req.body.modules)) course.modules = cleanModules(req.body.modules)
    if (Array.isArray(req.body.classPlan)) course.classPlan = req.body.classPlan.filter((c) => c?.topic?.trim())
    if (nextStatus && ["draft", "published", "unpublished", "archived"].includes(nextStatus)) {
      if (course.status === "suspended" && nextStatus === "published") {
        raise(res, 403, "This course is suspended by an administrator and cannot be republished")
      }
      course.status = nextStatus
      if (nextStatus === "published" && !course.publishedAt) course.publishedAt = new Date()
    }

    if (wasPublished) {
      course.version = (course.version || 1) + 1
    }
    await course.save()

    // Notify enrolled learners if a published course had material updates
    if (wasPublished && (req.body.modules || req.body.description || req.body.notifyLearners)) {
      const enrollments = await Enrollment.find({ course: course._id, status: "active" }).select("learner")
      await Promise.all(
        enrollments.map((en) =>
          notify({
            user: en.learner,
            type: "course_update",
            title: `Course updated: ${course.title}`,
            message: `Your mentor updated the course roadmap or details (v${course.version}).`,
            link: `/learner/enrolled/${course._id}`,
            relatedCourse: course._id,
          })
        )
      )
    }

    res.status(200).json({ success: true, course })
  } catch (error) {
    next(error)
  }
}

export const deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id)
    if (!course) raise(res, 404, "Course not found")
    if (course.mentor.toString() !== req.user._id.toString()) {
      raise(res, 403, "You can only delete your own courses")
    }
    const enrolled = await Enrollment.countDocuments({ course: course._id, status: { $in: ["active", "completed"] } })
    if (enrolled > 0) {
      course.status = "archived"
      await course.save()
      return res.status(200).json({ success: true, message: "Course archived to preserve existing learner enrollments." })
    }
    await course.deleteOne()
    res.status(200).json({ success: true, message: "Course deleted" })
  } catch (error) {
    next(error)
  }
}

export const browseCourses = async (req, res, next) => {
  try {
    const { q, category, level, learningModel, minRating, maxWeeks, sort = "newest", page = 1, limit = 12 } = req.query
    const filter = { status: "published" }
    if (category) filter.category = new RegExp(`^${escapeRegex(category)}$`, "i")
    if (level && ["beginner", "intermediate", "advanced"].includes(level)) filter.level = level
    if (learningModel && ["one_way", "mutual", "both"].includes(learningModel)) {
      filter.learningModel = learningModel === "both" ? "both" : { $in: [learningModel, "both"] }
    }
    if (minRating) filter.averageRating = { $gte: Number(minRating) }
    if (maxWeeks) filter.durationWeeks = { $lte: Number(maxWeeks) }
    if (q) {
      const safe = escapeRegex(q.trim())
      const matchingMentors = await User.find({
        $or: [{ username: new RegExp(safe, "i") }, { fullName: new RegExp(safe, "i") }],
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
        .populate("skill", "title category level verificationStatus approvalState verifiedLevel")
        .sort(sortMap[sort] || sortMap.newest)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Course.countDocuments(filter),
    ])

    res.status(200).json({
      success: true,
      courses,
      pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) || 1 },
    })
  } catch (error) {
    next(error)
  }
}

export const getCourseDetail = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate("mentor", "username fullName avatar bio location timezone education experience achievements skillsAttained isVerified createdAt")
      .populate("skill", "title category level approvalState verificationStatus verifiedLevel demoVideo codeTest.lastScore")

    if (!course) raise(res, 404, "Course not found")

    const isOwner = course.mentor._id.toString() === req.user._id.toString()
    const isAdmin = req.user.role === "admin"
    if (course.status !== "published" && !isOwner && !isAdmin) {
      raise(res, 403, "This course is not publicly available")
    }

    // Track recently viewed for learners
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { recentlyViewedCourses: { course: course._id } },
    })
    await User.findByIdAndUpdate(req.user._id, {
      $push: {
        recentlyViewedCourses: {
          $each: [{ course: course._id, viewedAt: new Date() }],
          $position: 0,
          $slice: 10,
        },
      },
    })

    const [mentorVerifiedSkills, reviews, enrollment, assignmentsCount, classesCount, materialsCount] = await Promise.all([
      Skill.find({
        user: course.mentor._id,
        type: "teach",
        $or: [{ approvalState: "approved" }, { verificationStatus: "verified" }],
      }).select("title category level verifiedLevel codeTest.lastScore"),
      Review.find({ course: course._id })
        .populate("learner", "username fullName avatar")
        .sort({ createdAt: -1 })
        .limit(20),
      Enrollment.findOne({ course: course._id, learner: req.user._id }),
      Assignment.countDocuments({ course: course._id }),
      LiveClass.countDocuments({ course: course._id }),
      Material.countDocuments({ course: course._id }),
    ])

    // Only expose demo video URL if mentor opted to make it public (or viewer is owner/admin)
    const courseObj = course.toObject()
    if (courseObj.skill?.demoVideo && !courseObj.skill.demoVideo.isPublic && !isOwner && !isAdmin) {
      courseObj.skill.demoVideo = { isPublic: false, url: "" }
    }

    res.status(200).json({
      success: true,
      course: courseObj,
      mentorVerifiedSkills,
      reviews,
      enrollment,
      counts: { assignmentsCount, classesCount, materialsCount },
    })
  } catch (error) {
    next(error)
  }
}
