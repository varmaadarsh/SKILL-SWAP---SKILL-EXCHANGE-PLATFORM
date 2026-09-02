import sendEmail, { sessionScheduledEmailTemplate } from "./sendEmail.js"
import { buildSessionICS } from "./calendarInvite.js"

const formatSessionDate = (date) =>
  new Date(date).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  })

const addOneHour = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number)
  return `${String((h + 1) % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`
}

const sendToParticipant = async ({
  recipient,
  otherParty,
  role,
  skillTitle,
  formattedDate,
  scheduledTime,
  sessionUrl,
  icalContent,
}) => {
  if (!recipient?.email) return

  await sendEmail({
    to: recipient.email,
    subject: `SkillSwap: ${skillTitle} session on ${formattedDate}`,
    html: sessionScheduledEmailTemplate({
      username: recipient.username,
      skillTitle,
      otherPartyName: otherParty.username,
      role,
      formattedDate,
      scheduledTime,
      sessionUrl,
    }),
    icalEvent: { method: "REQUEST", content: icalContent },
  })
}

/**
 * Email both learner and mentor when a class session is scheduled.
 * Failures are logged but never block the booking response.
 */
export const sendSessionScheduledEmails = async ({ booking, skillTitle }) => {
  try {
    const learner = booking.learner
    const mentor = booking.mentor
    if (!learner?.email || !mentor?.email) return

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173"
    const sessionUrl = `${clientUrl}/session/${booking._id}`
    const formattedDate = formatSessionDate(booking.scheduledDate)
    const endTime = addOneHour(booking.scheduledTime)

    const baseIcs = {
      uid: `skillswap-booking-${booking._id}@skillswap`,
      summary: `${skillTitle} — SkillSwap session`,
      description: `Join your live session: ${sessionUrl}`,
      date: booking.scheduledDate,
      startTime: booking.scheduledTime,
      endTime,
    }

    await Promise.all([
      sendToParticipant({
        recipient: learner,
        otherParty: mentor,
        role: "learner",
        skillTitle,
        formattedDate,
        scheduledTime: booking.scheduledTime,
        sessionUrl,
        icalContent: buildSessionICS({
          ...baseIcs,
          organizer: { name: mentor.username, email: mentor.email },
          attendee: { name: learner.username, email: learner.email },
        }),
      }),
      sendToParticipant({
        recipient: mentor,
        otherParty: learner,
        role: "mentor",
        skillTitle,
        formattedDate,
        scheduledTime: booking.scheduledTime,
        sessionUrl,
        icalContent: buildSessionICS({
          ...baseIcs,
          organizer: { name: learner.username, email: learner.email },
          attendee: { name: mentor.username, email: mentor.email },
        }),
      }),
    ])
  } catch (err) {
    console.error("Failed to send session scheduled emails:", err.message)
  }
}
