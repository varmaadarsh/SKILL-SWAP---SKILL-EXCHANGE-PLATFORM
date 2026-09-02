import ArenaRoom from "../models/ArenaRoom.js"

const raise = (res, status, message) => {
  res.status(status)
  throw new Error(message)
}

// ---------------------------------------------------------------------------
// Code Arena REST surface - deliberately just room lifecycle (create, list,
// view, join, close). Everything that happens *inside* a live room (the
// collaborative doc, video signaling, chat, run-code) goes through the
// separate /arena Socket.io namespace in socket/arenaSocket.js, the same
// split the Phase F Live Session module uses between Booking REST routes and
// its own socket layer.
// ---------------------------------------------------------------------------

// @route   POST /api/code-arena
// @access  Private
export const createRoom = async (req, res, next) => {
  try {
    const { title, description, maxParticipants } = req.body
    if (!title || !title.trim()) raise(res, 400, "Room title is required")

    const room = await ArenaRoom.create({
      title: title.trim(),
      description: (description || "").trim(),
      maxParticipants: maxParticipants ? Number(maxParticipants) : 4,
      createdBy: req.user._id,
      participants: [{ user: req.user._id }],
    })

    const populated = await room.populate("createdBy", "username avatar")
    res.status(201).json({ success: true, room: populated })
  } catch (error) {
    next(error)
  }
}

// @route   GET /api/code-arena
// @desc    List open rooms (a lobby list) - anyone signed in can browse and join
// @access  Private
export const listRooms = async (req, res, next) => {
  try {
    const rooms = await ArenaRoom.find({ status: "open" })
      .populate("createdBy", "username avatar")
      .sort({ createdAt: -1 })
      .limit(50)

    res.status(200).json({
      success: true,
      rooms: rooms.map((r) => ({
        _id: r._id,
        title: r.title,
        description: r.description,
        createdBy: r.createdBy,
        participantCount: r.participants.length,
        maxParticipants: r.maxParticipants,
        status: r.status,
        createdAt: r.createdAt,
      })),
    })
  } catch (error) {
    next(error)
  }
}

// @route   GET /api/code-arena/:id
// @access  Private
export const getRoomById = async (req, res, next) => {
  try {
    const room = await ArenaRoom.findById(req.params.id)
      .populate("createdBy", "username avatar")
      .populate("participants.user", "username avatar")

    if (!room) raise(res, 404, "Room not found")
    res.status(200).json({ success: true, room })
  } catch (error) {
    next(error)
  }
}

// @route   PUT /api/code-arena/:id/join
// @desc    Add the current user to the room's roster (idempotent), enforcing
//          the participant cap. The actual live "entering" of the room
//          happens over the socket - this just secures a seat first.
// @access  Private
export const joinRoom = async (req, res, next) => {
  try {
    const room = await ArenaRoom.findById(req.params.id)
    if (!room) raise(res, 404, "Room not found")
    if (room.status !== "open") raise(res, 400, "This room is closed")

    const alreadyIn = room.participants.some((p) => p.user.toString() === req.user._id.toString())
    if (!alreadyIn) {
      if (room.participants.length >= room.maxParticipants) {
        raise(res, 409, "This room is full")
      }
      room.participants.push({ user: req.user._id })
      await room.save()
    }

    const populated = await room.populate("participants.user", "username avatar")
    res.status(200).json({ success: true, room: populated })
  } catch (error) {
    next(error)
  }
}

// @route   PUT /api/code-arena/:id/close
// @access  Private (creator only)
export const closeRoom = async (req, res, next) => {
  try {
    const room = await ArenaRoom.findById(req.params.id)
    if (!room) raise(res, 404, "Room not found")
    if (room.createdBy.toString() !== req.user._id.toString()) {
      raise(res, 403, "Only the room's creator can close it")
    }
    room.status = "closed"
    await room.save()
    res.status(200).json({ success: true, message: "Room closed" })
  } catch (error) {
    next(error)
  }
}
