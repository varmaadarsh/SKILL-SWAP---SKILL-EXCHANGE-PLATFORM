import { useState, useEffect } from "react"
import { Button, Banner } from "./FormField.jsx"
import api from "../api/axios.js"

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

// Step 2 of enrollment: once the mentor has accepted a learner's request
// (booking.status === "accepted"), the learner picks a date that falls on
// one of the mentor's recurring weekly Availability slots. Rendered inline
// under a booking card in My Learnings on LearnerDashboard.jsx.
const BookSessionForm = ({ bookingId, mentorId, onScheduled, onCancel }) => {
  const [availability, setAvailability] = useState([])
  const [loadingAvailability, setLoadingAvailability] = useState(true)
  const [date, setDate] = useState("")
  const [selectedSlotId, setSelectedSlotId] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    api
      .get(`/availability/${mentorId}`)
      .then(({ data }) => setAvailability(data.slots))
      .catch(() => setError("Could not load this mentor's availability"))
      .finally(() => setLoadingAvailability(false))
  }, [mentorId])

  // Which day of week does the selected date fall on? (0 = Sunday ... 6 = Saturday)
  const selectedDayOfWeek = date ? new Date(date + "T00:00:00").getDay() : null
  const matchingSlots = availability.filter((slot) => slot.dayOfWeek === selectedDayOfWeek)

  const handleDateChange = (e) => {
    setDate(e.target.value)
    setSelectedSlotId("") // reset time choice whenever the date changes
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!date || !selectedSlotId) return

    const slot = matchingSlots.find((s) => s._id === selectedSlotId)
    if (!slot) return

    setSubmitting(true)
    setError("")
    try {
      await api.put(`/bookings/${bookingId}/schedule`, {
        scheduledDate: date,
        scheduledTime: slot.startTime,
      })
      onScheduled?.()
    } catch (err) {
      setError(err.response?.data?.message || "Could not schedule this class")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bg-white border border-paper-dim rounded-2xl p-6 mt-4">
      <p className="font-display text-lg text-ink mb-1">Schedule your class</p>
      <p className="font-body text-sm text-moss mb-5">
        Pick a date that falls on one of this mentor's available days.
      </p>

      {error && <Banner type="error">{error}</Banner>}

      {loadingAvailability ? (
        <p className="font-body text-sm text-moss">Loading availability…</p>
      ) : availability.length === 0 ? (
        <Banner type="info">
          This mentor hasn't set their weekly availability yet, so scheduling isn't possible right
          now. Try checking back later.
        </Banner>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <p className="font-mono text-xs uppercase tracking-wide text-moss mb-2">
              Available on
            </p>
            <div className="flex flex-wrap gap-2">
              {[...new Set(availability.map((s) => s.dayOfWeek))]
                .sort()
                .map((day) => (
                  <span
                    key={day}
                    className="font-body text-xs bg-paper-dim/50 text-ink px-2.5 py-1 rounded-full"
                  >
                    {DAY_NAMES[day]}
                  </span>
                ))}
            </div>
          </div>

          <div className="mb-4">
            <label htmlFor="schedule-date" className="block font-body text-sm font-medium text-ink mb-1.5">
              Choose a date
            </label>
            <input
              id="schedule-date"
              type="date"
              value={date}
              min={new Date().toISOString().split("T")[0]}
              onChange={handleDateChange}
              required
              className="w-full px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink
                         focus:outline-none focus:ring-2 focus:ring-coral/40 focus:border-coral transition-colors"
            />
          </div>

          {date && (
            <div className="mb-5">
              <label className="block font-body text-sm font-medium text-ink mb-1.5">
                Choose a time
              </label>
              {matchingSlots.length === 0 ? (
                <p className="font-body text-sm text-coral-dim">
                  This mentor isn't available on {DAY_NAMES[selectedDayOfWeek]}s - pick a
                  different date.
                </p>
              ) : (
                <div className="space-y-2">
                  {matchingSlots.map((slot) => (
                    <label
                      key={slot._id}
                      className={`flex items-center gap-3 px-4 py-2.5 rounded-lg border cursor-pointer transition-colors
                        ${
                          selectedSlotId === slot._id
                            ? "border-coral bg-coral/5"
                            : "border-paper-dim hover:bg-paper"
                        }`}
                    >
                      <input
                        type="radio"
                        name="slot"
                        checked={selectedSlotId === slot._id}
                        onChange={() => setSelectedSlotId(slot._id)}
                        className="accent-coral"
                      />
                      <span className="font-body text-sm text-ink">
                        {slot.startTime} - {slot.endTime}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3">
            <Button
              type="submit"
              variant="primary"
              className="w-auto px-6"
              disabled={!date || !selectedSlotId || submitting}
            >
              {submitting ? "Scheduling…" : "Confirm Class Time"}
            </Button>
            <Button type="button" variant="outline" className="w-auto px-6" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}

export default BookSessionForm
