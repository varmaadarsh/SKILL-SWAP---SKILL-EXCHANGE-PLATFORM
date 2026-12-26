import "dotenv/config"
import mongoose from "mongoose"
import connectDB from "../config/db.js"
import User from "../models/User.js"

const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD || ""
const fullName = (process.env.ADMIN_NAME || "SkillSwap Admin").trim()

if (!email || !password || password.length < 10) {
  console.error(
    "Error: Set ADMIN_EMAIL and ADMIN_PASSWORD (min 10 characters) in your environment before running seed:admin."
  )
  process.exit(1)
}

await connectDB()

let user = await User.findOne({ email }).select("+password")
if (user) {
  user.role = "admin"
  user.accountStatus = "active"
  user.isVerified = true
  user.fullName = user.fullName || fullName
  user.password = password
  await user.save()
  console.log(`Promoted/updated admin account: ${email}`)
} else {
  const baseUsername = email.split("@")[0].replace(/[^a-zA-Z0-9_]/g, "").slice(0, 20) || "admin"
  let username = baseUsername
  let i = 1
  while (await User.exists({ username })) {
    username = `${baseUsername}${i++}`
  }
  await User.create({
    username,
    fullName,
    email,
    password,
    role: "admin",
    accountStatus: "active",
    isVerified: true,
    acceptedTermsAt: new Date(),
  })
  console.log(`Created admin account: ${email}`)
}

await mongoose.disconnect()
