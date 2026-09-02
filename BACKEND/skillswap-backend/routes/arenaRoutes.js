import express from "express"
import { createRoom, listRooms, getRoomById, joinRoom, closeRoom } from "../controllers/arenaController.js"
import { protect } from "../middleware/authMiddleware.js"

const router = express.Router()

router.post("/", protect, createRoom)
router.get("/", protect, listRooms)
router.get("/:id", protect, getRoomById)
router.put("/:id/join", protect, joinRoom)
router.put("/:id/close", protect, closeRoom)

export default router
