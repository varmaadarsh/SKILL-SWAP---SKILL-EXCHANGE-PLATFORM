import crypto from "crypto"
import PDFDocument from "pdfkit"
import QRCode from "qrcode"
import Certificate from "../models/Certificate.js"
import Enrollment from "../models/Enrollment.js"
import Course from "../models/Course.js"
import Assignment from "../models/Assignment.js"
import AssignmentSubmission from "../models/AssignmentSubmission.js"
import Attendance from "../models/Attendance.js"
import LiveClass from "../models/LiveClass.js"
import Review from "../models/Review.js"
import Report from "../models/Report.js"
import Announcement from "../models/Announcement.js"
import Skill from "../models/Skill.js"
import notify from "../utils/notify.js"

const raise = (res, status, message) => {
  res.status(status)
  throw new Error(message)
}

// ── Certificates ─────────────────────────────────────────────────────────────
export const checkAndIssueCertificate = async (req, res, next) => {
  try {
    const { courseId } = req.params
    const enrollment = await Enrollment.findOne({ course: courseId, learner: req.user._id })
      .populate("learner", "username fullName")
      .populate("mentor", "username fullName")
      .populate("course", "title completionRules modules")
    if (!enrollment) raise(res, 404, "Enrollment not found")

    const existing = await Certificate.findOne({ enrollment: enrollment._id })
    if (existing) {
      return res.status(200).json({ success: true, certificate: existing, alreadyIssued: true })
    }

    const rules = enrollment.course.completionRules || {}
    const reasons = []

    if (rules.requireAllModules !== false && (enrollment.course.modules?.length || 0) > 0) {
      const totalTopics = enrollment.course.modules.reduce((sum, m) => sum + (m.topics?.length || 0), 0)
      if (totalTopics > 0 && (enrollment.progressPct || 0) < 100) {
        reasons.push(`Complete all course roadmap topics (currently ${enrollment.progressPct || 0}%)`)
      }
    }

    if (rules.requireAllAssignments) {
      const reqAssignments = await Assignment.find({ course: courseId, isRequired: true }).select("_id title")
      for (const a of reqAssignments) {
        const approved = await AssignmentSubmission.exists({
          assignment: a._id,
          learner: req.user._id,
          status: "approved",
        })
        if (!approved) reasons.push(`Get assignment "${a.title}" approved`)
      }
    }

    if (reasons.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Course completion requirements are not yet satisfied.",
        missingRequirements: reasons,
      })
    }

    const code = `SS-${new Date().getFullYear()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`
    const certificate = await Certificate.create({
      certificateCode: code,
      learner: enrollment.learner._id,
      mentor: enrollment.mentor._id,
      course: enrollment.course._id,
      enrollment: enrollment._id,
      learnerName: enrollment.learner.fullName || enrollment.learner.username,
      mentorName: enrollment.mentor.fullName || enrollment.mentor.username,
      courseTitle: enrollment.course.title,
      issuedAt: new Date(),
    })

    enrollment.status = "completed"
    enrollment.completedAt = new Date()
    await enrollment.save()

    await notify({
      user: enrollment.learner._id,
      type: "certificate_issued",
      title: `Certificate earned: ${enrollment.course.title}`,
      message: `Congratulations! Your certificate ID is ${certificate.certificateCode}.`,
      link: "/learner/certificates",
      relatedCourse: enrollment.course._id,
    })

    res.status(201).json({ success: true, certificate })
  } catch (error) {
    next(error)
  }
}

export const getMyCertificates = async (req, res, next) => {
  try {
    const certificates = await Certificate.find({ learner: req.user._id }).sort({ issuedAt: -1 })
    res.status(200).json({ success: true, certificates })
  } catch (error) {
    next(error)
  }
}

export const verifyCertificatePublic = async (req, res, next) => {
  try {
    const code = String(req.params.code || "").trim().toUpperCase()
    const certificate = await Certificate.findOne({ certificateCode: code })
    if (!certificate) raise(res, 404, "Certificate not found or invalid ID")
    res.status(200).json({ success: true, valid: true, certificate })
  } catch (error) {
    next(error)
  }
}

export const downloadCertificatePdf = async (req, res, next) => {
  try {
    const code = String(req.params.code || "").trim().toUpperCase()
    const cert = await Certificate.findOne({ certificateCode: code })
    if (!cert) raise(res, 404, "Certificate not found")

    const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim().replace(/\/+$/, "")
    const verifyUrl = `${clientUrl}/verify-certificate/${cert.certificateCode}`
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, { width: 120, margin: 1 })
    const qrBuffer = Buffer.from(qrDataUrl.split(",")[1], "base64")

    res.setHeader("Content-Type", "application/pdf")
    res.setHeader("Content-Disposition", `attachment; filename="SkillSwap-${cert.certificateCode}.pdf"`)

    const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 50 })
    doc.pipe(res)

    // Border styling matching Deep Teal + Coral palette
    doc.rect(20, 20, doc.page.width - 40, doc.page.height - 40).lineWidth(4).strokeColor("#0B3D3D").stroke()
    doc.rect(30, 30, doc.page.width - 60, doc.page.height - 60).lineWidth(1).strokeColor("#FF6B4A").stroke()

    doc.fillColor("#0B3D3D").fontSize(16).text("SKILL SWAP", 0, 75, { align: "center" })
    doc.fillColor("#FF6B4A").fontSize(11).text("CERTIFICATE OF COMPLETION", 0, 100, { align: "center" })

    doc.fillColor("#5B7B76").fontSize(14).text("This certifies that", 0, 155, { align: "center" })
    doc.fillColor("#1B2521").fontSize(36).text(cert.learnerName, 0, 185, { align: "center" })

    doc.fillColor("#5B7B76").fontSize(14).text("has successfully completed the Skill Swap course", 0, 245, { align: "center" })
    doc.fillColor("#0B3D3D").fontSize(26).text(cert.courseTitle, 60, 275, { align: "center", width: doc.page.width - 120 })

    doc.fillColor("#5B7B76").fontSize(13).text(`Mentored by ${cert.mentorName}`, 0, 335, { align: "center" })
    doc.fillColor("#5B7B76").fontSize(12).text(`Issued on ${new Date(cert.issuedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`, 0, 360, { align: "center" })

    doc.image(qrBuffer, doc.page.width / 2 - 45, 400, { width: 90 })
    doc.fillColor("#5B7B76").fontSize(10).text(`Certificate ID: ${cert.certificateCode}`, 0, 500, { align: "center" })
    doc.fillColor("#5B7B76").fontSize(9).text(`Verify at: ${verifyUrl}`, 0, 516, { align: "center" })

    doc.end()
  } catch (error) {
    next(error)
  }
}

// ── Reviews & Feedback ───────────────────────────────────────────────────────
export const createReview = async (req, res, next) => {
  try {
    const { courseId, rating, comment = "", suggestions = "" } = req.body
    const numRating = Number(rating)
    if (!courseId || !Number.isFinite(numRating) || numRating < 1 || numRating > 5) {
      raise(res, 400, "courseId and rating (1-5) are required")
    }

    const enrollment = await Enrollment.findOne({ course: courseId, learner: req.user._id })
    if (!enrollment) raise(res, 403, "Only enrolled learners can review this course")

    const existing = await Review.findOne({ enrollment: enrollment._id, learner: req.user._id })
    if (existing) raise(res, 409, "You have already reviewed this course")

    const review = await Review.create({
      course: courseId,
      enrollment: enrollment._id,
      learner: req.user._id,
      mentor: enrollment.mentor,
      rating: numRating,
      comment: comment.trim(),
      suggestions: suggestions.trim(),
    })

    // Recompute Course average rating
    const agg = await Review.aggregate([
      { $match: { course: enrollment.course } },
      { $group: { _id: "$course", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ])
    if (agg[0]) {
      await Course.findByIdAndUpdate(courseId, {
        averageRating: Math.round(agg[0].avg * 10) / 10,
        ratingCount: agg[0].count,
      })
    }

    await notify({
      user: enrollment.mentor,
      type: "review_received",
      title: `New ${numRating}★ review`,
      message: `${req.user.fullName || req.user.username} reviewed your course.`,
      link: "/mentor/reviews",
      relatedCourse: courseId,
    })

    res.status(201).json({ success: true, review })
  } catch (error) {
    next(error)
  }
}

export const listReviews = async (req, res, next) => {
  try {
    const { role = "learner" } = req.query
    const filter = role === "mentor" ? { mentor: req.user._id } : { learner: req.user._id }
    const reviews = await Review.find(filter)
      .populate("course", "title category")
      .populate("learner", "username fullName avatar")
      .populate("mentor", "username fullName avatar")
      .sort({ createdAt: -1 })
    res.status(200).json({ success: true, reviews })
  } catch (error) {
    next(error)
  }
}

export const replyToReview = async (req, res, next) => {
  try {
    const { reply } = req.body
    if (!reply?.trim()) raise(res, 400, "Reply cannot be empty")
    const review = await Review.findById(req.params.id)
    if (!review) raise(res, 404, "Review not found")
    if (review.mentor.toString() !== req.user._id.toString()) {
      raise(res, 403, "Only the reviewed mentor can reply")
    }
    review.mentorReply = reply.trim()
    review.mentorRepliedAt = new Date()
    await review.save()
    res.status(200).json({ success: true, review })
  } catch (error) {
    next(error)
  }
}

// ── Reports & Announcements ──────────────────────────────────────────────────
export const createReport = async (req, res, next) => {
  try {
    const { targetType, targetId = null, reason, details } = req.body
    if (!targetType || !reason || !details?.trim()) {
      raise(res, 400, "targetType, reason, and details are required")
    }
    const report = await Report.create({
      reporter: req.user._id,
      targetType,
      targetId: targetId || null,
      reason,
      details: details.trim(),
    })
    res.status(201).json({ success: true, report })
  } catch (error) {
    next(error)
  }
}

export const listPublicAnnouncements = async (req, res, next) => {
  try {
    const role = req.user?.role || "learner"
    const audiences = role === "admin" ? ["all", "learners", "mentors"] : role === "mentor" ? ["all", "mentors"] : ["all", "learners"]
    const announcements = await Announcement.find({ isActive: true, audience: { $in: audiences } })
      .sort({ createdAt: -1 })
      .limit(10)
    res.status(200).json({ success: true, announcements })
  } catch (error) {
    next(error)
  }
}

// ── Learner Progress & Mentor Course Analytics ───────────────────────────────
export const getLearnerAnalytics = async (req, res, next) => {
  try {
    const uid = req.user._id
    const [enrollments, attendance, submissions, certificates] = await Promise.all([
      Enrollment.find({ learner: uid }).populate("course", "title category level modules durationWeeks"),
      Attendance.find({ learner: uid }),
      AssignmentSubmission.find({ learner: uid }).populate("assignment", "title maxMarks course"),
      Certificate.find({ learner: uid }),
    ])

    const activeCourses = enrollments.filter((e) => e.status === "active").length
    const completedCourses = enrollments.filter((e) => e.status === "completed").length
    const avgProgress = enrollments.length
      ? Math.round(enrollments.reduce((s, e) => s + (e.progressPct || 0), 0) / enrollments.length)
      : 0
    const classesAttended = attendance.filter((a) => a.status === "present" || a.status === "late").length
    const classesMissed = attendance.filter((a) => a.status === "absent").length

    const courseIds = enrollments.map((e) => e.course?._id).filter(Boolean)
    const [upcomingClasses, allAssignments] = await Promise.all([
      LiveClass.find({ learners: uid, status: { $in: ["upcoming", "ongoing"] } })
        .populate("course", "title")
        .populate("mentor", "username fullName")
        .sort({ scheduledDate: 1, startTime: 1 })
        .limit(5),
      Assignment.find({ course: { $in: courseIds } }).select("_id title course dueDate maxMarks"),
    ])

    const submittedAssignmentIds = new Set(submissions.map((s) => s.assignment?._id?.toString()).filter(Boolean))
    const pendingAssignments = allAssignments.filter((a) => !submittedAssignmentIds.has(a._id.toString())).length

    const scored = submissions.filter((s) => s.marksObtained !== null && s.assignment?.maxMarks)
    const avgScore = scored.length
      ? Math.round(scored.reduce((sum, s) => sum + (s.marksObtained / s.assignment.maxMarks) * 100, 0) / scored.length)
      : null

    const courseBreakdown = enrollments.map((e) => ({
      name: (e.course?.title || "Course").slice(0, 18),
      progress: e.progressPct || 0,
      status: e.status,
    }))

    const scoreChart = scored.slice(0, 8).map((s) => ({
      name: (s.assignment?.title || "Task").slice(0, 14),
      score: Math.round((s.marksObtained / s.assignment.maxMarks) * 100),
    }))

    res.status(200).json({
      success: true,
      summary: {
        totalEnrolled: enrollments.length,
        activeCourses,
        completedCourses,
        avgProgress,
        upcomingClassesCount: upcomingClasses.length,
        classesAttended,
        classesMissed,
        assignmentsSubmitted: submittedAssignmentIds.size,
        pendingAssignments,
        avgScore,
        certificatesCount: certificates.length,
      },
      courseBreakdown,
      scoreChart,
      attendanceChart: [
        { name: "Attended", value: classesAttended },
        { name: "Missed", value: classesMissed },
        { name: "Excused", value: attendance.filter((a) => a.status === "excused").length },
      ],
      upcomingClasses,
      recentEnrollments: enrollments.slice(0, 4),
    })
  } catch (error) {
    next(error)
  }
}

export const getMentorAnalytics = async (req, res, next) => {
  try {
    const uid = req.user._id
    const [skills, courses, enrollments, upcomingClasses, pendingEvalCount, reviews, attendance] = await Promise.all([
      Skill.find({ user: uid, type: "teach" }),
      Course.find({ mentor: uid }),
      Enrollment.find({ mentor: uid }),
      LiveClass.find({ mentor: uid, status: { $in: ["upcoming", "ongoing"] } })
        .populate("course", "title")
        .sort({ scheduledDate: 1, startTime: 1 })
        .limit(5),
      AssignmentSubmission.countDocuments({
        course: { $in: (await Course.find({ mentor: uid }).select("_id")).map((c) => c._id) },
        status: "submitted",
      }),
      Review.find({ mentor: uid }).populate("learner", "username fullName").populate("course", "title").sort({ createdAt: -1 }).limit(10),
      Attendance.find({ course: { $in: (await Course.find({ mentor: uid }).select("_id")).map((c) => c._id) } }),
    ])

    const verifiedSkills = skills.filter((s) => s.approvalState === "approved" || s.verificationStatus === "verified").length
    const publishedCourses = courses.filter((c) => c.status === "published").length
    const avgCompletion = enrollments.length
      ? Math.round(enrollments.reduce((s, e) => s + (e.progressPct || 0), 0) / enrollments.length)
      : 0
    const avgRating = reviews.length
      ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
      : null
    const attendanceRate = attendance.length
      ? Math.round((attendance.filter((a) => a.status === "present" || a.status === "late").length / attendance.length) * 100)
      : null

    const courseStats = courses.map((c) => ({
      name: c.title.slice(0, 18),
      learners: c.enrolledCount || 0,
      rating: c.averageRating || 0,
    }))

    res.status(200).json({
      success: true,
      summary: {
        verifiedSkills,
        totalSkills: skills.length,
        totalCourses: courses.length,
        publishedCourses,
        totalLearners: enrollments.length,
        activeLearners: enrollments.filter((e) => e.status === "active").length,
        upcomingClassesCount: upcomingClasses.length,
        pendingEvalCount,
        avgCompletion,
        attendanceRate,
        avgRating,
      },
      courseStats,
      upcomingClasses,
      recentReviews: reviews.slice(0, 5),
    })
  } catch (error) {
    next(error)
  }
}
