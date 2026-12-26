import "dotenv/config"
import express from "express"
import cors from "cors"
import path from "path"
import mongoose from "mongoose"
import { createServer } from "http"
import connectDB from "./config/db.js"
import authRoutes from "./routes/authRoutes.js"
import userRoutes from "./routes/userRoutes.js"
import skillRoutes from "./routes/skillRoutes.js"
import verificationRoutes from "./routes/verificationRoutes.js"
import practiceRoutes from "./routes/practiceRoutes.js"
import availabilityRoutes from "./routes/availabilityRoutes.js"
import bookingRoutes from "./routes/bookingRoutes.js"
import notificationRoutes from "./routes/notificationRoutes.js"
import assessmentRoutes from "./routes/assessmentRoutes.js"
import publicRoutes from "./routes/publicRoutes.js"
import verificationPipelineRoutes from "./routes/verificationPipelineRoutes.js"
import adminRoutes from "./routes/adminRoutes.js"
import courseRoutes from "./routes/courseRoutes.js"
import enrollmentRoutes from "./routes/enrollmentRoutes.js"
import classRoutes from "./routes/classRoutes.js"
import assignmentRoutes from "./routes/assignmentRoutes.js"
import chatRoutes from "./routes/chatRoutes.js"
import engagementRoutes from "./routes/engagementRoutes.js"
import { initSocket } from "./socket/index.js"
import { notFound, errorHandler } from "./middleware/errorMiddleware.js"

if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === "production") {
    console.error("FATAL: JWT_SECRET is required in production.")
    process.exit(1)
  } else {
    console.warn("WARNING: JWT_SECRET is not set in .env — authentication tokens will fail.")
  }
}

await connectDB()

const app = express()
app.set("trust proxy", 1)

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(",").map((o) => o.trim().replace(/\/+$/, "")).filter(Boolean)
  : ["http://localhost:5173", "http://localhost:3000"]

// Baseline security headers without adding external dependencies
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff")
  res.setHeader("X-Frame-Options", "DENY")
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin")
  next()
})

app.use(cors({ origin: allowedOrigins, credentials: true }))
app.use(express.json())

// Serves uploaded practice-task proof files when stored on local disk (the
// default storage backend). If Cloudinary is configured instead (see
// config/storage.js), uploaded files are served directly from Cloudinary's
// own CDN and never touch this route.
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")))

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Backend is running!",
    dbReady: mongoose.connection.readyState === 1,
    googleAuthConfigured: Boolean((process.env.GOOGLE_CLIENT_ID || "").trim()),
  })
})

// Return a clear 503 if MongoDB is still connecting or disconnected instead of hanging/generic failure
app.use("/api", (req, res, next) => {
  if (req.path === "/health" || req.path === "/auth/config") return next()
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      code: "DB_NOT_READY",
      message: "Database connection is not ready yet. Please wait a few seconds and try again.",
    })
  }
  next()
})

app.use("/api/public", publicRoutes)
app.use("/api/auth", authRoutes)
app.use("/api/users", userRoutes)
app.use("/api/skills", skillRoutes)
app.use("/api/skills", verificationRoutes)
app.use("/api/skills", verificationPipelineRoutes)
app.use("/api/practice", practiceRoutes)
app.use("/api/availability", availabilityRoutes)
app.use("/api/bookings", bookingRoutes)
app.use("/api/notifications", notificationRoutes)
app.use("/api/assessments", assessmentRoutes)
app.use("/api/courses", courseRoutes)
app.use("/api/enrollments", enrollmentRoutes)
app.use("/api/learning", classRoutes)
app.use("/api/assignments", assignmentRoutes)
app.use("/api/chat", chatRoutes)
app.use("/api", engagementRoutes)
app.use("/api/admin", adminRoutes)

app.use(notFound)
app.use(errorHandler)

// Phase F: Live Session Core needs a raw HTTP server so Socket.io can share
// the same port as the REST API (no separate process/port to configure).
const httpServer = createServer(app)
await initSocket(httpServer, allowedOrigins)

const PORT = process.env.PORT || 5000
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
  console.log(`Socket.io live session signaling attached on the same port`)
})
