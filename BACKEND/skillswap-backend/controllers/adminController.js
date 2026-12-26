import User from "../models/User.js"
import Skill from "../models/Skill.js"
import Course from "../models/Course.js"
import Enrollment from "../models/Enrollment.js"
import Report from "../models/Report.js"
import Category from "../models/Category.js"
import Announcement from "../models/Announcement.js"
import AuditLog from "../models/AuditLog.js"
import AssignmentSubmission from "../models/AssignmentSubmission.js"
import notify from "../utils/notify.js"
import { logAudit } from "../utils/auditLog.js"
import { escapeRegex } from "../utils/validators.js"

const raise = (res, status, message) => {
  res.status(status)
  throw new Error(message)
}

// ── Overview & Analytics ─────────────────────────────────────────────────────
export const getAdminOverview = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalLearners,
      totalMentors,
      approvedSkills,
      pendingVerifications,
      totalCourses,
      publishedCourses,
      totalEnrollments,
      completedEnrollments,
      openReports,
      recentUsers,
      recentReports,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "learner" }),
      User.countDocuments({ role: "mentor" }),
      Skill.countDocuments({ type: "teach", $or: [{ approvalState: "approved" }, { verificationStatus: "verified" }] }),
      Skill.countDocuments({ type: "teach", $or: [{ approvalState: "pending" }, { verificationStatus: "pending" }] }),
      Course.countDocuments(),
      Course.countDocuments({ status: "published" }),
      Enrollment.countDocuments(),
      Enrollment.countDocuments({ status: "completed" }),
      Report.countDocuments({ status: { $in: ["open", "investigating"] } }),
      User.find().sort({ createdAt: -1 }).limit(6).select("username fullName email role accountStatus createdAt"),
      Report.find().sort({ createdAt: -1 }).limit(5).populate("reporter", "username fullName"),
    ])

    // 6-month registration trend (real DB aggregation)
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5)
    sixMonthsAgo.setDate(1)
    sixMonthsAgo.setHours(0, 0, 0, 0)

    const [regTrend, enrollmentTrend, skillBreakdown, assignmentCount] = await Promise.all([
      User.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
      ]),
      Enrollment.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
      ]),
      Skill.aggregate([
        { $match: { type: "teach" } },
        { $group: { _id: "$approvalState", count: { $sum: 1 } } },
      ]),
      AssignmentSubmission.countDocuments(),
    ])

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    const formatTrend = (rows) =>
      rows.map((r) => ({ label: `${monthNames[r._id.month - 1]} ${String(r._id.year).slice(-2)}`, count: r.count }))

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalLearners,
        totalMentors,
        approvedSkills,
        pendingVerifications,
        totalCourses,
        publishedCourses,
        totalEnrollments,
        completedEnrollments,
        openReports,
        totalSubmissions: assignmentCount,
      },
      charts: {
        registrations: formatTrend(regTrend),
        enrollments: formatTrend(enrollmentTrend),
        skillVerification: skillBreakdown.map((s) => ({ status: s._id || "draft", count: s.count })),
      },
      recentUsers,
      recentReports,
    })
  } catch (error) {
    next(error)
  }
}

// ── User Management ──────────────────────────────────────────────────────────
export const listUsers = async (req, res, next) => {
  try {
    const { q, role, status, page = 1, limit = 20 } = req.query
    const filter = {}
    if (role && ["learner", "mentor", "admin"].includes(role)) filter.role = role
    if (status && ["active", "suspended"].includes(status)) filter.accountStatus = status
    if (q) {
      const safe = escapeRegex(q.trim())
      filter.$or = [
        { username: new RegExp(safe, "i") },
        { fullName: new RegExp(safe, "i") },
        { email: new RegExp(safe, "i") },
      ]
    }
    const pageNum = Math.max(1, parseInt(page, 10) || 1)
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20))

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .select("username fullName email role accountStatus suspendedReason isVerified avatar createdAt"),
      User.countDocuments(filter),
    ])

    res.status(200).json({
      success: true,
      users,
      pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) || 1 },
    })
  } catch (error) {
    next(error)
  }
}

export const updateUserStatus = async (req, res, next) => {
  try {
    const { accountStatus, reason = "" } = req.body
    if (!["active", "suspended"].includes(accountStatus)) {
      raise(res, 400, "accountStatus must be 'active' or 'suspended'")
    }
    if (req.params.id === req.user._id.toString() && accountStatus === "suspended") {
      raise(res, 400, "You cannot suspend your own admin account")
    }

    const user = await User.findById(req.params.id)
    if (!user) raise(res, 404, "User not found")

    user.accountStatus = accountStatus
    user.suspendedReason = accountStatus === "suspended" ? String(reason).trim() : ""
    user.suspendedAt = accountStatus === "suspended" ? new Date() : null
    if (accountStatus === "suspended") {
      user.tokenVersion = (user.tokenVersion || 0) + 1 // Immediately revoke active sessions
    }
    await user.save()

    await logAudit({
      actor: req.user._id,
      action: accountStatus === "suspended" ? "user.suspend" : "user.reactivate",
      targetType: "User",
      targetId: user._id,
      summary: `${accountStatus === "suspended" ? "Suspended" : "Reactivated"} user ${user.email}`,
      meta: { reason: user.suspendedReason },
      req,
    })

    res.status(200).json({ success: true, user: user.toSafeObject() })
  } catch (error) {
    next(error)
  }
}

// ── Mentor Skill Verification Queue ──────────────────────────────────────────
export const listVerificationRequests = async (req, res, next) => {
  try {
    const { state } = req.query
    const filter = { type: "teach" }
    if (state && ["pending", "approved", "rejected", "needs_info", "draft"].includes(state)) {
      filter.approvalState = state
    } else {
      filter.$or = [{ approvalState: { $in: ["pending", "needs_info"] } }, { verificationStatus: "pending" }]
    }

    const skills = await Skill.find(filter)
      .populate("user", "username fullName email avatar location experience education")
      .populate("adminReviews.reviewer", "username fullName")
      .sort({ verificationSubmittedAt: -1, updatedAt: -1 })

    res.status(200).json({ success: true, requests: skills })
  } catch (error) {
    next(error)
  }
}

export const decideSkillVerification = async (req, res, next) => {
  try {
    const { decision, approvedLevel, comment = "" } = req.body
    if (!["approve", "reject", "needs_info"].includes(decision)) {
      raise(res, 400, "decision must be 'approve', 'reject', or 'needs_info'")
    }

    const skill = await Skill.findById(req.params.id).populate("user", "username fullName email")
    if (!skill) raise(res, 404, "Skill verification request not found")

    const finalLevel = ["beginner", "intermediate", "advanced"].includes(approvedLevel)
      ? approvedLevel
      : skill.level

    skill.adminReviews.push({
      reviewer: req.user._id,
      decision,
      approvedLevel: decision === "approve" ? finalLevel : null,
      comment: String(comment).trim(),
      reviewedAt: new Date(),
    })

    if (decision === "approve") {
      skill.approvalState = "approved"
      skill.verificationStatus = "verified"
      skill.verifiedLevel = finalLevel
      skill.cooldownUntil = null
    } else if (decision === "reject") {
      skill.approvalState = "rejected"
      skill.verificationStatus = "rejected"
      skill.verifiedLevel = null
    } else {
      skill.approvalState = "needs_info"
      skill.verificationStatus = "pending"
    }

    await skill.save()

    // Keep mentor User.isVerified synchronized with having at least one approved teach skill
    const hasApprovedSkill = await Skill.exists({
      user: skill.user._id,
      type: "teach",
      $or: [{ approvalState: "approved" }, { verificationStatus: "verified" }],
    })
    await User.findByIdAndUpdate(skill.user._id, { isVerified: Boolean(hasApprovedSkill) })

    await notify({
      user: skill.user._id,
      type: "verification_update",
      title:
        decision === "approve"
          ? `Skill approved: ${skill.title}`
          : decision === "reject"
          ? `Verification rejected: ${skill.title}`
          : `More info requested: ${skill.title}`,
      message: comment
        ? `Admin comment: "${String(comment).trim()}"`
        : decision === "approve"
        ? `You can now create and publish courses for ${skill.title} (${finalLevel}).`
        : "Please review your skill verification details in Mentor Hub.",
      link: "/mentor/skills",
    })

    await logAudit({
      actor: req.user._id,
      action: `skill.${decision}`,
      targetType: "Skill",
      targetId: skill._id,
      summary: `${decision} skill "${skill.title}" for ${skill.user.email}`,
      meta: { approvedLevel: decision === "approve" ? finalLevel : null, comment },
      req,
    })

    res.status(200).json({ success: true, skill })
  } catch (error) {
    next(error)
  }
}

// ── Course Moderation & Categories ───────────────────────────────────────────
export const listAdminCourses = async (req, res, next) => {
  try {
    const { q, status } = req.query
    const filter = {}
    if (status) filter.status = status
    if (q) {
      const safe = escapeRegex(q.trim())
      filter.$or = [{ title: new RegExp(safe, "i") }, { category: new RegExp(safe, "i") }]
    }
    const courses = await Course.find(filter)
      .populate("mentor", "username fullName email")
      .populate("skill", "title approvalState verificationStatus")
      .sort({ createdAt: -1 })
      .limit(100)
    res.status(200).json({ success: true, courses })
  } catch (error) {
    next(error)
  }
}

export const moderateCourse = async (req, res, next) => {
  try {
    const { status, reason = "" } = req.body
    if (!["published", "unpublished", "suspended", "archived"].includes(status)) {
      raise(res, 400, "Invalid course status")
    }
    const course = await Course.findById(req.params.id)
    if (!course) raise(res, 404, "Course not found")

    course.status = status
    course.suspensionReason = status === "suspended" ? String(reason).trim() : ""
    await course.save()

    await notify({
      user: course.mentor,
      type: "course_update",
      title: `Course ${status}: ${course.title}`,
      message: reason ? `Admin note: "${String(reason).trim()}"` : `Your course status was updated to ${status}.`,
      link: "/mentor/courses",
      relatedCourse: course._id,
    })

    await logAudit({
      actor: req.user._id,
      action: `course.${status}`,
      targetType: "Course",
      targetId: course._id,
      summary: `Set course "${course.title}" status to ${status}`,
      meta: { reason },
      req,
    })

    res.status(200).json({ success: true, course })
  } catch (error) {
    next(error)
  }
}

export const listCategories = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 })
    res.status(200).json({ success: true, categories })
  } catch (error) {
    next(error)
  }
}

export const createCategory = async (req, res, next) => {
  try {
    const { name, description = "" } = req.body
    if (!name?.trim()) raise(res, 400, "Category name is required")
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
    const category = await Category.create({ name: name.trim(), slug, description: description.trim() })
    await logAudit({
      actor: req.user._id,
      action: "category.create",
      targetType: "Category",
      targetId: category._id,
      summary: `Created category "${category.name}"`,
      req,
    })
    res.status(201).json({ success: true, category })
  } catch (error) {
    next(error)
  }
}

export const deleteCategory = async (req, res, next) => {
  try {
    const cat = await Category.findByIdAndDelete(req.params.id)
    if (!cat) raise(res, 404, "Category not found")
    res.status(200).json({ success: true, message: "Category removed" })
  } catch (error) {
    next(error)
  }
}

// ── Reports & Complaints ─────────────────────────────────────────────────────
export const listReports = async (req, res, next) => {
  try {
    const { status } = req.query
    const filter = status ? { status } : {}
    const reports = await Report.find(filter)
      .populate("reporter", "username fullName email role")
      .populate("resolvedBy", "username fullName")
      .sort({ createdAt: -1 })
    res.status(200).json({ success: true, reports })
  } catch (error) {
    next(error)
  }
}

export const resolveReport = async (req, res, next) => {
  try {
    const { status, adminNotes = "" } = req.body
    if (!["investigating", "resolved", "dismissed"].includes(status)) {
      raise(res, 400, "Invalid report status")
    }
    const report = await Report.findById(req.params.id)
    if (!report) raise(res, 404, "Report not found")

    report.status = status
    report.adminNotes = String(adminNotes).trim()
    if (status === "resolved" || status === "dismissed") {
      report.resolvedBy = req.user._id
      report.resolvedAt = new Date()
    }
    await report.save()

    await notify({
      user: report.reporter,
      type: "report_update",
      title: `Report ${status}`,
      message: adminNotes ? `Update: "${String(adminNotes).trim()}"` : `Your report status is now ${status}.`,
      link: "/learner/notifications",
    })

    await logAudit({
      actor: req.user._id,
      action: `report.${status}`,
      targetType: "Report",
      targetId: report._id,
      summary: `Updated report status to ${status}`,
      req,
    })

    res.status(200).json({ success: true, report })
  } catch (error) {
    next(error)
  }
}

// ── Announcements & Audit Logs ───────────────────────────────────────────────
export const listAnnouncements = async (req, res, next) => {
  try {
    const announcements = await Announcement.find()
      .populate("createdBy", "username fullName")
      .sort({ createdAt: -1 })
    res.status(200).json({ success: true, announcements })
  } catch (error) {
    next(error)
  }
}

export const createAnnouncement = async (req, res, next) => {
  try {
    const { title, message, audience = "all", priority = "info" } = req.body
    if (!title?.trim() || !message?.trim()) raise(res, 400, "Title and message are required")

    const announcement = await Announcement.create({
      title: title.trim(),
      message: message.trim(),
      audience,
      priority,
      createdBy: req.user._id,
    })

    // Fan-out in-app notifications to matching users
    const userFilter = { accountStatus: "active" }
    if (audience === "learners") userFilter.role = "learner"
    if (audience === "mentors") userFilter.role = "mentor"
    const recipients = await User.find(userFilter).select("_id")
    await Promise.all(
      recipients.map((r) =>
        notify({
          user: r._id,
          type: "announcement",
          title: announcement.title,
          message: announcement.message.slice(0, 350),
          link: "/",
        })
      )
    )

    await logAudit({
      actor: req.user._id,
      action: "announcement.create",
      targetType: "Announcement",
      targetId: announcement._id,
      summary: `Published announcement "${announcement.title}" to ${audience}`,
      req,
    })

    res.status(201).json({ success: true, announcement, recipientCount: recipients.length })
  } catch (error) {
    next(error)
  }
}

export const listAuditLogs = async (req, res, next) => {
  try {
    const logs = await AuditLog.find()
      .populate("actor", "username fullName email role")
      .sort({ createdAt: -1 })
      .limit(200)
    res.status(200).json({ success: true, logs })
  } catch (error) {
    next(error)
  }
}
