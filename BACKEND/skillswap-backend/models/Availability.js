import mongoose from "mongoose"

// A single recurring weekly slot for a mentor, e.g. "Mondays 18:00-20:00".
// Kept intentionally simple - recurring weekly availability, not specific
// calendar dates. A mentor can have many of these (one per day/time-range).
const availabilitySchema = new mongoose.Schema(
  {
    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // 0 = Sunday ... 6 = Saturday, matching JS Date.getDay()
    dayOfWeek: {
      type: Number,
      required: true,
      min: 0,
      max: 6,
    },
    // Stored as "HH:MM" 24-hour strings for simple comparison, e.g. "18:00"
    startTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "startTime must be in HH:MM 24-hour format"],
    },
    endTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "endTime must be in HH:MM 24-hour format"],
    },
  },
  { timestamps: true }
)

availabilitySchema.index({ mentor: 1, dayOfWeek: 1 })

const Availability = mongoose.model("Availability", availabilitySchema)

export default Availability
