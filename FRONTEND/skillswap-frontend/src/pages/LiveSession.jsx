import { useEffect, useRef, useState, useCallback } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import DashboardShell from "../components/DashboardShell.jsx"
import Tabs from "../components/Tabs.jsx"
import ChatPanel from "../components/ChatPanel.jsx"
import NotesPanel from "../components/NotesPanel.jsx"
import Whiteboard from "../components/Whiteboard.jsx"
import FeedbackModal from "../components/FeedbackModal.jsx"
import { Button, Banner } from "../components/FormField.jsx"
import { useAuth } from "../context/AuthContext.jsx"
import api from "../api/axios.js"
import { getSocket, teardownSocket } from "../api/socket.js"

// STUN/TURN config — configure VITE_TURN_URL + VITE_TURN_USERNAME + VITE_TURN_CREDENTIAL
// for production to handle symmetric NAT / corporate firewalls.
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
  { id: "chat", label: "💬 Chat" },
  { id: "notes", label: "📝 Notes" },
  { id: "board", label: "🖌 Board" },
]

// ── Helpers ──────────────────────────────────────────────────────────────────
const formatElapsed = (seconds) => {
  const h = Math.floor(seconds / 3600)
  const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")
  const s = String(seconds % 60).padStart(2, "0")
  return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`
}

const formatCountdown = (ms) => {
  if (ms <= 0) return null
  const totalSec = Math.floor(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}

// ── Main router ───────────────────────────────────────────────────────────────
const LiveSession = () => {
  const { id } = useParams()
  const { user } = useAuth()

  const [booking, setBooking] = useState(null)
  const [isMentor, setIsMentor] = useState(false)
  const [loadError, setLoadError] = useState("")

  useEffect(() => {
    api
      .get(`/bookings/${id}`)
      .then(({ data }) => {
        setBooking(data.booking)
        setIsMentor(data.isMentor)
      })
      .catch((err) => setLoadError(err.response?.data?.message || "Could not load this session"))
  }, [id])

  if (loadError) {
    return (
      <DashboardShell>
        <Banner type="error">{loadError}</Banner>
        <Link to="/dashboard" className="font-body text-sm text-coral hover:underline">
          ← Back to Dashboard
        </Link>
      </DashboardShell>
    )
  }

  if (!booking) {
    return (
      <DashboardShell>
        <p className="font-body text-moss">Loading…</p>
      </DashboardShell>
    )
  }

  const otherUser = isMentor ? booking.learner : booking.mentor

  if (booking.status === "confirmed") {
    return <LiveRoom bookingId={id} booking={booking} isMentor={isMentor} otherUser={otherUser} currentUserId={user?.id} />
  }

  if (booking.status === "completed") {
    return (
      <SessionSummary
        bookingId={id}
        booking={booking}
        isMentor={isMentor}
        otherUser={otherUser}
        currentUserId={user?.id}
      />
    )
  }

  return (
    <DashboardShell>
      <Banner type="info">
        This session ({booking.status}) isn't open for a live room. Only confirmed bookings can be joined, and
        completed ones can be reviewed afterwards.
      </Banner>
      <Link to="/dashboard" className="font-body text-sm text-coral hover:underline">
        ← Back to Dashboard
      </Link>
    </DashboardShell>
  )
}

// ── Control button ────────────────────────────────────────────────────────────
const CtrlBtn = ({ onClick, active = true, danger = false, title, children }) => (
  <button
    onClick={onClick}
    title={title}
    className={`
      flex flex-col items-center gap-1 px-4 py-2.5 rounded-xl transition-all duration-150 select-none
      ${danger
        ? "bg-red-600 hover:bg-red-500 text-white"
        : active
          ? "bg-white/10 hover:bg-white/20 text-white"
          : "bg-red-500/20 hover:bg-red-500/30 text-red-400 ring-1 ring-red-500/50"
      }
    `}
  >
    {children}
  </button>
)

// ── LIVE ROOM (Zoom-style full-screen) ────────────────────────────────────────
const LiveRoom = ({ bookingId, booking, isMentor: isMentorProp, otherUser, currentUserId }) => {
  const navigate = useNavigate()

  const [isMentor, setIsMentor] = useState(isMentorProp)

  const [connectionState, setConnectionState] = useState("connecting") // connecting | joined | ended | error
  const [connectionError, setConnectionError] = useState("")
  const [activeTab, setActiveTab] = useState("chat")
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const [messages, setMessages] = useState([])
  const [notes, setNotes] = useState("")
  const [boardStrokes, setBoardStrokes] = useState([])

  const [micOn, setMicOn] = useState(true)
  const [camOn, setCamOn] = useState(true)
  const [sharing, setSharing] = useState(false)
  const [peerConnected, setPeerConnected] = useState(false)
  const [peerUsername, setPeerUsername] = useState("")
  const [peerSharing, setPeerSharing] = useState(false)

  const [elapsed, setElapsed] = useState(0)
  const [showFeedback, setShowFeedback] = useState(false)
  const [showControls, setShowControls] = useState(true)
  const hideControlsTimer = useRef(null)

  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const localStreamRef = useRef(null)  // camera+mic stream — always alive
  const screenStreamRef = useRef(null) // active screen-share stream (null when not sharing)
  const cameraTrackRef = useRef(null)
  const pcRef = useRef(null)
  const socketRef = useRef(null)

  // Auto-hide controls bar after 4s of mouse idle (Zoom-style)
  const resetHideTimer = useCallback(() => {
    setShowControls(true)
    clearTimeout(hideControlsTimer.current)
    hideControlsTimer.current = setTimeout(() => setShowControls(false), 4000)
  }, [])

  useEffect(() => {
    resetHideTimer()
    return () => clearTimeout(hideControlsTimer.current)
  }, [resetHideTimer])

  const closePeerConnection = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close()
      pcRef.current = null
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null
    }
  }, [])

  const createPeerConnection = useCallback(() => {
    closePeerConnection()
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })
    pc.onicecandidate = (e) => {
      if (e.candidate) socketRef.current?.emit("webrtc-ice-candidate", { candidate: e.candidate })
    }
    pc.ontrack = (e) => {
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = e.streams[0]
      setPeerConnected(true)
    }
    pc.onconnectionstatechange = () => {
      if (["disconnected", "failed", "closed"].includes(pc.connectionState)) setPeerConnected(false)
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => pc.addTrack(track, localStreamRef.current))
    }
    return pc
  }, [closePeerConnection])

  useEffect(() => {
    let cancelled = false

    const setup = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return }
        localStreamRef.current = stream
        cameraTrackRef.current = stream.getVideoTracks()[0]
        if (localVideoRef.current) localVideoRef.current.srcObject = stream
      } catch {
        setConnectionError(
          "Couldn't access your camera/microphone — check browser permissions. Chat, notes, and whiteboard still work."
        )
      }

      if (cancelled) return

      const socket = getSocket()
      socketRef.current = socket
      socket.connect()

      socket.on("connect", () => socket.emit("join-room", { bookingId }))

      socket.on("joined", (data) => {
        setConnectionState("joined")
        if (typeof data.isMentor === "boolean") setIsMentor(data.isMentor)
        setNotes(data.notes || "")
        setBoardStrokes(data.board || [])
        setMessages(
          (data.chatLog || []).map((m) => ({
            text: m.text,
            sentAt: m.sentAt,
            senderId: m.sender,
            senderUsername: undefined,
          }))
        )
      })

      socket.on("peer-joined", async ({ username }) => {
        setPeerUsername(username)
        const pc = createPeerConnection()
        pcRef.current = pc
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        socket.emit("webrtc-offer", { sdp: offer })
      })

      socket.on("webrtc-offer", async ({ sdp }) => {
        const pc = createPeerConnection()
        pcRef.current = pc
        await pc.setRemoteDescription(new RTCSessionDescription(sdp))
        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)
        socket.emit("webrtc-answer", { sdp: answer })
      })

      socket.on("webrtc-answer", async ({ sdp }) => {
        if (pcRef.current) await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp))
      })

      socket.on("webrtc-ice-candidate", async ({ candidate }) => {
        try {
          if (pcRef.current && candidate) await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate))
        } catch { /* benign duplicate/late candidate */ }
      })

      socket.on("peer-left", () => {
        setPeerConnected(false)
        setPeerUsername("")
        closePeerConnection()
      })

      socket.on("screen-share-status", ({ sharing: s }) => setPeerSharing(s))
      socket.on("chat-message", (msg) => setMessages((m) => [...m, msg]))
      socket.on("notes-update", ({ notes: n }) => setNotes(n))
      socket.on("board-stroke", (stroke) => setBoardStrokes((b) => [...b, stroke]))
      socket.on("board-clear", () => setBoardStrokes([]))
      socket.on("session-ended", () => { setConnectionState("ended"); setShowFeedback(true) })
      socket.on("error-message", (msg) => { setConnectionState("error"); setConnectionError(msg) })
    }

    setup()

    return () => {
      cancelled = true
      const socket = socketRef.current
      if (socket) { socket.emit("leave-room"); socket.removeAllListeners() }
      teardownSocket()
      closePeerConnection()
      // Stop screen share if active
      screenStreamRef.current?.getTracks().forEach((t) => t.stop())
      screenStreamRef.current = null
      localStreamRef.current?.getTracks().forEach((t) => t.stop())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingId, closePeerConnection, createPeerConnection])

  // Elapsed timer once joined
  useEffect(() => {
    if (connectionState !== "joined") return
    const t = setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [connectionState])

  const handleToggleMic = () => {
    const track = localStreamRef.current?.getAudioTracks()[0]
    if (track) { track.enabled = !track.enabled; setMicOn(track.enabled) }
  }

  const handleToggleCam = () => {
    const track = localStreamRef.current?.getVideoTracks()[0]
    if (track) { track.enabled = !track.enabled; setCamOn(track.enabled) }
  }

  const handleToggleScreenShare = async () => {
    if (!sharing) {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true })
        const screenTrack = screenStream.getVideoTracks()[0]
        // Replace the video track sent to the peer
        const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === "video")
        if (sender) await sender.replaceTrack(screenTrack)
        // Store the screen stream but keep localVideoRef on the CAMERA feed
        // so we don't show the screen share in the local PiP (avoids duplication)
        screenStreamRef.current = screenStream
        // When the user stops sharing via the browser's native stop button
        screenTrack.onended = () => stopSharing()
        socketRef.current?.emit("screen-share-status", { sharing: true })
        setSharing(true)
      } catch { /* user cancelled the picker */ }
    } else {
      stopSharing()
    }
  }

  // Extracted so both the button and screenTrack.onended use the same path
  const stopSharing = async () => {
    // Stop all screen tracks
    screenStreamRef.current?.getTracks().forEach((t) => t.stop())
    screenStreamRef.current = null
    // Restore camera track to peer connection
    const camTrack = cameraTrackRef.current
    const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === "video")
    if (sender && camTrack) await sender.replaceTrack(camTrack)
    // localVideoRef was never touched — it stays on localStreamRef (camera)
    socketRef.current?.emit("screen-share-status", { sharing: false })
    setSharing(false)
  }

  const handleSendMessage = (text) => socketRef.current?.emit("chat-message", { text })
  const handleNotesChange = (n) => { setNotes(n); socketRef.current?.emit("notes-update", { notes: n }) }
  const handleStrokeComplete = (stroke) => { setBoardStrokes((b) => [...b, stroke]); socketRef.current?.emit("board-stroke", stroke) }
  const handleClearBoard = () => { setBoardStrokes([]); socketRef.current?.emit("board-clear") }
  const handleEndSession = () => socketRef.current?.emit("end-session")
  const handleFeedbackSubmit = async ({ rating, comment }) => {
    await api.post(`/bookings/${bookingId}/feedback`, { rating, comment })
  }

  const myName = isMentor ? (booking.mentor?.username || "You") : (booking.learner?.username || "You")
  const theirName = peerUsername || otherUser?.username || "Waiting…"
  const skillTitle = booking.skill?.title || "Live Session"

  return (
    <div
      className="fixed inset-0 bg-gray-950 flex flex-col overflow-hidden z-50"
      onMouseMove={resetHideTimer}
      onClick={resetHideTimer}
    >
      {/* ── Feedback Modal ── */}
      {showFeedback && otherUser && (
        <FeedbackModal
          otherUsername={otherUser.username}
          onSubmit={handleFeedbackSubmit}
          onSkip={() => navigate(isMentor ? "/teach" : "/learn")}
        />
      )}

      {/* ── Top bar ── */}
      <div
        className={`flex items-center justify-between px-5 py-3 bg-gray-900/80 backdrop-blur-sm border-b border-white/5 transition-opacity duration-300 ${
          showControls || sidebarOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-display text-white font-semibold text-sm">{skillTitle}</span>
          <span className="text-white/40 text-xs">with {theirName}</span>
        </div>
        <div className="flex items-center gap-4">
          {connectionState === "joined" && (
            <span className="font-mono text-emerald-400 text-xs tabular-nums">{formatElapsed(elapsed)}</span>
          )}
          {connectionState === "connecting" && (
            <span className="font-body text-white/50 text-xs animate-pulse">Connecting…</span>
          )}
          {connectionError && (
            <span className="font-body text-amber-400 text-xs max-w-xs truncate">{connectionError}</span>
          )}
        </div>
      </div>

      {/* ── Main video area ── */}
      <div className="flex flex-1 min-h-0 relative">
        {/* Remote video — full-size */}
        <div className="flex-1 relative bg-gray-950">
          {/* Remote video — full-size. Use contain when peer is sharing so full screen is visible */}
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className={`w-full h-full transition-all ${peerSharing ? "object-contain" : "object-cover"}`}
          />

          {/* Waiting overlay when peer not connected */}
          {!peerConnected && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
              <div className="w-20 h-20 rounded-full bg-gray-800 flex items-center justify-center text-4xl">
                {theirName?.[0]?.toUpperCase() || "?"}
              </div>
              <p className="font-body text-white/60 text-sm">
                {connectionState === "connecting" ? "Joining room…" : `Waiting for ${theirName} to join…`}
              </p>
              <div className="flex gap-1.5">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-2 h-2 rounded-full bg-white/30 animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Peer name label */}
          {peerConnected && (
            <div className="absolute bottom-4 left-4">
              <span className="font-mono text-xs text-white bg-black/50 backdrop-blur-sm rounded-lg px-3 py-1.5">
                {theirName} {peerSharing && "🖥 sharing screen"}
              </span>
            </div>
          )}

          {/* Local video — PiP bottom-right */}
          <div className="absolute bottom-4 right-4 w-44 sm:w-52 rounded-2xl overflow-hidden shadow-2xl ring-2 ring-white/10 bg-gray-900 aspect-video group">
            <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
            {!camOn && !sharing && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
                <span className="font-body text-xs text-white/50">Camera off</span>
              </div>
            )}
            <span className="absolute bottom-1.5 left-2 font-mono text-[10px] text-white bg-black/50 rounded px-1.5 py-0.5">
              You {sharing && "🖥"}
            </span>
          </div>
        </div>

        {/* ── Sidebar Panel (Chat / Notes / Whiteboard) ── */}
        <div
          className={`flex flex-col bg-gray-900 border-l border-white/10 transition-all duration-300 ease-in-out overflow-hidden ${
            sidebarOpen ? "w-80 sm:w-96" : "w-0"
          }`}
        >
          {sidebarOpen && (
            <div className="flex flex-col h-full p-4">
              <div className="flex items-center justify-between mb-3">
                <Tabs tabs={PANEL_TABS} active={activeTab} onChange={setActiveTab} dark />
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="text-white/40 hover:text-white/70 text-lg ml-2 shrink-0 transition-colors"
                  title="Close panel"
                >
                  ✕
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-hidden">
                {activeTab === "chat" && (
                  <ChatPanel
                    messages={messages}
                    onSend={handleSendMessage}
                    currentUserId={currentUserId}
                    dark
                  />
                )}
                {activeTab === "notes" && (
                  <NotesPanel notes={notes} onChange={handleNotesChange} dark />
                )}
                {activeTab === "board" && (
                  <Whiteboard
                    strokes={boardStrokes}
                    canDraw={isMentor}
                    onStrokeComplete={handleStrokeComplete}
                    onClear={handleClearBoard}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Bottom controls bar (Zoom-style) ── */}
      <div
        className={`flex items-center justify-between gap-3 px-6 py-4 bg-gray-900/90 backdrop-blur-sm border-t border-white/5
          transition-all duration-300 ${showControls || sidebarOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"}`}
      >
        {/* Left — mic + cam + screen share */}
        <div className="flex items-center gap-2">
          <CtrlBtn onClick={handleToggleMic} active={micOn} title={micOn ? "Mute" : "Unmute"}>
            <span className="text-xl">{micOn ? "🎙" : "🔇"}</span>
            <span className="text-[10px] font-mono">{micOn ? "Mute" : "Unmute"}</span>
          </CtrlBtn>
          <CtrlBtn onClick={handleToggleCam} active={camOn} title={camOn ? "Stop Video" : "Start Video"}>
            <span className="text-xl">{camOn ? "📹" : "📷"}</span>
            <span className="text-[10px] font-mono">{camOn ? "Stop Video" : "Start Video"}</span>
          </CtrlBtn>
          <CtrlBtn onClick={handleToggleScreenShare} active={!sharing} title={sharing ? "Stop Sharing" : "Share Screen"}>
            <span className="text-xl">{sharing ? "🛑" : "🖥️"}</span>
            <span className="text-[10px] font-mono">{sharing ? "Stop Share" : "Share Screen"}</span>
          </CtrlBtn>
        </div>

        {/* Center — session title + elapsed */}
        <div className="text-center hidden sm:block">
          <p className="font-display text-white/80 text-sm leading-tight">{skillTitle}</p>
          {connectionState === "joined" && (
            <p className="font-mono text-emerald-400 text-xs tabular-nums">{formatElapsed(elapsed)}</p>
          )}
        </div>

        {/* Right — chat toggle + end call */}
        <div className="flex items-center gap-2">
          <CtrlBtn
            onClick={() => {
              setSidebarOpen((o) => !o)
              resetHideTimer()
            }}
            title="Chat, Notes & Whiteboard"
          >
            <span className="text-xl">{sidebarOpen ? "✕" : "💬"}</span>
            <span className="text-[10px] font-mono">Panel</span>
          </CtrlBtn>
          {connectionState === "joined" && (
            <CtrlBtn onClick={handleEndSession} danger title="End Session">
              <span className="text-xl">📵</span>
              <span className="text-[10px] font-mono">End</span>
            </CtrlBtn>
          )}
        </div>
      </div>
    </div>
  )
}

// ── SESSION SUMMARY — completed booking read-only review ──────────────────────
const SessionSummary = ({ bookingId, booking, isMentor, otherUser, currentUserId }) => {
  const [activeTab, setActiveTab] = useState("chat")

  const alreadyGaveFeedback = (booking.feedback || []).some(
    (f) => (f.from?._id || f.from)?.toString() === currentUserId
  )
  const [showFeedback, setShowFeedback] = useState(!alreadyGaveFeedback)

  const messages = (booking.chatLog || []).map((m) => {
    const senderId = (m.sender?._id || m.sender)?.toString()
    const senderUsername =
      senderId === (booking.mentor?._id || booking.mentor)?.toString()
        ? booking.mentor?.username
        : booking.learner?.username
    return { text: m.text, sentAt: m.sentAt, senderId, senderUsername }
  })

  const handleFeedbackSubmit = async ({ rating, comment }) => {
    await api.post(`/bookings/${bookingId}/feedback`, { rating, comment })
  }

  return (
    <DashboardShell>
      {showFeedback && otherUser && (
        <FeedbackModal
          otherUsername={otherUser.username}
          onSubmit={handleFeedbackSubmit}
          onSkip={() => setShowFeedback(false)}
        />
      )}

      <Link
        to={isMentor ? "/teach" : "/learn"}
        className="font-body text-sm text-moss hover:text-coral transition-colors mb-6 inline-block"
      >
        ← Back to Dashboard
      </Link>

      <h1 className="font-display text-2xl text-ink mb-1">
        {booking.skill?.title} — with {otherUser?.username}
      </h1>
      <p className="font-body text-xs text-moss mb-6">
        This session has ended.{" "}
        {!alreadyGaveFeedback && (
          <button onClick={() => setShowFeedback(true)} className="text-coral hover:underline">
            Leave feedback
          </button>
        )}
      </p>

      <div className="max-w-xl bg-white border border-paper-dim rounded-2xl p-5">
        <Tabs tabs={PANEL_TABS} active={activeTab} onChange={setActiveTab} />
        {activeTab === "chat" && <ChatPanel messages={messages} onSend={() => {}} currentUserId={currentUserId} readOnly />}
        {activeTab === "notes" && <NotesPanel notes={booking.notes || ""} onChange={() => {}} readOnly />}
        {activeTab === "board" && <Whiteboard strokes={booking.board || []} canDraw={false} onStrokeComplete={() => {}} onClear={() => {}} />}
      </div>
    </DashboardShell>
  )
}

export default LiveSession
