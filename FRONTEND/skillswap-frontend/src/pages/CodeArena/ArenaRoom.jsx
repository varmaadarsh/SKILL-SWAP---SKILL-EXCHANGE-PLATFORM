import { useEffect, useRef, useState, useCallback } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import * as Y from "yjs"
import { Awareness } from "y-protocols/awareness"
import DashboardShell from "../../components/DashboardShell.jsx"
import Tabs from "../../components/Tabs.jsx"
import ChatPanel from "../../components/ChatPanel.jsx"
import NotesPanel from "../../components/NotesPanel.jsx"
import { Button, Banner } from "../../components/FormField.jsx"
import CollaborativeEditor from "../../components/arena/CollaborativeEditor.jsx"
import ArenaVideoGrid from "../../components/arena/ArenaVideoGrid.jsx"
import { useAuth } from "../../context/AuthContext.jsx"
import { getArenaSocket, teardownArenaSocket } from "../../api/arenaSocket.js"
import { bindYjsToSocket, bindAwarenessToSocket } from "../../utils/yjsBridge.js"

// Same caveat as LiveSession.jsx: STUN alone won't traverse every NAT/
// firewall combination - a TURN server is needed for reliable connections
// across separate networks. See that file's comment for setup details.
const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  ...(import.meta.env.VITE_TURN_URL
    ? [
        {
          urls: import.meta.env.VITE_TURN_URL,
          username: import.meta.env.VITE_TURN_USERNAME,
          credential: import.meta.env.VITE_TURN_CREDENTIAL,
        },
      ]
    : []),
]

const PANEL_TABS = [
  { id: "chat", label: "Chat" },
  { id: "notes", label: "Notes" },
  { id: "output", label: "Output" },
]

const CURSOR_COLORS = ["#FF6B4A", "#0B3D3D", "#5B7B76", "#B45309", "#7C3AED", "#0891B2"]
const colorForUser = (userId) => {
  let hash = 0
  for (let i = 0; i < userId.length; i++) hash = (hash * 31 + userId.charCodeAt(i)) % CURSOR_COLORS.length
  return CURSOR_COLORS[hash]
}

const ArenaRoom = () => {
  const { id: roomId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [description, setDescription] = useState("")
  const [notes, setNotes] = useState("")
  const [chatMessages, setChatMessages] = useState([])
  const [activeTab, setActiveTab] = useState("chat")
  const [connectError, setConnectError] = useState("")
  const [connected, setConnected] = useState(false)

  const [camOn, setCamOn] = useState(true)
  const [micOn, setMicOn] = useState(true)
  const [sharing, setSharing] = useState(false)
  const [remotePeers, setRemotePeers] = useState([]) // [{ userId, username, stream, sharing }]

  const [running, setRunning] = useState(false)
  const [runOutput, setRunOutput] = useState(null) // { result, ranBy }

  const socketRef = useRef(null)
  const ydocRef = useRef(null)
  const awarenessRef = useRef(null)
  const localStreamRef = useRef(null)
  const cameraTrackRef = useRef(null) // kept aside so screen-share can restore it afterwards
  const peerConnectionsRef = useRef({}) // userId -> RTCPeerConnection
  const usernamesRef = useRef({}) // userId -> username, filled in as peers join/are seen

  // ---- Peer connection lifecycle (full mesh) ----
  const createPeerConnection = useCallback((peerId, isInitiator) => {
    const socket = socketRef.current
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })

    localStreamRef.current?.getTracks().forEach((track) => pc.addTrack(track, localStreamRef.current))

    pc.onicecandidate = (e) => {
      if (e.candidate) socket.emit("webrtc-ice-candidate", { to: peerId, candidate: e.candidate })
    }

    pc.ontrack = (e) => {
      setRemotePeers((prev) => {
        const exists = prev.find((p) => p.userId === peerId)
        const stream = e.streams[0]
        if (exists) return prev.map((p) => (p.userId === peerId ? { ...p, stream } : p))
        return [...prev, { userId: peerId, username: usernamesRef.current[peerId] || "Someone", stream }]
      })
    }

    peerConnectionsRef.current[peerId] = pc

    if (isInitiator) {
      pc.createOffer()
        .then((offer) => pc.setLocalDescription(offer).then(() => offer))
        .then((offer) => socket.emit("webrtc-offer", { to: peerId, offer }))
        .catch(() => {})
    }

    return pc
  }, [])

  const closePeerConnection = (peerId) => {
    peerConnectionsRef.current[peerId]?.close()
    delete peerConnectionsRef.current[peerId]
    setRemotePeers((prev) => prev.filter((p) => p.userId !== peerId))
  }

  // ---- Setup: media, socket, Yjs doc ----
  useEffect(() => {
    let cleanupYjs = () => {}
    let cleanupAwareness = () => {}
    let cancelled = false

    const setup = async () => {
      try {
        localStreamRef.current = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        cameraTrackRef.current = localStreamRef.current.getVideoTracks()[0] || null
      } catch {
        // Camera/mic denied or unavailable - still let them join with camOn/micOn off
        localStreamRef.current = new MediaStream()
        setCamOn(false)
        setMicOn(false)
      }
      if (cancelled) return

      const socket = getArenaSocket()
      socketRef.current = socket
      socket.connect()

      socket.on("connect", () => socket.emit("join", { roomId }))

      socket.on("joined", ({ docState, notes: roomNotes, description: roomDesc, existingPeers }) => {
        const ydoc = new Y.Doc()
        Y.applyUpdate(ydoc, new Uint8Array(docState))
        ydocRef.current = ydoc

        const awareness = new Awareness(ydoc)
        awareness.setLocalStateField("user", {
          name: user?.username || "Anonymous",
          color: colorForUser(user?.id || "me"),
        })
        awarenessRef.current = awareness

        cleanupYjs = bindYjsToSocket(ydoc, socket)
        cleanupAwareness = bindAwarenessToSocket(awareness, socket)

        setNotes(roomNotes || "")
        setDescription(roomDesc || "")
        setConnected(true)

        // We're the new arrival - initiate an offer to everyone already here
        existingPeers.forEach(({ userId, username }) => {
          usernamesRef.current[userId] = username
          createPeerConnection(userId, true)
        })
      })

      socket.on("peer-joined", ({ userId, username }) => {
        usernamesRef.current[userId] = username
      })

      socket.on("webrtc-offer", async ({ from, offer }) => {
        usernamesRef.current[from] = usernamesRef.current[from] || "Someone"
        const pc = createPeerConnection(from, false)
        await pc.setRemoteDescription(offer)
        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)
        socket.emit("webrtc-answer", { to: from, answer })
      })

      socket.on("webrtc-answer", async ({ from, answer }) => {
        try {
          await peerConnectionsRef.current[from]?.setRemoteDescription(answer)
        } catch {}
      })

      socket.on("webrtc-ice-candidate", async ({ from, candidate }) => {
        try {
          if (candidate) await peerConnectionsRef.current[from]?.addIceCandidate(new RTCIceCandidate(candidate))
        } catch {}
      })

      socket.on("peer-left", ({ userId }) => closePeerConnection(userId))

      socket.on("screen-share-status", ({ userId, sharing: isSharing }) => {
        setRemotePeers((prev) => prev.map((p) => (p.userId === userId ? { ...p, sharing: isSharing } : p)))
      })

      socket.on("chat-message", (msg) => setChatMessages((prev) => [...prev, msg]))

      socket.on("notes-update", ({ notes: n }) => setNotes(n))

      socket.on("run-started", () => {
        setRunning(true)
        setRunOutput(null)
        setActiveTab("output")
      })
      socket.on("run-result", ({ result, ranBy }) => {
        setRunning(false)
        setRunOutput({ result, ranBy })
      })

      socket.on("error-message", (msg) => setConnectError(msg))
      socket.on("connect_error", () => setConnectError("Could not connect to the room"))
    }

    setup()

    return () => {
      cancelled = true
      cleanupYjs()
      cleanupAwareness()
      socketRef.current?.emit("leave")
      teardownArenaSocket()
      Object.keys(peerConnectionsRef.current).forEach(closePeerConnection)
      localStreamRef.current?.getTracks().forEach((t) => t.stop())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId])

  // ---- Local media controls ----
  const toggleMic = () => {
    const track = localStreamRef.current?.getAudioTracks()[0]
    if (track) track.enabled = !track.enabled
    setMicOn((v) => !v)
  }

  const toggleCam = () => {
    const track = localStreamRef.current?.getVideoTracks()[0]
    if (track) track.enabled = !track.enabled
    setCamOn((v) => !v)
  }

  const toggleScreenShare = async () => {
    const socket = socketRef.current
    if (!sharing) {
      try {
        const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true })
        const screenTrack = displayStream.getVideoTracks()[0]

        Object.values(peerConnectionsRef.current).forEach((pc) => {
          const sender = pc.getSenders().find((s) => s.track?.kind === "video")
          sender?.replaceTrack(screenTrack)
        })

        screenTrack.onended = () => stopScreenShare()
        localStreamRef.current = new MediaStream([screenTrack, ...localStreamRef.current.getAudioTracks()])
        setSharing(true)
        socket.emit("screen-share-status", { sharing: true })
      } catch {
        // user cancelled the screen picker - no-op
      }
    } else {
      stopScreenShare()
    }
  }

  const stopScreenShare = () => {
    const socket = socketRef.current
    if (cameraTrackRef.current) {
      Object.values(peerConnectionsRef.current).forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track?.kind === "video")
        sender?.replaceTrack(cameraTrackRef.current)
      })
      localStreamRef.current = new MediaStream([cameraTrackRef.current, ...localStreamRef.current.getAudioTracks()])
    }
    setSharing(false)
    socket?.emit("screen-share-status", { sharing: false })
  }

  const handleSendChat = (text) => socketRef.current?.emit("chat-message", { text })
  const handleNotesChange = (n) => {
    setNotes(n)
    socketRef.current?.emit("notes-update", { notes: n })
  }
  const handleRunCode = () => socketRef.current?.emit("run-code")
  const handleLeave = () => navigate("/code-arena")

  if (connectError) {
    return (
      <DashboardShell>
        <Banner type="error">{connectError}</Banner>
        <Link to="/code-arena" className="font-body text-sm text-coral hover:underline">
          ← Back to Code Arena
        </Link>
      </DashboardShell>
    )
  }

  if (!connected) {
    return (
      <DashboardShell>
        <p className="font-body text-moss">Connecting to the room…</p>
      </DashboardShell>
    )
  }

  return (
    <DashboardShell>
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-coral mb-1">Code Arena</p>
          {description && <p className="font-body text-sm text-moss max-w-xl">{description}</p>}
        </div>
        <Button variant="outline" className="w-auto px-5 shrink-0" onClick={handleLeave}>
          Leave Room
        </Button>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-4">
          <ArenaVideoGrid
            localStream={localStreamRef.current}
            camOn={camOn}
            sharing={sharing}
            localUsername={user?.username}
            peers={remotePeers}
          />

          <div className="flex gap-3">
            <button
              onClick={toggleMic}
              className={`font-body text-sm px-4 py-2 rounded-lg border transition-colors ${
                micOn ? "border-paper-dim text-ink hover:bg-paper" : "border-coral bg-coral/10 text-coral-dim"
              }`}
            >
              {micOn ? "🎙 Mute" : "🔇 Unmute"}
            </button>
            <button
              onClick={toggleCam}
              className={`font-body text-sm px-4 py-2 rounded-lg border transition-colors ${
                camOn ? "border-paper-dim text-ink hover:bg-paper" : "border-coral bg-coral/10 text-coral-dim"
              }`}
            >
              {camOn ? "📹 Stop Video" : "📷 Start Video"}
            </button>
            <button
              onClick={toggleScreenShare}
              className={`font-body text-sm px-4 py-2 rounded-lg border transition-colors ${
                sharing ? "border-coral bg-coral/10 text-coral-dim" : "border-paper-dim text-ink hover:bg-paper"
              }`}
            >
              {sharing ? "🛑 Stop Sharing" : "🖥️ Share Screen"}
            </button>
          </div>

          <div style={{ height: "420px" }}>
            <div className="flex items-center justify-between mb-2">
              <p className="font-body text-sm font-medium text-ink">Shared Editor</p>
              <Button variant="primary" className="w-auto px-5 py-2 text-sm" disabled={running} onClick={handleRunCode}>
                {running ? "Running…" : "▶ Run Code"}
              </Button>
            </div>
            <div style={{ height: "380px" }}>
              <CollaborativeEditor ydoc={ydocRef.current} awareness={awarenessRef.current} language="javascript" />
            </div>
          </div>
        </div>

        <div className="bg-white border border-paper-dim rounded-2xl p-5">
          <Tabs tabs={PANEL_TABS} active={activeTab} onChange={setActiveTab} />

          {activeTab === "chat" && (
            <ChatPanel messages={chatMessages} onSend={handleSendChat} currentUserId={user?.id} />
          )}

          {activeTab === "notes" && <NotesPanel notes={notes} onChange={handleNotesChange} />}

          {activeTab === "output" && (
            <div>
              {running && <p className="font-body text-sm text-moss">Running…</p>}
              {!running && !runOutput && (
                <p className="font-body text-xs text-moss/60 italic">
                  Nothing run yet — click "Run Code" above. Everyone in the room sees the same result.
                </p>
              )}
              {runOutput && (
                <div>
                  <p className="font-mono text-[11px] text-moss mb-2">ran by {runOutput.ranBy}</p>
                  {runOutput.result.fatalError ? (
                    <Banner type="error">{runOutput.result.fatalError}</Banner>
                  ) : (
                    <>
                      <pre className="font-mono text-xs bg-ink text-paper rounded-lg p-3 overflow-x-auto whitespace-pre-wrap min-h-[80px]">
                        {runOutput.result.output || "(no output)"}
                      </pre>
                      {runOutput.result.error && (
                        <p className="font-mono text-xs text-coral-dim mt-2">{runOutput.result.error}</p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  )
}

export default ArenaRoom
