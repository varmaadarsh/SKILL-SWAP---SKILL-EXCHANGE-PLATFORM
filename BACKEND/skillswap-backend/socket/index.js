import { Server } from "socket.io"
import jwt from "jsonwebtoken"
import User from "../models/User.js"
import Booking from "../models/Booking.js"
import notify from "../utils/notify.js"
import { initRoomPresence, addParticipant, removeParticipant, isUsingRedis } from "../utils/roomPresence.js"

// ---------------------------------------------------------------------------
// Phase F: Live Session Core - real-time layer
// ---------------------------------------------------------------------------
// A live session IS a confirmed Booking - no separate Session collection.
// This is intentionally a thin relay, not a media server: video/audio/screen
// share travel peer-to-peer over WebRTC once connected (see the frontend's
// LiveSession page) - this socket layer only carries the signaling messages
// (offer/answer/ICE candidates) plus chat, notes, and whiteboard events,
// which are exactly the things that DO need a server in the middle.
//
// Room participant presence (used to decide who initiates the WebRTC offer)
// lives in utils/roomPresence.js - in-memory by default, transparently
// upgraded to Redis when REDIS_URL is set so this scales to multiple backend
// instances behind a load balancer.
//
// Every connected socket also joins a room named after their own user id, so
// a live "notification" push could reach a specific user's open tab(s) if
// ever needed - the notification bell itself currently polls over REST
// (see NotificationBell.jsx), but this room join is what a future live-push
// upgrade would plug into without touching anything else.
// ---------------------------------------------------------------------------

export async function initSocket(httpServer, allowedOrigins) {
  const io = new Server(httpServer, {
    // Matches the same allow-list the REST API uses in server.js (falls back
    // to the same localhost defaults if this is ever called without one).
    cors: {
      origin: allowedOrigins || ["http://localhost:5173", "http://localhost:3000"],
      credentials: true,
    },
  })

  // Optional Redis adapter - broadcasts across multiple backend instances.
  // Only attempted if REDIS_URL is set; falls back to the default in-memory
  // adapter (correct for a single instance) if Redis isn't configured or the
  // connection fails, so nothing here requires Redis to be installed.
  if (process.env.REDIS_URL) {
    try {
      const { createAdapter } = await import("@socket.io/redis-adapter")
      const { createClient } = await import("redis")
      const pubClient = createClient({ url: process.env.REDIS_URL })
      const subClient = pubClient.duplicate()
      pubClient.on("error", (err) => console.error("Redis (pub) error:", err.message))
      subClient.on("error", (err) => console.error("Redis (sub) error:", err.message))
      await Promise.all([pubClient.connect(), subClient.connect()])
      io.adapter(createAdapter(pubClient, subClient))
      console.log("Socket.io: using Redis adapter - safe for multi-instance deployments")
    } catch (err) {
      console.error(`Socket.io: couldn't set up the Redis adapter (${err.message}) - using the default in-memory adapter`)
    }
  }

  await initRoomPresence()

  // Auth handshake - same JWT used for REST calls, passed via `auth.token`
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token
      if (!token) return next(new Error("No token provided"))
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      const user = await User.findById(decoded.id)
      if (!user) return next(new Error("User no longer exists"))
      socket.user = user
      next()
    } catch {
      next(new Error("Not authorized"))
    }
  })

  io.on("connection", (socket) => {
    // Personal room, joined immediately - a future live-push notification
    // upgrade (see utils/notify.js) can target `io.to(userId)` without any
    // other change to this file.
    socket.join(socket.user._id.toString())

    socket.on("join-room", async ({ bookingId }) => {
      try {
        const booking = await Booking.findById(bookingId)
        if (!booking) return socket.emit("error-message", "Session not found")

        const uid = socket.user._id.toString()
        const isMentor = booking.mentor.toString() === uid
        const isLearner = booking.learner.toString() === uid
        if (!isMentor && !isLearner) {
          return socket.emit("error-message", "You're not part of this session")
        }
        if (booking.status !== "confirmed") {
          return socket.emit(
            "error-message",
            booking.status === "completed"
              ? "This session has already ended"
              : "This session isn't confirmed yet, so the live room isn't open"
          )
        }

        socket.data.bookingId = bookingId
        socket.data.isMentor = isMentor
        socket.join(bookingId)

        if (!booking.liveStartedAt) {
          booking.liveStartedAt = new Date()
          await booking.save()
        }

        const otherAlreadyPresent = await addParticipant(bookingId, uid)

        socket.emit("joined", {
          isMentor,
          notes: booking.notes,
          board: booking.board,
          chatLog: booking.chatLog.slice(-200),
          otherAlreadyPresent,
        })

        if (otherAlreadyPresent) {
          // Tell the peer already in the room to kick off the WebRTC offer
          socket.to(bookingId).emit("peer-joined", { username: socket.user.username })
        }
      } catch {
        socket.emit("error-message", "Could not join this session")
      }
    })

    // ---- WebRTC signaling relay (2-party mesh - just forward to the other side) ----
    socket.on("webrtc-offer", (payload) => {
      if (!socket.data.bookingId) return
      socket.to(socket.data.bookingId).emit("webrtc-offer", payload)
    })
    socket.on("webrtc-answer", (payload) => {
      if (!socket.data.bookingId) return
      socket.to(socket.data.bookingId).emit("webrtc-answer", payload)
    })
    socket.on("webrtc-ice-candidate", (payload) => {
      if (!socket.data.bookingId) return
      socket.to(socket.data.bookingId).emit("webrtc-ice-candidate", payload)
    })

    // ---- Screen share status (just a UI indicator for the other party) ----
    socket.on("screen-share-status", ({ sharing }) => {
      if (!socket.data.bookingId) return
      socket.to(socket.data.bookingId).emit("screen-share-status", {
        username: socket.user.username,
        sharing: Boolean(sharing),
      })
    })

    // ---- Real-time chat, persisted onto the booking doc ----
    socket.on("chat-message", async ({ text }) => {
      if (!socket.data.bookingId || !text || !text.trim()) return
      const entry = { sender: socket.user._id, text: text.trim().slice(0, 1000), sentAt: new Date() }
      try {
        await Booking.findByIdAndUpdate(socket.data.bookingId, { $push: { chatLog: entry } })
      } catch {
        // best-effort persistence - the live message still gets delivered below
      }
      io.to(socket.data.bookingId).emit("chat-message", {
        text: entry.text,
        sentAt: entry.sentAt,
        senderId: socket.user._id,
        senderUsername: socket.user.username,
      })
    })

    // ---- Shared notes panel - relay live, persist in the background ----
    socket.on("notes-update", async ({ notes }) => {
      if (!socket.data.bookingId || typeof notes !== "string") return
      const trimmed = notes.slice(0, 20000)
      socket.to(socket.data.bookingId).emit("notes-update", { notes: trimmed })
      try {
        await Booking.findByIdAndUpdate(socket.data.bookingId, { notes: trimmed })
      } catch {}
    })

    // ---- Whiteboard - mentor-only, enforced here regardless of client UI ----
    socket.on("board-stroke", async (stroke) => {
      if (!socket.data.bookingId || !socket.data.isMentor) return
      if (!stroke || !Array.isArray(stroke.points) || stroke.points.length === 0) return
      const safeStroke = {
        points: stroke.points.slice(0, 2000).map((p) => ({ x: Number(p.x), y: Number(p.y) })),
        color: typeof stroke.color === "string" ? stroke.color.slice(0, 20) : "#0B3D3D",
        width: Number(stroke.width) || 3,
        tool: stroke.tool === "eraser" ? "eraser" : "pen",
      }
      socket.to(socket.data.bookingId).emit("board-stroke", safeStroke)
      try {
        await Booking.findByIdAndUpdate(socket.data.bookingId, { $push: { board: safeStroke } })
      } catch {}
    })

    socket.on("board-clear", async () => {
      if (!socket.data.bookingId || !socket.data.isMentor) return
      socket.to(socket.data.bookingId).emit("board-clear")
      try {
        await Booking.findByIdAndUpdate(socket.data.bookingId, { board: [] })
      } catch {}
    })

    // ---- Ending the session - either party can end it. Mirrors the manual
    // "Mark as Completed" REST action, so both paths converge on the same
    // booking.status = "completed" outcome, and both notify the other side. ----
    socket.on("end-session", async () => {
      if (!socket.data.bookingId) return
      try {
        const booking = await Booking.findByIdAndUpdate(
          socket.data.bookingId,
          { status: "completed", liveEndedAt: new Date() },
          { new: true }
        )
        if (booking) {
          const uid = socket.user._id.toString()
          const otherPartyId = booking.mentor.toString() === uid ? booking.learner : booking.mentor
          await notify({
            user: otherPartyId,
            type: "session_completed",
            title: "Session completed",
            message: `${socket.user.username} ended the live session. Leave them feedback when you're ready.`,
            link: `/session/${booking._id}`,
            relatedBooking: booking._id,
          })
        }
      } catch {}
      io.to(socket.data.bookingId).emit("session-ended")
    })

    socket.on("leave-room", () => handleLeave(socket))
    socket.on("disconnect", () => handleLeave(socket))
  })

  async function handleLeave(socket) {
    const bookingId = socket.data.bookingId
    if (!bookingId) return
    await removeParticipant(bookingId, socket.user._id.toString())
    socket.to(bookingId).emit("peer-left")
    socket.data.bookingId = null
  }

  console.log(`Socket.io ready${isUsingRedis() ? " (Redis-backed presence)" : " (in-memory presence)"}`)

  return io
}
