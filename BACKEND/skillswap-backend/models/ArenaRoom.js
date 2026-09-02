import mongoose from "mongoose"

// ---------------------------------------------------------------------------
// Code Arena - a separate module from the mentor/learner booking system.
// This model is deliberately just the *persistent roster/metadata* for a
// room. The live, second-by-second state (who's typing what, cursor
// positions, video/audio) never touches Mongo - that all lives in the
// in-memory Yjs doc + Socket.io layer in socket/arenaSocket.js, for the same
// reason Phase F doesn't persist every video frame. `lastCode` and `notes`
// are periodic snapshots so a room can be resumed later (e.g. everyone left
// and comes back, or the server restarts) without losing everything.
// ---------------------------------------------------------------------------
const arenaRoomSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Room title is required"],
      trim: true,
      maxlength: 80,
    },
    // Optional problem/challenge description shown to everyone in the room -
    // free text, not tied to the verification problemBank on purpose (that
    // bank is for graded solo assessments; this is open-ended collaboration).
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    language: {
      type: String,
      enum: ["javascript"], // matches the sandbox's current single-language support
      default: "javascript",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    participants: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    maxParticipants: {
      type: Number,
      min: 2,
      max: 6,
      default: 4,
    },
    status: {
      type: String,
      enum: ["open", "closed"],
      default: "open",
      index: true,
    },
    // Periodic snapshots so the room survives everyone leaving / a server restart
    lastCode: {
      type: String,
      default: "",
    },
    notes: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
)

const ArenaRoom = mongoose.model("ArenaRoom", arenaRoomSchema)

export default ArenaRoom
