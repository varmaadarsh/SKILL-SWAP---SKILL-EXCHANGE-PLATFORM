import mongoose from "mongoose"

const conversationSchema = new mongoose.Schema(
  {
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null },
    lastMessageText: { type: String, default: "" },
    lastMessageAt: { type: Date, default: Date.now, index: true },
    unreadCounts: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  { timestamps: true }
)

conversationSchema.index({ participants: 1 })

const Conversation = mongoose.model("Conversation", conversationSchema)

export default Conversation
