// Builds a standards-compliant .ics calendar invite for a confirmed booking,
// recurring weekly (matches the mentor's ongoing weekly availability slot).
// When emailed with the right MIME setup (see sendEmail.js's `icalEvent`
// option), Gmail auto-renders this as a proper "Yes/No/Maybe" invite and,
// once accepted, adds it to the recipient's calendar as a recurring event -
// no Google Calendar API / OAuth needed for this.
//
// Known simplification: times are written as "floating" (no timezone/UTC
// suffix) rather than resolved against each user's specific IANA timezone,
// since `user.timezone` is a free-text field ("IST (UTC+5:30)") rather than
// a real zone identifier. Good enough for same-timezone or manually-adjusted
// use; a proper fix would store real IANA zone names (e.g. "Asia/Kolkata").

const pad = (n) => String(n).padStart(2, "0")

// "2026-08-10" (Date) + "18:00" -> "20260810T180000"
const toICSDateTime = (date, hhmm) => {
  const d = new Date(date)
  const [h, m] = hhmm.split(":").map(Number)
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(h)}${pad(m)}00`
}

// Current moment, in UTC, ICS format - required DTSTAMP field
const nowUTC = () => {
  const d = new Date()
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T` +
    `${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  )
}

// Recur weekly for roughly a year - long enough to feel "ongoing" without
// generating a truly infinite series, which some calendar clients handle oddly.
const untilOneYearFrom = (date) => {
  const d = new Date(date)
  d.setFullYear(d.getFullYear() + 1)
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T235959Z`
}

const escapeICS = (text = "") =>
  String(text).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n")

/**
 * @param {Object} opts
 * @param {string} opts.uid - stable ID for this booking's calendar event (reused across updates)
 * @param {"REQUEST"|"CANCEL"} opts.method
 * @param {string} opts.summary - event title
 * @param {string} opts.description
 * @param {Date|string} opts.date - the first occurrence's calendar date
 * @param {string} opts.startTime - "HH:MM"
 * @param {string} opts.endTime - "HH:MM"
 * @param {{ name: string, email: string }} opts.organizer
 * @param {{ name: string, email: string }} opts.attendee
 * @param {number} [opts.sequence]
 */
export const buildWeeklyICS = ({
  uid,
  method = "REQUEST",
  summary,
  description = "",
  date,
  startTime,
  endTime,
  organizer,
  attendee,
  sequence = 0,
}) => {
  const status = method === "CANCEL" ? "CANCELLED" : "CONFIRMED"

  const lines = [
    "BEGIN:VCALENDAR",
    "PRODID:-//SkillSwap//Booking//EN",
    "VERSION:2.0",
    `METHOD:${method}`,
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${nowUTC()}`,
    `DTSTART:${toICSDateTime(date, startTime)}`,
    `DTEND:${toICSDateTime(date, endTime)}`,
    `RRULE:FREQ=WEEKLY;UNTIL=${untilOneYearFrom(date)}`,
    `SUMMARY:${escapeICS(summary)}`,
    `DESCRIPTION:${escapeICS(description)}`,
    `ORGANIZER;CN=${escapeICS(organizer.name)}:mailto:${organizer.email}`,
    `ATTENDEE;CN=${escapeICS(attendee.name)};ROLE=REQ-PARTICIPANT;RSVP=TRUE:mailto:${attendee.email}`,
    `SEQUENCE:${sequence}`,
    `STATUS:${status}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ]

  return lines.join("\r\n")
}

/**
 * Single one-off session invite (no recurrence) for a confirmed booking.
 */
export const buildSessionICS = ({
  uid,
  method = "REQUEST",
  summary,
  description = "",
  date,
  startTime,
  endTime,
  organizer,
  attendee,
  sequence = 0,
}) => {
  const status = method === "CANCEL" ? "CANCELLED" : "CONFIRMED"

  const lines = [
    "BEGIN:VCALENDAR",
    "PRODID:-//SkillSwap//Booking//EN",
    "VERSION:2.0",
    `METHOD:${method}`,
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${nowUTC()}`,
    `DTSTART:${toICSDateTime(date, startTime)}`,
    `DTEND:${toICSDateTime(date, endTime)}`,
    `SUMMARY:${escapeICS(summary)}`,
    `DESCRIPTION:${escapeICS(description)}`,
    `ORGANIZER;CN=${escapeICS(organizer.name)}:mailto:${organizer.email}`,
    `ATTENDEE;CN=${escapeICS(attendee.name)};ROLE=REQ-PARTICIPANT;RSVP=TRUE:mailto:${attendee.email}`,
    `SEQUENCE:${sequence}`,
    `STATUS:${status}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ]

  return lines.join("\r\n")
}
