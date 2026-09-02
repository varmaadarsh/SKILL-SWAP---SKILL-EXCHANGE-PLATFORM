import jwt from "jsonwebtoken"
import * as Y from "yjs"
import User from "../models/User.js"
import ArenaRoom from "../models/ArenaRoom.js"
import { runFreeform } from "../utils/codeSandbox.js"

// ---------------------------------------------------------------------------
// Code Arena - real-time layer, entirely separate module from Phase F's Live
// Session socket (socket/index.js). Runs on its own Socket.io namespace
// ("/arena") on the same HTTP server/port, so it can't collide with Live
// Session's event names or room IDs even though both are booking-agnostic
// vs. Booking-scoped respectively.
//
// What this hand-rolls vs. what a real deployment might use:
//   - Yjs sync: this file acts as a minimal custom "provider" - each room
//     keeps one authoritative Y.Doc in memory (roomDocs), and updates are
//     relayed between clients as raw binary Yjs update messages over
//     Socket.io. This is the same job y-websocket's server does; we're just
//     using the transport we already have instead of standing up a second
//     WebSocket server on another port. For a production deployment across
//     multiple backend instances, this in-memory Map would need to move to
//     something shared (Redis pub/sub) - noted here the same way Phase F's
//     socket/index.js flags its own in-memory roomParticipants limitation.
//   - WebRTC: full-mesh (every participant connects directly to every
//     other), signaled point-to-point through this socket. Fine for the
//     small group sizes Arena rooms are capped at (2-6); a much larger
//     "hackathon leaderboard" scale would need an SFU instead of mesh.
//   - Chat/awareness are relay-only, not persisted - only `lastCode` and
//     `notes` get periodically snapshotted to Mongo (see persistence below).
// ---------------------------------------------------------------------------

const roomDocs = new Map() // roomId -> Y.Doc (authoritative merged doc)
const roomSockets = new Map() // roomId -> Map<userId, { socketId, username }>
const dirtyRooms = new Set() // roomIds with unsaved doc/notes changes

const getOrCreateDoc = async (roomId) => {
  if (roomDocs.has(roomId)) return roomDocs.get(roomId)

  const doc = new Y.Doc()
  try {
    const room = await ArenaRoom.findById(roomId).select("lastCode")
    if (room?.lastCode) {
      doc.getText("code").insert(0, room.lastCode)
    }
  } catch {
    // If Mongo lookup fails, just start from an empty doc rather than blocking the join
  }
  roomDocs.set(roomId, doc)
  return doc
}

// Periodic sweep: persist any room whose in-memory doc/notes changed since
// the last save, so a restart or everyone-leaves doesn't lose the session.
const SAVE_INTERVAL_MS = 10000
setInterval(async () => {
  for (const roomId of dirtyRooms) {
    dirtyRooms.delete(roomId)
    const doc = roomDocs.get(roomId)
    if (!doc) continue
    try {
      await ArenaRoom.findByIdAndUpdate(roomId, { lastCode: doc.getText("code").toString() })
    } catch {
      // best-effort - a failed periodic save just gets retried next cycle if it's still dirty
    }
  }
}, SAVE_INTERVAL_MS)

export function initArenaSocket(io) {
  const arenaIo = io.of("/arena")

  arenaIo.use(async (socket, next) => {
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

  arenaIo.on("connection", (socket) => {
    socket.on("join", async ({ roomId }) => {
      try {
        const room = await ArenaRoom.findById(roomId)
        if (!room) return socket.emit("error-message", "Room not found")
        if (room.status !== "open") return socket.emit("error-message", "This room is closed")

        const uid = socket.user._id.toString()
        const alreadyParticipant = room.participants.some((p) => p.user.toString() === uid)
        if (!alreadyParticipant) {
          if (room.participants.length >= room.maxParticipants) {
            return socket.emit("error-message", "This room is full")
          }
          room.participants.push({ user: socket.user._id })
          await room.save()
        }

        socket.data.roomId = roomId
        socket.join(roomId)

        if (!roomSockets.has(roomId)) roomSockets.set(roomId, new Map())
        const socketsInRoom = roomSockets.get(roomId)
        const existingPeers = [...socketsInRoom.entries()].map(([userId, info]) => ({
          userId,
          username: info.username,
        }))
        socketsInRoom.set(uid, { socketId: socket.id, username: socket.user.username })

        const doc = await getOrCreateDoc(roomId)

        socket.emit("joined", {
          docState: Array.from(Y.encodeStateAsUpdate(doc)), // Uint8Array -> plain array, JSON-safe over the wire
          notes: room.notes,
          description: room.description,
          existingPeers, // the new joiner initiates a WebRTC offer to each of these
        })

        socket.to(roomId).emit("peer-joined", { userId: uid, username: socket.user.username })
      } catch {
        socket.emit("error-message", "Could not join this room")
      }
    })

    // ---- Yjs collaborative doc sync ----
    socket.on("doc-update", (update) => {
      const roomId = socket.data.roomId
      if (!roomId) return
      const doc = roomDocs.get(roomId)
      if (!doc) return
      const buf = new Uint8Array(update)
      Y.applyUpdate(doc, buf, "remote-relay") // origin tag, unused here - kept for clarity if a doc.on("update") listener is added later
      dirtyRooms.add(roomId)
      socket.to(roomId).emit("doc-update", update) // relay verbatim to everyone else in the room
    })

    // ---- Cursor/selection presence (y-protocols/awareness payloads, opaque to us) ----
    socket.on("awareness-update", (update) => {
      const roomId = socket.data.roomId
      if (!roomId) return
      socket.to(roomId).emit("awareness-update", update)
    })

    // ---- WebRTC mesh signaling - point-to-point, routed by userId ----
    const relayToPeer = (event) => (payload) => {
      const roomId = socket.data.roomId
      if (!roomId || !payload?.to) return
      const targetSocketId = roomSockets.get(roomId)?.get(payload.to)?.socketId
      if (!targetSocketId) return
      arenaIo.to(targetSocketId).emit(event, { ...payload, from: socket.user._id.toString() })
    }
    socket.on("webrtc-offer", relayToPeer("webrtc-offer"))
    socket.on("webrtc-answer", relayToPeer("webrtc-answer"))
    socket.on("webrtc-ice-candidate", relayToPeer("webrtc-ice-candidate"))

    // ---- Screen share status (UI indicator only) ----
    socket.on("screen-share-status", ({ sharing }) => {
      const roomId = socket.data.roomId
      if (!roomId) return
      socket.to(roomId).emit("screen-share-status", { userId: socket.user._id.toString(), sharing: Boolean(sharing) })
    })

    // ---- Chat - relay only, not persisted (see module note above) ----
    socket.on("chat-message", ({ text }) => {
      const roomId = socket.data.roomId
      if (!roomId || !text || !text.trim()) return
      arenaIo.to(roomId).emit("chat-message", {
        text: text.trim().slice(0, 1000),
        sentAt: new Date(),
        senderId: socket.user._id,
        senderUsername: socket.user.username,
      })
    })

    // ---- Shared notes - relay live, snapshot to Mongo on the periodic sweep ----
    socket.on("notes-update", async ({ notes }) => {
      const roomId = socket.data.roomId
      if (!roomId || typeof notes !== "string") return
      const trimmed = notes.slice(0, 20000)
      socket.to(roomId).emit("notes-update", { notes: trimmed })
      try {
        await ArenaRoom.findByIdAndUpdate(roomId, { notes: trimmed })
      } catch {}
    })

    // ---- Shared "Run Code" - executes once on the server, broadcasts the
    // same result to everyone in the room so nobody has to run it themselves ----
    socket.on("run-code", async () => {
      const roomId = socket.data.roomId
      if (!roomId) return
      const doc = roomDocs.get(roomId)
      if (!doc) return
      const code = doc.getText("code").toString()
      arenaIo.to(roomId).emit("run-started", { ranBy: socket.user.username })
      const result = await runFreeform(code)
      arenaIo.to(roomId).emit("run-result", { result, ranBy: socket.user.username })
    })

    socket.on("leave", () => handleLeave(socket))
    socket.on("disconnect", () => handleLeave(socket))
  })

  function handleLeave(socket) {
    const roomId = socket.data.roomId
    if (!roomId) return
    const uid = socket.user._id.toString()

    const socketsInRoom = roomSockets.get(roomId)
    if (socketsInRoom) {
      socketsInRoom.delete(uid)
      if (socketsInRoom.size === 0) {
        roomSockets.delete(roomId)
        // Last one out - persist immediately rather than waiting for the
        // next sweep, then free the in-memory doc.
        const doc = roomDocs.get(roomId)
        if (doc) {
          ArenaRoom.findByIdAndUpdate(roomId, { lastCode: doc.getText("code").toString() }).catch(() => {})
          roomDocs.delete(roomId)
        }
        dirtyRooms.delete(roomId)
      }
    }

    socket.to(roomId).emit("peer-left", { userId: uid })
    socket.data.roomId = null
  }

  return arenaIo
}
