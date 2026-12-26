import path from "path"
import fs from "fs"
import LiveClass from "../models/LiveClass.js"
import Course from "../models/Course.js"
import Enrollment from "../models/Enrollment.js"
import Attendance from "../models/Attendance.js"
import Material from "../models/Material.js"
import { saveUploadedFile } from "../config/storage.js"
import { isSafeHttpUrl } from "../utils/validators.js"
import notify from "../utils/notify.js"

const raise = (res, status, message) => {
  res.status(status)
  throw new Error(message)
}

const timeToMinutes = (hhmm) => {
  const [h, m] = String(hhmm).split(":").map(Number)
  return h * 60 + m
}

// ── Live Classes ─────────────────────────────────────────────────────────────
export const createLiveClass = async (req, res, next) => {
  try {
    const { courseId, moduleId = null, title, topic = "", description = "", scheduledDate, startTime, durationMinutes = 60, learnerIds = [] } = req.body
    if (!courseId || !title?.trim() || !scheduledDate || !startTime) {
      raise(res, 400, "courseId, title, scheduledDate, and startTime are required")
    }
    const course = await Course.findById(courseId)
    if (!course) raise(res, 404, "Course not found")
    if (course.mentor.toString() !== req.user._id.toString()) {
      raise(res, 403, "Only the course mentor can schedule classes")
    }

    const normDate = new Date(`${String(scheduledDate).slice(0, 10)}T00:00:00.000Z`)
    if (Number.isNaN(normDate.getTime())) raise(res, 400, "Invalid scheduledDate")
    const dur = Math.max(15, Math.min(300, Number(durationMinutes) || 60))

    // Prevent overlapping mentor classes on the same date
    const sameDay = await LiveClass.find({
      mentor: req.user._id,
      scheduledDate: normDate,
      status: { $in: ["upcoming", "ongoing"] },
    })
    const newStart = timeToMinutes(startTime)
    const newEnd = newStart + dur
    const overlaps = sameDay.some((c) => {
      const s = timeToMinutes(c.startTime)
      const e = s + (c.durationMinutes || 60)
      return newStart < e && newEnd > s
    })
    if (overlaps) raise(res, 409, "This time overlaps with another scheduled class")

    const enrolled = await Enrollment.find({ course: courseId, status: "active" }).select("learner")
    const enrolledIds = enrolled.map((e) => e.learner.toString())
    const targetLearners = Array.isArray(learnerIds) && learnerIds.length > 0
      ? learnerIds.filter((id) => enrolledIds.includes(String(id)))
      : enrolledIds

    const liveClass = await LiveClass.create({
      course: courseId,
      moduleId,
      mentor: req.user._id,
      learners: targetLearners,
      title: title.trim(),
      topic: topic.trim(),
      description: description.trim(),
      scheduledDate: normDate,
      startTime,
      durationMinutes: dur,
      status: "upcoming",
    })

    // Seed absent attendance records for expected learners
    await Promise.all(
      targetLearners.map((lid) =>
        Attendance.findOneAndUpdate(
          { liveClass: liveClass._id, learner: lid },
          { $setOnInsert: { course: courseId, status: "absent" } },
          { upsert: true, new: true }
        )
      )
    )

    await Promise.all(
      targetLearners.map((lid) =>
        notify({
          user: lid,
          type: "class_scheduled",
          title: `Live class scheduled: ${liveClass.title}`,
          message: `${course.title} on ${normDate.toISOString().slice(0, 10)} at ${startTime}.`,
          link: "/learner/classes",
          relatedCourse: courseId,
        })
      )
    )

    res.status(201).json({ success: true, liveClass })
  } catch (error) {
    next(error)
  }
}

export const listClasses = async (req, res, next) => {
  try {
    const { role = "learner", status } = req.query
    const filter = role === "mentor"
      ? { mentor: req.user._id }
      : { learners: req.user._id }
    if (status && ["upcoming", "ongoing", "completed", "missed", "cancelled"].includes(status)) {
      filter.status = status
    }

    const classes = await LiveClass.find(filter)
      .populate("course", "title category thumbnail")
      .populate("mentor", "username fullName avatar")
      .populate("learners", "username fullName avatar")
      .sort({ scheduledDate: 1, startTime: 1 })

    res.status(200).json({ success: true, classes })
  } catch (error) {
    next(error)
  }
}

export const getLiveClassById = async (req, res, next) => {
  try {
    const liveClass = await LiveClass.findById(req.params.id)
      .populate("course", "title category")
      .populate("mentor", "username fullName avatar")
      .populate("learners", "username fullName avatar")
    if (!liveClass) raise(res, 404, "Class not found")

    const uid = req.user._id.toString()
    const isMentor = liveClass.mentor._id.toString() === uid
    const isLearner = liveClass.learners.some((l) => l._id.toString() === uid)
    if (!isMentor && !isLearner && req.user.role !== "admin") {
      raise(res, 403, "You are not authorized for this live class")
    }

    res.status(200).json({ success: true, liveClass, isMentor })
  } catch (error) {
    next(error)
  }
}

export const updateLiveClass = async (req, res, next) => {
  try {
    const liveClass = await LiveClass.findById(req.params.id)
    if (!liveClass) raise(res, 404, "Class not found")
    if (liveClass.mentor.toString() !== req.user._id.toString()) {
      raise(res, 403, "Only the class mentor can update this class")
    }

    const { title, topic, description, scheduledDate, startTime, durationMinutes, status, recordingUrl, notes } = req.body
    const rescheduled = Boolean(scheduledDate || startTime)

    if (title) liveClass.title = title.trim()
    if (topic !== undefined) liveClass.topic = topic.trim()
    if (description !== undefined) liveClass.description = description.trim()
    if (scheduledDate) liveClass.scheduledDate = new Date(`${String(scheduledDate).slice(0, 10)}T00:00:00.000Z`)
    if (startTime) liveClass.startTime = startTime
    if (durationMinutes) liveClass.durationMinutes = Math.max(15, Math.min(300, Number(durationMinutes)))
    if (recordingUrl !== undefined) {
      if (recordingUrl && !isSafeHttpUrl(recordingUrl, { allowRelativeUploads: true })) {
        raise(res, 400, "Recording URL must be valid")
      }
      liveClass.recordingUrl = recordingUrl.trim()
    }
    if (notes !== undefined) liveClass.notes = String(notes)
    if (status && ["upcoming", "ongoing", "completed", "missed", "cancelled"].includes(status)) {
      liveClass.status = status
      if (status === "ongoing" && !liveClass.liveStartedAt) liveClass.liveStartedAt = new Date()
      if (status === "completed" && !liveClass.liveEndedAt) liveClass.liveEndedAt = new Date()
    }
    await liveClass.save()

    if (rescheduled || status === "cancelled" || status === "ongoing") {
      await Promise.all(
        liveClass.learners.map((lid) =>
          notify({
            user: lid,
            type: status === "cancelled" ? "class_cancelled" : status === "ongoing" ? "class_started" : "class_rescheduled",
            title:
              status === "cancelled"
                ? `Class cancelled: ${liveClass.title}`
                : status === "ongoing"
                ? `Class started: ${liveClass.title}`
                : `Class rescheduled: ${liveClass.title}`,
            message:
              status === "cancelled"
                ? "Your mentor cancelled this scheduled session."
                : status === "ongoing"
                ? "Your mentor has started the live class. Click Join to enter."
                : `New time: ${liveClass.scheduledDate.toISOString().slice(0, 10)} at ${liveClass.startTime}.`,
            link: status === "ongoing" ? `/session/class/${liveClass._id}` : "/learner/classes",
            relatedCourse: liveClass.course,
          })
        )
      )
    }

    res.status(200).json({ success: true, liveClass })
  } catch (error) {
    next(error)
  }
}

// ── Attendance ───────────────────────────────────────────────────────────────
export const getAttendance = async (req, res, next) => {
  try {
    const { courseId, role = "mentor" } = req.query
    const filter = {}
    if (courseId) filter.course = courseId
    if (role === "mentor") {
      const mentorCourses = await Course.find({ mentor: req.user._id }).select("_id")
      filter.course = courseId ? courseId : { $in: mentorCourses.map((c) => c._id) }
    } else {
      filter.learner = req.user._id
    }
    const records = await Attendance.find(filter)
      .populate("course", "title")
      .populate("liveClass", "title scheduledDate startTime durationMinutes")
      .populate("learner", "username fullName avatar")
      .sort({ createdAt: -1 })
    res.status(200).json({ success: true, records })
  } catch (error) {
    next(error)
  }
}

export const markAttendance = async (req, res, next) => {
  try {
    const { liveClassId, learnerId, status, notes = "" } = req.body
    if (!["present", "absent", "late", "excused"].includes(status)) {
      raise(res, 400, "Invalid attendance status")
    }
    const liveClass = await LiveClass.findById(liveClassId)
    if (!liveClass) raise(res, 404, "Class not found")
    if (liveClass.mentor.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      raise(res, 403, "Only the mentor can update attendance")
    }
    const record = await Attendance.findOneAndUpdate(
      { liveClass: liveClassId, learner: learnerId },
      { status, notes: notes.trim(), markedManuallyBy: req.user._id, course: liveClass.course },
      { upsert: true, new: true }
    )
    res.status(200).json({ success: true, record })
  } catch (error) {
    next(error)
  }
}

// ── Learning Materials ───────────────────────────────────────────────────────
export const createMaterial = async (req, res, next) => {
  try {
    const { courseId, moduleId = null, title, description = "", topic = "", subtopic = "", type = "pdf", url = "", isPrivate = true } = req.body
    if (!courseId || !title?.trim()) raise(res, 400, "courseId and title are required")

    const course = await Course.findById(courseId)
    if (!course) raise(res, 404, "Course not found")
    if (course.mentor.toString() !== req.user._id.toString()) {
      raise(res, 403, "Only the course mentor can upload learning materials")
    }

    let finalUrl = url.trim()
    let originalName = ""
    let mimeType = ""
    let fileSize = 0
    let storage = "link"

    if (req.file) {
      const saved = await saveUploadedFile(req.file.buffer, req.file.originalname, req.file.mimetype, req.user._id)
      finalUrl = saved.url
      storage = saved.storage
      originalName = req.file.originalname
      mimeType = req.file.mimetype
      fileSize = req.file.size
    } else if (!isSafeHttpUrl(finalUrl)) {
      raise(res, 400, "Upload a file or provide a valid http:// or https:// resource URL")
    }

    const material = await Material.create({
      course: courseId,
      moduleId: moduleId || null,
      uploadedBy: req.user._id,
      title: title.trim(),
      description: description.trim(),
      topic: topic.trim(),
      subtopic: subtopic.trim(),
      type,
      url: finalUrl,
      originalName,
      mimeType,
      fileSize,
      storage,
      isPrivate: isPrivate === "false" ? false : Boolean(isPrivate),
    })

    res.status(201).json({ success: true, material })
  } catch (error) {
    next(error)
  }
}

export const listMaterials = async (req, res, next) => {
  try {
    const { courseId, role = "learner" } = req.query
    let courseIds = []
    if (role === "mentor") {
      const courses = await Course.find({ mentor: req.user._id }).select("_id")
      courseIds = courses.map((c) => c._id.toString())
    } else {
      const enrollments = await Enrollment.find({ learner: req.user._id, status: { $in: ["active", "completed"] } }).select("course")
      courseIds = enrollments.map((e) => e.course.toString())
    }

    if (courseId && !courseIds.includes(String(courseId)) && req.user.role !== "admin") {
      raise(res, 403, "You are not authorized to access materials for this course")
    }
    const filter = courseId ? { course: courseId } : { course: { $in: courseIds } }
    const materials = await Material.find(filter)
      .populate("course", "title category")
      .populate("uploadedBy", "username fullName")
      .sort({ createdAt: -1 })
    res.status(200).json({ success: true, materials })
  } catch (error) {
    next(error)
  }
}

export const deleteMaterial = async (req, res, next) => {
  try {
    const material = await Material.findById(req.params.id)
    if (!material) raise(res, 404, "Material not found")
    if (material.uploadedBy.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      raise(res, 403, "You can only remove your own materials")
    }
    await material.deleteOne()
    res.status(200).json({ success: true, message: "Material removed" })
  } catch (error) {
    next(error)
  }
}

async function authorizeMaterialAccess(req, res) {
  const material = await Material.findById(req.params.id)
  if (!material) raise(res, 404, "Material not found")
  const uid = req.user._id.toString()
  if (req.user.role === "admin" || material.uploadedBy.toString() === uid) return material
  const enrolled = await Enrollment.exists({
    course: material.course,
    learner: req.user._id,
    status: { $in: ["active", "completed"] },
  })
  if (!enrolled) raise(res, 403, "You are not authorized to access this material")
  return material
}

async function streamMaterial(req, res, next, disposition = "inline") {
  try {
    const material = await authorizeMaterialAccess(req, res)
    const safeName = (material.originalName || `${material.title || "resource"}`).replace(/["\r\n]/g, "_")

    if (material.storage === "link" || /^https?:\/\//i.test(material.url)) {
      if (material.storage === "link") {
        return res.redirect(material.url)
      }
      const upstream = await fetch(material.url)
      if (!upstream.ok) raise(res, 502, "Could not retrieve stored file")
      const contentType = material.mimeType || upstream.headers.get("content-type") || "application/octet-stream"
      const arrayBuf = await upstream.arrayBuffer()
      res.setHeader("Content-Type", contentType)
      res.setHeader("Content-Disposition", `${disposition}; filename="${safeName}"`)
      return res.send(Buffer.from(arrayBuf))
    }

    // Local disk path (relative "/uploads/practice/...")
    const rel = material.url.replace(/^\/+/, "")
    const resolved = path.resolve(process.cwd(), rel)
    const uploadsRoot = path.resolve(process.cwd(), "uploads")
    if (!resolved.startsWith(uploadsRoot) || !fs.existsSync(resolved)) {
      raise(res, 404, "File not found on server")
    }
    res.setHeader("Content-Type", material.mimeType || "application/octet-stream")
    res.setHeader("Content-Disposition", `${disposition}; filename="${safeName}"`)
    return fs.createReadStream(resolved).pipe(res)
  } catch (error) {
    next(error)
  }
}

export const viewMaterial = (req, res, next) => streamMaterial(req, res, next, "inline")
export const downloadMaterial = (req, res, next) => streamMaterial(req, res, next, "attachment")
