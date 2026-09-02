import { io } from "socket.io-client"

// Code Arena's own Socket.io connection, on the separate "/arena" namespace
// (see backend socket/arenaSocket.js) - deliberately not sharing the
// api/socket.js singleton used by Live Session, so the two real-time modules
// can never cross-talk or fight over the same connection lifecycle.
let arenaSocket = null

export const getArenaSocket = () => {
  if (arenaSocket) return arenaSocket
  const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000/api"
  const socketBase = apiBase.replace(/\/api\/?$/, "")
  const token = localStorage.getItem("skillswap_token")
  arenaSocket = io(`${socketBase}/arena`, {
    auth: { token },
    autoConnect: false,
    transports: ["websocket", "polling"],
  })
  return arenaSocket
}

export const teardownArenaSocket = () => {
  if (arenaSocket) {
    arenaSocket.removeAllListeners()
    arenaSocket.disconnect()
    arenaSocket = null
  }
}
