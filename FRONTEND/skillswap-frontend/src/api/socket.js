import { io } from "socket.io-client"

// Lazily creates one socket connection per live session visit. Kept separate
// from api/axios.js since this is a persistent connection, not a request/
// response call - the session room page owns connecting and disconnecting it.
let socket = null

export const getSocket = () => {
  if (socket) return socket
  const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000/api"
  const socketBase = apiBase.replace(/\/api\/?$/, "")
  const token = localStorage.getItem("skillswap_token")
  socket = io(socketBase, {
    auth: { token },
    autoConnect: false,
    reconnection: false,
    transports: ["websocket", "polling"],
  })
  return socket
}

export const teardownSocket = () => {
  if (socket) {
    socket.removeAllListeners()
    socket.disconnect()
    socket = null
  }
}
