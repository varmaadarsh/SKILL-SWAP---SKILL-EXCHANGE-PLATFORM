import express from "express"
import { protect } from "../middleware/authMiddleware.js"
import { uploadChatAttachment } from "../middleware/uploadMiddleware.js"
import {
  getOrCreateConversation,
  listConversations,
  listMessages,
  sendMessage,
  searchChatUsers,
} from "../controllers/chatController.js"

const router = express.Router()

router.use(protect)

router.get("/users", searchChatUsers)
router.get("/conversations", listConversations)
router.post("/conversations", getOrCreateConversation)
router.get("/conversations/:id/messages", listMessages)
router.post("/conversations/:id/messages", uploadChatAttachment.array("files", 4), sendMessage)

export default router
