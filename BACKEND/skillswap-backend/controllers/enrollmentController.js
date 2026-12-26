import Course from "../models/Course.js"
import Enrollment from "../models/Enrollment.js"
import Booking from "../models/Booking.js"
import LiveClass from "../models/LiveClass.js"
import Assignment from "../models/Assignment.js"
import AssignmentSubmission from "../models/AssignmentSubmission.js"
import Material from "../models/Material.js"
import Attendance from "../models/Attendance.js"
import notify from "../utils/notify.js"

const raise = (res, status, message) => {
  res.status(status)
  throw new Error(message)
}

// ── Course Booking Requests (Mutual Exchange & One-Way Mentorship) ───────────
export const createCourseRequest = async (req, res, next) => {
  try {
    const { courseId, learningModel = "one_way", offeredSkill = "", learnerNote = "" } = req.body
    if (!courseId) raise(res, 400, "courseId is required")

    const course = await Course.findById(courseId)
    if (!course || course.status !== "published") raise(res, 404, "Published course not found")
    if (course.mentor.toString() === req.user._id.toString()) {
      raise(res, 400, "You cannot request enrollment in your own course")
    }

    if (course.learningModel === "one_way" && learningModel === "mutual") {
      raise(res, 400, "This course only accepts One-Way Mentorship requests")
    }
    if (course.learningModel === "mutual" && learningModel === "one_way") {
      raise(res, 400, "This course requires a Mutual Skill Exchange offer")
    }
    if (learningModel === "mutual" && !offeredSkill.trim()) {
      raise(res, 400, "Please specify the skill you can offer in return for Mutual Skill Exchange")
    }

    const existingEnrollment = await Enrollment.findOne({ course: course._id, learner: req.user._id })
    if (existingEnrollment && existingEnrollment.status !== "dropped") {
      raise(res, 409, "You are already enrolled in this course")
    }

    const existingPending = await Booking.findOne({
      course: course._id,
      learner: req.user._id,
      status: "pending",
    })
    if (existingPending) {
      raise(res, 409, "You already have a pending request for this course")
    }

    const request = await Booking.create({
      learner: req.user._id,
      mentor: course.mentor,
      skill: course.skill,
      course: course._id,
      learningModel: learningModel === "mutual" ? "mutual" : "one_way",
      offeredSkill: learningModel === "mutual" ? offeredSkill.trim() : "",
      learnerNote: learnerNote.trim(),
      status: "pending",
    })

    await notify({
      user: course.mentor,
      type: "booking_request",
      title: `New course request: ${course.title}`,
      message:
        learningModel === "mutual"
          ? `${req.user.fullName || req.user.username} proposed a Mutual Skill Exchange (offering ${offeredSkill.trim()}).`
          : `${req.user.fullName || req.user.username} requested One-Way Mentorship.`,
      link: "/mentor/requests",
      relatedCourse: course._id,
      relatedBooking: request._id,
    })

    res.status(201).json({ success: true, request })
  } catch (error) {
    next(error)
  }
}

export const getLearnerRequests = async (req, res, next) => {
  try {
    const { status } = req.query
    const filter = { learner: req.user._id, course: { $ne: null } }
    if (status && status !== "all") filter.status = status
    const requests = await Booking.find(filter)
      .populate("course", "title category level thumbnail durationWeeks learningModel")
      .populate("mentor", "username fullName avatar")
      .sort({ createdAt: -1 })
    res.status(200).json({ success: true, requests })
  } catch (error) {
    next(error)
  }
}

export const getMentorRequests = async (req, res, next) => {
  try {
    const { status } = req.query
    const filter = { mentor: req.user._id, course: { $ne: null } }
    if (status && status !== "all") filter.status = status
    const requests = await Booking.find(filter)
      .populate("course", "title category level thumbnail learningModel")
      .populate("learner", "username fullName avatar bio knownSkills skillsAttained location")
      .sort({ createdAt: -1 })
    res.status(200).json({ success: true, requests })
  } catch (error) {
    next(error)
  }
}

export const respondCourseRequest = async (req, res, next) => {
  try {
    const { action, message = "" } = req.body
    if (!["accept", "reject"].includes(action)) {
      raise(res, 400, "action must be 'accept' or 'reject'")
    }
    const booking = await Booking.findById(req.params.id).populate("course")
    if (!booking || !booking.course) raise(res, 404, "Course request not found")
    if (booking.mentor.toString() !== req.user._id.toString()) {
      raise(res, 403, "Only the course mentor can respond to this request")
    }
    if (booking.status !== "pending") {
      raise(res, 400, `Request is already ${booking.status}`)
    }

    booking.status = action === "accept" ? "accepted" : "declined"
    booking.mentorResponse = message.trim()
    await booking.save()

    let enrollment = null
    if (action === "accept") {
      const existing = await Enrollment.findOne({ course: booking.course._id, learner: booking.learner })
      if (!existing) {
        const expected = new Date()
        expected.setDate(expected.getDate() + (booking.course.durationWeeks || 4) * 7)
        enrollment = await Enrollment.create({
          course: booking.course._id,
          learner: booking.learner,
          mentor: booking.mentor,
          bookingRequest: booking._id,
          learningModel: booking.learningModel || "one_way",
          offeredSkill: booking.offeredSkill || "",
          status: "active",
          expectedCompletionDate: expected,
        })
        await Course.findByIdAndUpdate(booking.course._id, { $inc: { enrolledCount: 1 } })
      } else {
        enrollment = existing
      }
    }

    await notify({
      user: booking.learner,
      type: action === "accept" ? "booking_accepted" : "booking_declined",
      title:
        action === "accept"
          ? `Enrollment accepted: ${booking.course.title}`
          : `Request declined: ${booking.course.title}`,
      message:
        action === "accept"
          ? `You are now enrolled! Open My Enrolled Courses to start your roadmap.`
          : message
          ? `Mentor note: "${message.trim()}"`
          : `Your mentor declined this course request.`,
      link: action === "accept" ? `/learner/enrolled/${booking.course._id}` : "/learner/requests",
      relatedCourse: booking.course._id,
      relatedBooking: booking._id,
    })

    res.status(200).json({ success: true, request: booking, enrollment })
  } catch (error) {
    next(error)
  }
}

export const cancelCourseRequest = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
    if (!booking) raise(res, 404, "Request not found")
    if (booking.learner.toString() !== req.user._id.toString()) {
      raise(res, 403, "Only the requesting learner can cancel this request")
    }
    if (booking.status !== "pending") {
      raise(res, 400, "Only pending requests can be cancelled")
    }
    booking.status = "cancelled"
    await booking.save()
    res.status(200).json({ success: true, request: booking })
  } catch (error) {
    next(error)
  }
}

// ── Enrollments & Course Learning Workspace ──────────────────────────────────
export const getMyEnrollments = async (req, res, next) => {
  try {
    const enrollments = await Enrollment.find({ learner: req.user._id })
      .populate({
        path: "course",
        populate: { path: "mentor", select: "username fullName avatar isVerified" },
      })
      .sort({ updatedAt: -1 })

    const enriched = await Promise.all(
      enrollments.map(async (en) => {
        const nextClass = en.course
          ? await LiveClass.findOne({
              course: en.course._id,
              status: { $in: ["upcoming", "ongoing"] },
            }).sort({ scheduledDate: 1, startTime: 1 })
          : null
        return { ...en.toObject(), nextClass }
      })
    )

    res.status(200).json({ success: true, enrollments: enriched })
  } catch (error) {
    next(error)
  }
}

export const getCourseWorkspace = async (req, res, next) => {
  try {
    const courseId = req.params.courseId
    const course = await Course.findById(courseId)
      .populate("mentor", "username fullName avatar bio location education experience isVerified")
      .populate("skill", "title category level verifiedLevel")
    if (!course) raise(res, 404, "Course not found")

    const isMentor = course.mentor._id.toString() === req.user._id.toString()
    const enrollment = await Enrollment.findOne({ course: courseId, learner: req.user._id })
    if (!isMentor && !enrollment && req.user.role !== "admin") {
      raise(res, 403, "You must be enrolled in this course to access the learning workspace")
    }

    const [classes, assignments, materials, submissions, attendance] = await Promise.all([
      LiveClass.find({ course: courseId }).sort({ scheduledDate: 1, startTime: 1 }),
      Assignment.find({ course: courseId }).sort({ dueDate: 1, createdAt: -1 }),
      Material.find({ course: courseId }).sort({ createdAt: -1 }),
      enrollment
        ? AssignmentSubmission.find({ course: courseId, learner: req.user._id }).sort({ createdAt: -1 })
        : [],
      enrollment
        ? Attendance.find({ course: courseId, learner: req.user._id })
        : [],
    ])

    res.status(200).json({
      success: true,
      course,
      enrollment,
      isMentor,
      classes,
      assignments,
      materials,
      submissions,
      attendance,
    })
  } catch (error) {
    next(error)
  }
}

export const toggleTopicCompletion = async (req, res, next) => {
  try {
    const { courseId, topicId } = req.params
    const enrollment = await Enrollment.findOne({ course: courseId, learner: req.user._id })
    if (!enrollment) raise(res, 403, "You are not enrolled in this course")

    const course = await Course.findById(courseId)
    if (!course) raise(res, 404, "Course not found")

    const exists = (enrollment.completedTopics || []).some((id) => id.toString() === topicId)
    if (exists) {
      enrollment.completedTopics = enrollment.completedTopics.filter((id) => id.toString() !== topicId)
    } else {
      enrollment.completedTopics.push(topicId)
    }

    // Recompute module completion & overall progressPct
    const completedSet = new Set(enrollment.completedTopics.map((id) => id.toString()))
    let totalTopics = 0
    let doneTopics = 0
    const completedModules = []
    for (const mod of course.modules || []) {
      const modTopics = mod.topics || []
      totalTopics += modTopics.length
      const modDone = modTopics.filter((t) => completedSet.has(t._id.toString())).length
      doneTopics += modDone
      if (modTopics.length > 0 && modDone === modTopics.length) {
        completedModules.push(mod._id)
      }
    }
    enrollment.completedModules = completedModules
    enrollment.progressPct = totalTopics > 0 ? Math.round((doneTopics / totalTopics) * 100) : 0
    await enrollment.save()

    res.status(200).json({
      success: true,
      enrollment,
      progressPct: enrollment.progressPct,
    })
  } catch (error) {
    next(error)
  }
}

export const getMentorLearners = async (req, res, next) => {
  try {
    const enrollments = await Enrollment.find({ mentor: req.user._id })
      .populate("learner", "username fullName avatar bio location knownSkills")
      .populate("course", "title category modules")
      .sort({ createdAt: -1 })

    const enriched = await Promise.all(
      enrollments.map(async (en) => {
        const [attRows, subs] = await Promise.all([
          Attendance.find({ course: en.course?._id, learner: en.learner?._id }),
          AssignmentSubmission.find({ course: en.course?._id, learner: en.learner?._id }).sort({ createdAt: -1 }).limit(1),
        ])
        const present = attRows.filter((a) => a.status === "present" || a.status === "late").length
        const attendancePct = attRows.length > 0 ? Math.round((present / attRows.length) * 100) : null
        return {
          ...en.toObject(),
          attendancePct,
          latestSubmission: subs[0] || null,
        }
      })
    )

    res.status(200).json({ success: true, learners: enriched })
  } catch (error) {
    next(error)
  }
}
