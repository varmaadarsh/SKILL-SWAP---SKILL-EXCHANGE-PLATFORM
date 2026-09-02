import nodemailer from "nodemailer"
import dotenv from "dotenv"
dotenv.config()

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT),
  secure: process.env.EMAIL_SECURE === "true",
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
})

;(async () => {
  try {
    await transporter.verify()
    console.log("SMTP OK")
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: process.env.EMAIL_USER,
      subject: "SMTP test",
      text: "SMTP test successful",
    })
    console.log("Sent:", info.messageId)
  } catch (err) {
    console.error("SMTP error:", err)
    process.exitCode = 1
  }
})()
