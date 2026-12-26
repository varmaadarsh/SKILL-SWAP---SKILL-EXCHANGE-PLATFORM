import mongoose from "mongoose"

const messageSchema = new mongoose.Schema(
  {
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, default: "", trim: true, maxlength: 4000 },
    attachments: [
      {
        url: { type: String, required: true },
        originalName: { type: String, default: "" },
        mimeType: { type: String, default: "" },
        fileSize: { type: Number, default: 0 },
        storage: { type: String, enum: ["cloudinary", "local"], default: "local" },
      },
    ],
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
)

messageSchema.index({ conversation: 1, createdAt: 1 })

const Message = mongoose.model("Message", messageSchema)

export default Message
