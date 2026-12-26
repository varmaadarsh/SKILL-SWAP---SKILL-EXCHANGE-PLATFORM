import Booking from "../models/Booking.js"
import Skill from "../models/Skill.js"
import Availability from "../models/Availability.js"
import notify from "../utils/notify.js"
import { sendSessionScheduledEmails } from "../utils/sessionEmail.js"

const raise = (res, status, message) => {
  res.status(status)
  throw new Error(message)
}

// ---------------------------------------------------------------------------
// @route   POST /api/bookings
// @desc    Learner requests to enroll with a mentor for a specific skill.
//          This is step 1 only - no date/time yet. The mentor reviews the
//          learner's profile and accepts/declines; only after accepting does
//          the learner pick a slot (see scheduleBooking below).
//          Body: { skillId, learnerNote }
// @access  Private
// ---------------------------------------------------------------------------
export const createBooking = async (req, res, next) => {
  try {
    const { skillId, learnerNote } = req.body

    if (!skillId) {
      raise(res, 400, "skillId is required")
    }

    const skill = await Skill.findById(skillId)

    if (!skill) raise(res, 404, "Skill not found")
    if (skill.type !== "teach") raise(res, 400, "You can only enroll in skills someone teaches")
    if (skill.user.toString() === req.user._id.toString()) {
      raise(res, 400, "You can't enroll in your own skill")
    }

    // Don't let a learner spam a duplicate request while an earlier one for
    // this exact skill is still awaiting the mentor's answer or awaiting a
    // time slot - but once the mentor has approved this learner for this
    // skill at least once (accepted/confirmed/completed), skip straight
    // back to "accepted" for any further session request. That's what lets
    // a learner book another class from the Skill Details page every time,
    // instead of needing the mentor to re-approve the same relationship.
    const pendingOrUnscheduled = await Booking.findOne({
      learner: req.user._id,
      skill: skill._id,
      status: { $in: ["pending", "accepted"] },
    })
    if (pendingOrUnscheduled) {
      raise(
        res,
        409,
        pendingOrUnscheduled.status === "pending"
          ? "You already have a pending enrollment request for this skill"
          : "You already have an approved request waiting to be scheduled for this skill"
      )
    }

    const priorApproval = await Booking.findOne({
      learner: req.user._id,
      skill: skill._id,
      status: { $in: ["accepted", "confirmed", "completed"] },
    })

    const booking = await Booking.create({
      learner: req.user._id,
      mentor: skill.user,
      skill: skill._id,
      learnerNote: learnerNote?.trim() || "",
      status: priorApproval ? "accepted" : "pending",
    })

    const populated = await booking.populate([
      { path: "mentor", select: "username avatar" },
      { path: "skill", select: "title category level" },
    ])

    if (priorApproval) {
      // Already an approved mentee for this skill - no need to notify the
      // mentor again or make them re-approve, the learner goes straight to
      // picking a time for this next class.
      res.status(201).json({ success: true, booking: populated, alreadyEnrolled: true })
      return
    }

    await notify({
      user: skill.user,
      type: "booking_request",
      title: "New enrollment request",
      message: `${req.user.username} wants to enroll in your ${skill.title} skill.`,
      link: "/teach",
      relatedBooking: booking._id,
    })

    res.status(201).json({ success: true, booking: populated, alreadyEnrolled: false })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/bookings/learner
// @desc    All bookings where the logged-in user is the learner
// @access  Private
// ---------------------------------------------------------------------------
export const getMyBookingsAsLearner = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ learner: req.user._id })
      .populate("mentor", "username avatar isVerified")
      .populate("skill", "title category level")
      .sort({ scheduledDate: 1, scheduledTime: 1 })

    res.status(200).json({ success: true, bookings })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/bookings/mentor
// @desc    All bookings where the logged-in user is the mentor
// @access  Private
// ---------------------------------------------------------------------------
export const getMyBookingsAsMentor = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ mentor: req.user._id })
      .populate("learner", "username avatar")
      .populate("skill", "title category level")
      .sort({ scheduledDate: 1, scheduledTime: 1 })

    res.status(200).json({ success: true, bookings })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/bookings/:id
// @desc    Get one booking's full details - only the learner or mentor on it
//          can view it (used later by the Phase F Session Room page)
// @access  Private
// ---------------------------------------------------------------------------
export const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate("learner", "username avatar")
      .populate("mentor", "username avatar isVerified")
      .populate("skill", "title category level")

    if (!booking) raise(res, 404, "Booking not found")

    const userId = req.user._id.toString()
    if (booking.learner._id.toString() !== userId && booking.mentor._id.toString() !== userId) {
      raise(res, 403, "You don't have access to this booking")
    }

    const isMentor = booking.mentor._id.toString() === userId

    res.status(200).json({ success: true, booking, isMentor })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   PUT /api/bookings/:id/respond
// @desc    Mentor accepts or declines a pending booking.
//          Body: { action: "accept" | "decline", message }
// @access  Private (mentor on this booking only)
// ---------------------------------------------------------------------------
export const respondToBooking = async (req, res, next) => {
  try {
    const { action, message } = req.body

    if (!["accept", "decline"].includes(action)) {
      raise(res, 400, "action must be 'accept' or 'decline'")
    }

    const booking = await Booking.findById(req.params.id)
    if (!booking) raise(res, 404, "Booking not found")

    if (booking.mentor.toString() !== req.user._id.toString()) {
      raise(res, 403, "Only the assigned mentor can respond to this booking")
    }

    if (booking.status !== "pending") {
      raise(res, 400, `This booking is already ${booking.status} and can't be responded to again`)
    }

    booking.status = action === "accept" ? "accepted" : "declined"
    booking.mentorResponse = message?.trim() || ""
    await booking.save()

    const populated = await booking.populate([
      { path: "learner", select: "username avatar" },
      { path: "skill", select: "title category level" },
    ])

    await notify({
      user: booking.learner,
      type: action === "accept" ? "booking_accepted" : "booking_declined",
      title: action === "accept" ? "Request accepted" : "Request declined",
      message:
        action === "accept"
          ? `${req.user.username} accepted your request to learn ${populated.skill.title}. Head to My Learnings to schedule your class.`
          : `${req.user.username} declined your ${populated.skill.title} enrollment request.${message ? ` They said: "${message.trim()}"` : ""}`,
      link: "/learn",
      relatedBooking: booking._id,
    })

    res.status(200).json({ success: true, booking: populated })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   PUT /api/bookings/:id/schedule
// @desc    Step 2 - once the mentor has accepted, the learner picks a
//          specific date/time from the mentor's weekly availability.
//          Body: { scheduledDate, scheduledTime }
// @access  Private (learner on this booking only)
// ---------------------------------------------------------------------------
export const scheduleBooking = async (req, res, next) => {
  try {
    const { scheduledDate, scheduledTime } = req.body
    if (!scheduledDate || !scheduledTime) {
      raise(res, 400, "scheduledDate and scheduledTime are required")
    }
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(String(scheduledTime))) {
      raise(res, 400, "scheduledTime must be in HH:MM 24-hour format")
    }

    const dateOnlyMatch = String(scheduledDate).match(/^(\d{4}-\d{2}-\d{2})/)
    if (!dateOnlyMatch) {
      raise(res, 400, "scheduledDate must be a valid YYYY-MM-DD date")
    }
    const normalizedDate = new Date(`${dateOnlyMatch[1]}T00:00:00.000Z`)
    if (Number.isNaN(normalizedDate.getTime())) {
      raise(res, 400, "scheduledDate must be a valid calendar date")
    }

    const todayUtc = new Date()
    todayUtc.setUTCHours(0, 0, 0, 0)
    if (normalizedDate.getTime() < todayUtc.getTime()) {
      raise(res, 400, "Cannot schedule a session in the past")
    }

    const booking = await Booking.findById(req.params.id)
    if (!booking) raise(res, 404, "Booking not found")

    if (booking.learner.toString() !== req.user._id.toString()) {
      raise(res, 403, "Only the learner on this booking can schedule it")
    }
    if (booking.status !== "accepted") {
      raise(res, 400, `This booking is ${booking.status} and isn't ready to be scheduled`)
    }

    // Validate the chosen day-of-week & time falls inside the mentor's availability
    const dayOfWeek = normalizedDate.getUTCDay()
    const mentorSlots = await Availability.find({ mentor: booking.mentor, dayOfWeek })
    const matchesAvailability = mentorSlots.some(
      (slot) => scheduledTime >= slot.startTime && scheduledTime < slot.endTime
    )
    if (!matchesAvailability) {
      raise(res, 400, "The selected date and time do not match this mentor's availability")
    }

    // Prevent double-booking the mentor at the exact same date/time.
    const conflict = await Booking.findOne({
      _id: { $ne: booking._id },
      mentor: booking.mentor,
      scheduledDate: normalizedDate,
      scheduledTime,
      status: "confirmed",
    })
    if (conflict) {
      raise(res, 409, "This mentor already has a confirmed session at that date and time")
    }

    booking.scheduledDate = normalizedDate
    booking.scheduledTime = scheduledTime
    booking.status = "confirmed"
    try {
      await booking.save()
    } catch (saveErr) {
      if (saveErr.code === 11000) {
        raise(res, 409, "This mentor already has a confirmed session at that date and time")
      }
      throw saveErr
    }

    const populated = await booking.populate([
      { path: "learner", select: "username avatar email" },
      { path: "mentor", select: "username avatar email" },
      { path: "skill", select: "title category level" },
    ])

    await notify({
      user: booking.mentor,
      type: "booking_confirmed",
      title: "Session scheduled",
      message: `${req.user.username} scheduled your ${populated.skill.title} session on ${scheduledDate} at ${scheduledTime}.`,
      link: "/teach",
      relatedBooking: booking._id,
    })

    await notify({
      user: booking.learner,
      type: "booking_confirmed",
      title: "Session scheduled",
      message: `Your ${populated.skill.title} session is confirmed for ${scheduledDate} at ${scheduledTime}.`,
      link: "/learn",
      relatedBooking: booking._id,
    })

    await sendSessionScheduledEmails({
      booking: populated,
      skillTitle: populated.skill.title,
    })

    res.status(200).json({ success: true, booking: populated })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   PUT /api/bookings/:id/cancel
// @desc    Either party can cancel a request/accepted/confirmed booking
// @access  Private (learner or mentor on this booking only)
// ---------------------------------------------------------------------------
export const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
    if (!booking) raise(res, 404, "Booking not found")

    const userId = req.user._id.toString()
    if (booking.learner.toString() !== userId && booking.mentor.toString() !== userId) {
      raise(res, 403, "You don't have access to this booking")
    }

    if (!["pending", "accepted", "confirmed"].includes(booking.status)) {
      raise(res, 400, `This booking is already ${booking.status} and can't be cancelled`)
    }

    booking.status = "cancelled"
    await booking.save()

    const otherPartyId = booking.learner.toString() === userId ? booking.mentor : booking.learner
    await notify({
      user: otherPartyId,
      type: "booking_cancelled",
      title: "Booking cancelled",
      message: `${req.user.username} cancelled the session.`,
      link: booking.learner.toString() === userId ? "/teach" : "/learn",
      relatedBooking: booking._id,
    })

    res.status(200).json({ success: true, message: "Booking cancelled" })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/bookings/:id/feedback
// @desc    Post-session feedback, both directions - the learner rates the
//          mentor and the mentor rates the learner. Resubmitting replaces
//          your own prior feedback for this booking rather than duplicating.
// @access  Private (learner or mentor on this booking only, once completed)
// ---------------------------------------------------------------------------
export const submitFeedback = async (req, res, next) => {
  try {
    const { rating, comment } = req.body
    const ratingNum = Number(rating)
    if (!ratingNum || ratingNum < 1 || ratingNum > 5) raise(res, 400, "Rating must be between 1 and 5")

    const booking = await Booking.findById(req.params.id)
    if (!booking) raise(res, 404, "Booking not found")

    const userId = req.user._id.toString()
    const isMentor = booking.mentor.toString() === userId
    const isLearner = booking.learner.toString() === userId
    if (!isMentor && !isLearner) raise(res, 403, "You don't have access to this booking")
    if (booking.status !== "completed") raise(res, 400, "Feedback can only be left after the session is completed")

    const toUserId = isMentor ? booking.learner : booking.mentor
    const existingIdx = booking.feedback.findIndex((f) => f.from.toString() === userId)
    const entry = {
      from: req.user._id,
      to: toUserId,
      rating: ratingNum,
      comment: (comment || "").trim(),
      createdAt: new Date(),
    }
    if (existingIdx >= 0) booking.feedback[existingIdx] = entry
    else booking.feedback.push(entry)

    await booking.save()
    res.status(200).json({ success: true, message: "Thanks for your feedback" })
  } catch (error) {
    next(error)
  }
}
// @desc    Mark a confirmed, past-due session as completed. Either party can
//          do this - a simple manual mark for now rather than automatic
//          time-based completion.
// @access  Private (learner or mentor on this booking only)
// ---------------------------------------------------------------------------
export const completeBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
    if (!booking) raise(res, 404, "Booking not found")

    const userId = req.user._id.toString()
    if (booking.learner.toString() !== userId && booking.mentor.toString() !== userId) {
      raise(res, 403, "You don't have access to this booking")
    }

    if (booking.status !== "confirmed") {
      raise(res, 400, "Only a confirmed booking can be marked completed")
    }

    booking.status = "completed"
    await booking.save()

    const otherPartyId = booking.learner.toString() === userId ? booking.mentor : booking.learner
    await notify({
      user: otherPartyId,
      type: "session_completed",
      title: "Session completed",
      message: `${req.user.username} marked your session as completed. Leave them feedback when you're ready.`,
      link: `/session/${booking._id}`,
      relatedBooking: booking._id,
    })

    res.status(200).json({ success: true, message: "Session marked as completed" })
  } catch (error) {
    next(error)
  }
}
