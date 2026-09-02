import "dotenv/config"
import express from "express"
import cors from "cors"
import path from "path"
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
import { initSocket } from "./socket/index.js"
import { notFound, errorHandler } from "./middleware/errorMiddleware.js"

await connectDB()

const app = express()

const allowedOrigins = process.env.CLIENT_URL ? [process.env.CLIENT_URL] : ["http://localhost:5173", "http://localhost:3000"]
app.use(cors({ origin: allowedOrigins, credentials: true }))
app.use(express.json())

// Serves uploaded practice-task proof files when stored on local disk (the
// default storage backend). If Cloudinary is configured instead (see
// config/storage.js), uploaded files are served directly from Cloudinary's
// own CDN and never touch this route.
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")))

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Backend is running!" })
})

app.use("/api/auth", authRoutes)
app.use("/api/users", userRoutes)
app.use("/api/skills", skillRoutes)
app.use("/api/skills", verificationRoutes)
app.use("/api/practice", practiceRoutes)
app.use("/api/availability", availabilityRoutes)
app.use("/api/bookings", bookingRoutes)
app.use("/api/notifications", notificationRoutes)
app.use("/api/assessments", assessmentRoutes)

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
