import nodemailer from "nodemailer"

// Reusable SMTP transporter, configured from environment variables.
// Create it lazily so dotenv has already loaded before we build the transport.
let transporter
const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT) || 587,
      secure: process.env.EMAIL_SECURE === "true",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    })
  }
  return transporter
}

/**
 * @param {Object} options
 * @param {string} options.to
 * @param {string} options.subject
 * @param {string} options.html
 * @param {{ method?: "REQUEST"|"CANCEL", content: string }} [options.icalEvent]
 */
const sendEmail = async ({ to, subject, html, icalEvent }) => {
  const from = process.env.EMAIL_FROM || process.env.EMAIL_USER || "noreply@skillswap.local"
  const transport = getTransporter()
  const mailOptions = { from, to, subject, html }
  if (icalEvent?.content) {
    mailOptions.icalEvent = {
      method: icalEvent.method || "REQUEST",
      content: icalEvent.content,
    }
  }
  try {
    // Verify transporter connectivity first (fast check)
    await transport.verify()
    await transport.sendMail(mailOptions)
    console.log(`Email sent to ${to} (${subject})`)
  } catch (err) {
    // Log the underlying error for debugging in all environments
    console.error("SMTP error details:", err)

    if (process.env.NODE_ENV === "production") {
      // In production we want failures to surface so they can be retried/monitored
      throw err
    }

    // Fallback for development: log the email to console so the developer can
    // copy the verification/reset link manually.
    console.warn("Warning: SMTP not reachable or email failed to send. Falling back to console output.")
    console.warn(`To: ${to}`)
    console.warn(`Subject: ${subject}`)
    console.warn("--- HTML CONTENT START ---")
    console.warn(html)
    console.warn("--- HTML CONTENT END ---")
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
