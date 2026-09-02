import Availability from "../models/Availability.js"

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

const isValidTimeFormat = (value) => /^([01]\d|2[0-3]):([0-5]\d)$/.test(value)

const raise = (res, status, message) => {
  res.status(status)
  throw new Error(message)
}

// ---------------------------------------------------------------------------
// @route   GET /api/availability/mine
// @desc    Get the logged-in mentor's own weekly availability slots
// @access  Private
// ---------------------------------------------------------------------------
export const getMyAvailability = async (req, res, next) => {
  try {
    const slots = await Availability.find({ mentor: req.user._id }).sort({
      dayOfWeek: 1,
      startTime: 1,
    })
    res.status(200).json({ success: true, slots })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   PUT /api/availability/mine
// @desc    Replace the logged-in mentor's full availability list with the
//          array sent in the request body. Simpler and safer than trying to
//          diff individual add/remove operations - the "My Availability" UI
//          always sends the complete current state.
//          Body: { slots: [{ dayOfWeek, startTime, endTime }, ...] }
// @access  Private
// ---------------------------------------------------------------------------
export const setMyAvailability = async (req, res, next) => {
  try {
    const { slots } = req.body

    if (!Array.isArray(slots)) {
      raise(res, 400, "slots must be an array")
    }

    for (const slot of slots) {
      const { dayOfWeek, startTime, endTime } = slot
      if (
        typeof dayOfWeek !== "number" ||
        dayOfWeek < 0 ||
        dayOfWeek > 6 ||
        !isValidTimeFormat(startTime) ||
        !isValidTimeFormat(endTime)
      ) {
        raise(res, 400, "Each slot needs a valid dayOfWeek (0-6) and HH:MM start/end times")
      }
      if (startTime >= endTime) {
        raise(res, 400, "Each slot's start time must be before its end time")
      }
    }

    await Availability.deleteMany({ mentor: req.user._id })

    const created = slots.length
      ? await Availability.insertMany(
          slots.map((slot) => ({
            mentor: req.user._id,
            dayOfWeek: slot.dayOfWeek,
            startTime: slot.startTime,
            endTime: slot.endTime,
          }))
        )
      : []

    res.status(200).json({ success: true, slots: created })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/availability/:mentorId
// @desc    Public-ish view of a specific mentor's weekly availability - used
//          by a learner when booking a session with them
// @access  Private (still requires login, just not ownership)
// ---------------------------------------------------------------------------
export const getMentorAvailability = async (req, res, next) => {
  try {
    const slots = await Availability.find({ mentor: req.params.mentorId }).sort({
      dayOfWeek: 1,
      startTime: 1,
    })

    const withDayNames = slots.map((slot) => ({
      _id: slot._id,
      dayOfWeek: slot.dayOfWeek,
      dayName: DAY_NAMES[slot.dayOfWeek],
      startTime: slot.startTime,
      endTime: slot.endTime,
    }))

    res.status(200).json({ success: true, slots: withDayNames })
  } catch (error) {
    next(error)
  }
}
