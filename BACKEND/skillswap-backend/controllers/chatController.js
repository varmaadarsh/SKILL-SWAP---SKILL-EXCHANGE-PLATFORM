import Conversation from "../models/Conversation.js"
import Message from "../models/Message.js"
import User from "../models/User.js"
import { saveUploadedFile } from "../config/storage.js"
import { emitToUser } from "../utils/socketRegistry.js"
import notify from "../utils/notify.js"

const raise = (res, status, message) => {
  res.status(status)
  throw new Error(message)
}

export const getOrCreateConversation = async (req, res, next) => {
  try {
    const { recipientId, courseId = null } = req.body
    if (!recipientId) raise(res, 400, "recipientId is required")
    if (String(recipientId) === req.user._id.toString()) {
      raise(res, 400, "You cannot start a conversation with yourself")
    }
    const recipient = await User.findById(recipientId).select("username fullName avatar role")
    if (!recipient) raise(res, 404, "Recipient not found")

    let conv = await Conversation.findOne({
      participants: { $all: [req.user._id, recipientId], $size: 2 },
    }).populate("participants", "username fullName avatar role")

    if (!conv) {
      conv = await Conversation.create({
        participants: [req.user._id, recipientId],
        course: courseId || null,
        lastMessageText: "",
        lastMessageAt: new Date(),
      })
      conv = await conv.populate("participants", "username fullName avatar role")
    }
    res.status(200).json({ success: true, conversation: conv })
  } catch (error) {
    next(error)
  }
}

export const listConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({ participants: req.user._id })
      .populate("participants", "username fullName avatar role")
      .populate("course", "title")
      .sort({ lastMessageAt: -1 })

    const uid = req.user._id.toString()
    const mapped = conversations.map((c) => {
      const obj = c.toObject()
      const unread = c.unreadCounts?.get ? (c.unreadCounts.get(uid) || 0) : 0
      return { ...obj, unreadCount: unread }
    })
    const totalUnread = mapped.reduce((sum, c) => sum + c.unreadCount, 0)
    res.status(200).json({ success: true, conversations: mapped, totalUnread })
  } catch (error) {
    next(error)
  }
}

export const listMessages = async (req, res, next) => {
  try {
    const conv = await Conversation.findById(req.params.id)
    if (!conv) raise(res, 404, "Conversation not found")
    const uid = req.user._id.toString()
    if (!conv.participants.some((p) => p.toString() === uid)) {
      raise(res, 403, "You are not part of this conversation")
    }

    const messages = await Message.find({ conversation: conv._id })
      .populate("sender", "username fullName avatar")
      .sort({ createdAt: 1 })
      .limit(200)

    // Mark messages read
    await Message.updateMany(
      { conversation: conv._id, sender: { $ne: req.user._id }, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    )
    conv.unreadCounts.set(uid, 0)
    await conv.save()
    emitToUser(uid, "chat:unread", { conversationId: conv._id, unreadCount: 0 })

    res.status(200).json({ success: true, messages })
  } catch (error) {
    next(error)
  }
}

export const sendMessage = async (req, res, next) => {
  try {
    const conv = await Conversation.findById(req.params.id)
    if (!conv) raise(res, 404, "Conversation not found")
    const uid = req.user._id.toString()
    if (!conv.participants.some((p) => p.toString() === uid)) {
      raise(res, 403, "You are not part of this conversation")
    }

    const text = (req.body.text || "").trim()
    const attachments = []
    if (Array.isArray(req.files) && req.files.length > 0) {
      for (const f of req.files) {
        const saved = await saveUploadedFile(f.buffer, f.originalname, f.mimetype, req.user._id)
        attachments.push({
          url: saved.url,
          originalName: f.originalname,
          mimeType: f.mimetype,
          fileSize: f.size,
          storage: saved.storage,
        })
      }
    }
    if (!text && attachments.length === 0) {
      raise(res, 400, "Message text or attachment is required")
    }

    const message = await Message.create({
      conversation: conv._id,
      sender: req.user._id,
      text,
      attachments,
      readBy: [req.user._id],
    })
    await message.populate("sender", "username fullName avatar")

    conv.lastMessageText = text || `Sent ${attachments.length} attachment(s)`
    conv.lastMessageAt = new Date()
    const notifyTargets = []
    for (const p of conv.participants) {
      const pid = p.toString()
      if (pid !== uid) {
        const nextUnread = (conv.unreadCounts.get(pid) || 0) + 1
        conv.unreadCounts.set(pid, nextUnread)
        notifyTargets.push({ pid, nextUnread })
      }
    }
    // Save BEFORE emitting sockets so clients refetching /chat/conversations see the updated unread count
    await conv.save()

    for (const { pid, nextUnread } of notifyTargets) {
      const recipientUser = await User.findById(pid).select("role")
      const chatLink = recipientUser?.role === "mentor" ? "/mentor/chat" : recipientUser?.role === "admin" ? "/admin" : "/learner/chat"
      emitToUser(pid, "chat:message", { conversationId: conv._id, message })
      emitToUser(pid, "chat:unread", { conversationId: conv._id, unreadCount: nextUnread })
      await notify({
        user: pid,
        type: "chat_message",
        title: `New message from ${req.user.fullName || req.user.username}`,
        message: conv.lastMessageText.slice(0, 120),
        link: chatLink,
      })
    }

    res.status(201).json({ success: true, message })
  } catch (error) {
    next(error)
  }
}

export const searchChatUsers = async (req, res, next) => {
  try {
    const q = (req.query.q || "").trim()
    const users = await User.find({
      _id: { $ne: req.user._id },
      accountStatus: "active",
      ...(q
        ? {
            $or: [
              { username: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") },
              { fullName: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") },
            ],
          }
        : {}),
    })
      .select("username fullName avatar role")
      .limit(20)
    res.status(200).json({ success: true, users })
  } catch (error) {
    next(error)
  }
}
