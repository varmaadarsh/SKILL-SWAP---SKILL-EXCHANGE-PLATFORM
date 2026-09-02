// ---------------------------------------------------------------------------
// Transactional email via Brevo's HTTP API (https://api.brevo.com/v3/smtp/email)
// ---------------------------------------------------------------------------
// Replaces the old Nodemailer/SMTP transport. Most free-tier hosts (Render
// included, since Sept 2025) block outbound traffic on SMTP ports
// 25/465/587. Brevo's API is a plain HTTPS POST on port 443, which is never
// blocked, and its free plan covers 300 emails/day with no card required.
//
// Uses Node's built-in global fetch (Node 18+), no extra dependency needed.
// ---------------------------------------------------------------------------

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email"

// Parses "Name <email@example.com>" or a bare "email@example.com" into
// { name, email } for Brevo's sender object.
function parseFromAddress(raw) {
  const fallback = { name: "SkillSwap", email: "noreply@skillswap.local" }
  if (!raw) return fallback
  const match = raw.match(/^\s*"?([^"<]*)"?\s*<([^>]+)>\s*$/)
  if (match) {
    const name = match[1].trim() || fallback.name
    return { name, email: match[2].trim() }
  }
  return { name: fallback.name, email: raw.trim() }
}

function logToConsole(to, subject, html) {
  console.warn(`To: ${to}`)
  console.warn(`Subject: ${subject}`)
  console.warn("--- HTML CONTENT START ---")
  console.warn(html)
  console.warn("--- HTML CONTENT END ---")
}

/**
 * @param {Object} options
 * @param {string} options.to
 * @param {string} options.subject
 * @param {string} options.html
 * @param {{ method?: "REQUEST"|"CANCEL", content: string }} [options.icalEvent]
 */
const sendEmail = async ({ to, subject, html, icalEvent }) => {
  const apiKey = process.env.BREVO_API_KEY
  const sender = parseFromAddress(process.env.EMAIL_FROM || process.env.EMAIL_USER)

  const payload = {
    sender,
    to: [{ email: to }],
    subject,
    htmlContent: html,
  }

  // Calendar invites (session-scheduled emails) go through as a .ics
  // attachment instead of Nodemailer's multipart method=REQUEST trick.
  // Most calendar clients (Gmail included) still offer an "Add to
  // calendar" action from an attached .ics file.
  if (icalEvent?.content) {
    payload.attachment = [
      {
        content: Buffer.from(icalEvent.content).toString("base64"),
        name: "invite.ics",
      },
    ]
  }

  if (!apiKey) {
    console.warn("Warning: BREVO_API_KEY not set. Falling back to console output.")
    logToConsole(to, subject, html)
    if (process.env.NODE_ENV === "production") {
      throw new Error("BREVO_API_KEY is not configured")
    }
    return
  }

  try {
    const response = await fetch(BREVO_API_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      const errBody = await response.text().catch(() => "")
      throw new Error(`Brevo API error ${response.status}: ${errBody}`)
    }

    console.log(`Email sent to ${to} (${subject})`)
  } catch (err) {
    console.error("Brevo email error:", err)

    if (process.env.NODE_ENV === "production") {
      // In production we want failures to surface so they can be retried/monitored
      throw err
    }

    // Fallback for development: log the email to console so the developer can
    // copy the verification/reset link manually.
    console.warn("Warning: Brevo send failed. Falling back to console output.")
    logToConsole(to, subject, html)
  }
}

export const verificationEmailTemplate = ({ username, verifyUrl }) => `
  <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #e5e5e5; border-radius: 12px;">
    <h2 style="color: #0B3D3D;">Verify your email</h2>
    <p>Hi ${username},</p>
    <p>Thanks for signing up for SkillSwap. Click the button below to verify your email address. This link expires in 15 minutes.</p>
    <p style="text-align: center; margin: 32px 0;">
      <a href="${verifyUrl}" style="background:#FF6B4A;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">
        Verify Email
      </a>
    </p>
    <p>If the button doesn't work, copy and paste this link into your browser:</p>
    <p style="word-break: break-all; color: #5B7B76;">${verifyUrl}</p>
    <p>If you didn't request this, you can safely ignore this email.</p>
  </div>
`

export const sessionScheduledEmailTemplate = ({
  username,
  skillTitle,
  otherPartyName,
  role,
  formattedDate,
  scheduledTime,
  sessionUrl,
}) => `
  <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #e5e5e5; border-radius: 12px;">
    <h2 style="color: #0B3D3D;">Class session scheduled</h2>
    <p>Hi ${username},</p>
    <p>
      ${role === "mentor" ? `${otherPartyName} scheduled a session with you` : "Your class session is confirmed"}
      for <strong>${skillTitle}</strong>.
    </p>
    <div style="background: #f6f9f8; border-radius: 8px; padding: 16px; margin: 20px 0;">
      <p style="margin: 0 0 8px;"><strong>Date:</strong> ${formattedDate}</p>
      <p style="margin: 0 0 8px;"><strong>Time:</strong> ${scheduledTime}</p>
      <p style="margin: 0;"><strong>${role === "mentor" ? "Learner" : "Mentor"}:</strong> ${otherPartyName}</p>
    </div>
    <p style="text-align: center; margin: 32px 0;">
      <a href="${sessionUrl}" style="background:#FF6B4A;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">
        View session
      </a>
    </p>
    <p>When it's time, join the live session from your SkillSwap dashboard or use the link above.</p>
    <p style="word-break: break-all; color: #5B7B76;">${sessionUrl}</p>
  </div>
`

export const resetPasswordEmailTemplate = ({ username, resetUrl }) => `
  <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #e5e5e5; border-radius: 12px;">
    <h2 style="color: #0B3D3D;">Reset your password</h2>
    <p>Hi ${username},</p>
    <p>We received a request to reset your password. This link expires in 15 minutes.</p>
    <p style="text-align: center; margin: 32px 0;">
      <a href="${resetUrl}" style="background:#FF6B4A;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">
        Reset Password
      </a>
    </p>
    <p>If the button doesn't work, copy and paste this link into your browser:</p>
    <p style="word-break: break-all; color: #5B7B76;">${resetUrl}</p>
    <p>If you didn't request this, you can safely ignore this email.</p>
  </div>
`

export default sendEmail
