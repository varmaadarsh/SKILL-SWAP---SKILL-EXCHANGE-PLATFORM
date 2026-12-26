let ioInstance = null

export function setSocketIO(io) {
  ioInstance = io
}

export function getSocketIO() {
  return ioInstance
}

export function emitToUser(userId, event, payload) {
  if (!ioInstance || !userId) return
  ioInstance.to(userId.toString()).emit(event, payload)
}
