import * as Y from "yjs"
import { encodeAwarenessUpdate, applyAwarenessUpdate } from "y-protocols/awareness"

// Minimal hand-rolled Yjs "provider" that uses our existing Socket.io
// connection as the transport instead of y-websocket's dedicated server.
// Mirrors what the backend's socket/arenaSocket.js does on its side:
// local doc changes get emitted out, remote updates get applied in - tagged
// with a "remote" origin so applying them doesn't loop back out again.

export function bindYjsToSocket(ydoc, socket) {
  const onLocalUpdate = (update, origin) => {
    if (origin === "remote") return // don't re-broadcast updates that came from the network
    socket.emit("doc-update", Array.from(update)) // Uint8Array -> plain array, JSON-safe over Socket.io
  }
  ydoc.on("update", onLocalUpdate)

  const onRemoteUpdate = (update) => {
    Y.applyUpdate(ydoc, new Uint8Array(update), "remote")
  }
  socket.on("doc-update", onRemoteUpdate)

  return () => {
    ydoc.off("update", onLocalUpdate)
    socket.off("doc-update", onRemoteUpdate)
  }
}

export function bindAwarenessToSocket(awareness, socket) {
  const onLocalUpdate = ({ added, updated, removed }, origin) => {
    if (origin === "remote") return
    const changedClients = added.concat(updated, removed)
    const update = encodeAwarenessUpdate(awareness, changedClients)
    socket.emit("awareness-update", Array.from(update))
  }
  awareness.on("update", onLocalUpdate)

  const onRemoteUpdate = (update) => {
    applyAwarenessUpdate(awareness, new Uint8Array(update), "remote")
  }
  socket.on("awareness-update", onRemoteUpdate)

  return () => {
    awareness.off("update", onLocalUpdate)
    socket.off("awareness-update", onRemoteUpdate)
  }
}
