import { useEffect, useRef, useState, useCallback } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import {
  Mic, MicOff, Video, VideoOff, MonitorUp, MonitorOff, MessageSquare,
  Users, Hand, PhoneOff, LogOut, X, Clock, ShieldCheck, FileText,
} from "lucide-react"
import DashboardShell from "../components/DashboardShell.jsx"
import Tabs from "../components/Tabs.jsx"
import ChatPanel from "../components/ChatPanel.jsx"
import NotesPanel from "../components/NotesPanel.jsx"
import Whiteboard from "../components/Whiteboard.jsx"
import FeedbackModal from "../components/FeedbackModal.jsx"
import { Banner } from "../components/FormField.jsx"
import { useAuth } from "../context/AuthContext.jsx"
import api from "../api/axios.js"
import { getSocket, teardownSocket } from "../api/socket.js"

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
  { id: "participants", label: "People" },
  { id: "notes", label: "Notes" },
  { id: "board", label: "Board" },
]

const formatElapsed = (seconds) => {
  const h = Math.floor(seconds / 3600)
  const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")
  const s = String(seconds % 60).padStart(2, "0")
  return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`
}

const LiveSession = ({ mode = "booking" }) => {
  const { id } = useParams()
  const { user } = useAuth()
  const isClassMode = mode === "class"

  const [booking, setBooking] = useState(null)
  const [isMentor, setIsMentor] = useState(false)
  const [loadError, setLoadError] = useState("")
  const [preJoined, setPreJoined] = useState(false)
  const [initialMicOn, setInitialMicOn] = useState(true)
  const [initialCamOn, setInitialCamOn] = useState(true)

  useEffect(() => {
    setBooking(null)
    setLoadError("")
    const endpoint = isClassMode ? `/learning/classes/${id}` : `/bookings/${id}`
    api
      .get(endpoint)
      .then(({ data }) => {
        if (isClassMode) {
          const lc = data.liveClass
          setBooking({
            ...lc,
            skill: { title: lc.title || lc.course?.title || "Live Class" },
            learner: lc.learners?.[0] || null,
          })
          setIsMentor(data.isMentor)
        } else {
          setBooking(data.booking)
          setIsMentor(data.isMentor)
        }
      })
      .catch((err) => setLoadError(err.response?.data?.message || "Could not load this session"))
  }, [id, isClassMode])

  if (loadError) {
    return (
      <DashboardShell>
        <Banner type="error">{loadError}</Banner>
        <Link to={isMentor ? "/mentor/classes" : "/learner/classes"} className="font-body text-sm text-coral hover:underline">
          ← Back to Classes
        </Link>
      </DashboardShell>
    )
  }

  if (!booking) {
    return (
      <DashboardShell>
        <p className="font-body text-moss">Loading classroom…</p>
      </DashboardShell>
    )
  }

  const otherUser = isMentor ? booking.learner : booking.mentor
  const canJoinLive = isClassMode
    ? ["upcoming", "ongoing"].includes(booking.status)
    : booking.status === "confirmed"

  if (canJoinLive && !preJoined) {
    return (
      <PreJoinLobby
        title={booking.skill?.title || "Live Class"}
        subtitle={isMentor ? "You are the host mentor" : `Mentor: ${booking.mentor?.fullName || booking.mentor?.username || "Mentor"}`}
        initialMicOn={initialMicOn}
        initialCamOn={initialCamOn}
        onToggleMic={() => setInitialMicOn((v) => !v)}
        onToggleCam={() => setInitialCamOn((v) => !v)}
        onJoin={() => setPreJoined(true)}
        backTo={isMentor ? "/mentor/classes" : "/learner/classes"}
      />
    )
  }

  if (canJoinLive && preJoined) {
    return (
      <LiveRoom
        bookingId={id}
        isClassMode={isClassMode}
        booking={booking}
        isMentor={isMentor}
        otherUser={otherUser}
        currentUser={user}
        initialMicOn={initialMicOn}
        initialCamOn={initialCamOn}
      />
    )
  }

  if (booking.status === "completed") {
    return (
      <SessionSummary
        bookingId={id}
        isClassMode={isClassMode}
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
        This class ({booking.status}) has already ended or isn&apos;t open for joining.
      </Banner>
      <Link to={isMentor ? "/mentor/classes" : "/learner/classes"} className="font-body text-sm text-coral hover:underline">
        ← Back to Classes
      </Link>
    </DashboardShell>
  )
}

// ── PRE-JOIN LOBBY (Zoom-style camera & mic check before entering) ────────────
const PreJoinLobby = ({ title, subtitle, initialMicOn, initialCamOn, onToggleMic, onToggleCam, onJoin, backTo }) => {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [mediaErr, setMediaErr] = useState("")

  useEffect(() => {
    let active = true
    navigator.mediaDevices?.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        if (!active) { stream.getTracks().forEach((t) => t.stop()); return }
        streamRef.current = stream
        if (videoRef.current) videoRef.current.srcObject = stream
      })
      .catch(() => setMediaErr("Camera/microphone preview unavailable. You can still join and use chat, notes, and whiteboard."))
    return () => {
      active = false
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  useEffect(() => {
    const v = streamRef.current?.getVideoTracks()[0]
    if (v) v.enabled = initialCamOn
    const a = streamRef.current?.getAudioTracks()[0]
    if (a) a.enabled = initialMicOn
  }, [initialCamOn, initialMicOn])

  return (
    <div className="min-h-screen bg-[#0D1313] text-white flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-5 gap-6 items-center">
        <div className="lg:col-span-3 space-y-4">
          <div className="relative aspect-video rounded-3xl overflow-hidden bg-gray-900 border border-white/10 shadow-2xl">
            <video ref={videoRef} autoPlay muted playsInline className={`w-full h-full object-cover ${initialCamOn ? "" : "opacity-0"}`} />
            {!initialCamOn && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/60">
                <VideoOff className="w-10 h-10" />
                <span className="font-body text-sm">Camera is off</span>
              </div>
            )}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3">
              <button
                type="button"
                onClick={onToggleMic}
                className={`p-3.5 rounded-full transition-colors ${initialMicOn ? "bg-white/15 hover:bg-white/25 text-white" : "bg-red-600 hover:bg-red-500 text-white"}`}
                title={initialMicOn ? "Mute microphone" : "Unmute microphone"}
              >
                {initialMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </button>
              <button
                type="button"
                onClick={onToggleCam}
                className={`p-3.5 rounded-full transition-colors ${initialCamOn ? "bg-white/15 hover:bg-white/25 text-white" : "bg-red-600 hover:bg-red-500 text-white"}`}
                title={initialCamOn ? "Turn off camera" : "Turn on camera"}
              >
                {initialCamOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
              </button>
            </div>
          </div>
          {mediaErr && <p className="font-body text-xs text-amber-400 text-center">{mediaErr}</p>}
        </div>

        <div className="lg:col-span-2 bg-white/5 border border-white/10 rounded-3xl p-7 space-y-5">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-coral">Ready to Join?</span>
            <h1 className="font-display text-2xl text-white mt-1">{title}</h1>
            <p className="font-body text-sm text-white/60 mt-1">{subtitle}</p>
          </div>
          <div className="space-y-2.5 text-xs font-body text-white/70">
            <p className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-400" /> Authorized Skill Swap Classroom</p>
            <p className="flex items-center gap-2"><Users className="w-4 h-4 text-coral" /> Attendance is recorded automatically</p>
          </div>
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={onJoin}
              className="w-full py-3 rounded-xl bg-coral hover:bg-coral-dim text-white font-body text-sm font-semibold transition-colors"
            >
              Join Class Now
            </button>
            <Link to={backTo} className="block w-full text-center py-2.5 rounded-xl border border-white/15 text-white/80 hover:bg-white/5 font-body text-sm">
              Cancel
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Control Button ────────────────────────────────────────────────────────────
const CtrlBtn = ({ onClick, active = true, danger = false, warning = false, badge = 0, label, children }) => (
  <button
    type="button"
    onClick={onClick}
    title={label}
    className={`relative flex flex-col items-center justify-center gap-1 min-w-[60px] px-3 py-2 rounded-xl transition-all select-none ${
      danger
        ? "bg-red-600 hover:bg-red-500 text-white"
        : warning
        ? "bg-amber-500 hover:bg-amber-400 text-gray-950"
        : active
        ? "bg-white/10 hover:bg-white/20 text-white"
        : "bg-red-500/20 hover:bg-red-500/30 text-red-400 ring-1 ring-red-500/40"
    }`}
  >
    {children}
    <span className="text-[10px] font-mono leading-none">{label}</span>
    {badge > 0 && (
      <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-coral text-white font-mono text-[10px] font-bold flex items-center justify-center shadow">
        {badge > 99 ? "99+" : badge}
      </span>
    )}
  </button>
)

// ── ZOOM-STYLE LIVE ROOM ──────────────────────────────────────────────────────
const LiveRoom = ({ bookingId, isClassMode = false, booking, isMentor: isMentorProp, otherUser, currentUser, initialMicOn = true, initialCamOn = true }) => {
  const navigate = useNavigate()
  const currentUserId = currentUser?.id
  const myName = currentUser?.fullName || currentUser?.username || "You"

  const [isMentor, setIsMentor] = useState(isMentorProp)
  const [connectionState, setConnectionState] = useState("connecting") // connecting | joined | ended | error
  const [connectionError, setConnectionError] = useState("")
  const [endedMessage, setEndedMessage] = useState("")

  const [activeTab, setActiveTab] = useState("chat")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const sidebarOpenRef = useRef(false)
  const activeTabRef = useRef("chat")

  const [messages, setMessages] = useState([])
  const [unreadChat, setUnreadChat] = useState(0)
  const [notes, setNotes] = useState("")
  const [boardStrokes, setBoardStrokes] = useState([])

  const [micOn, setMicOn] = useState(initialMicOn)
  const [camOn, setCamOn] = useState(initialCamOn)
  const [sharing, setSharing] = useState(false)
  const [handRaised, setHandRaised] = useState(false)
  const [raisedHands, setRaisedHands] = useState({}) // userId -> username

  const [peerConnected, setPeerConnected] = useState(false)
  const [peerUsername, setPeerUsername] = useState("")
  const [peerSharing, setPeerSharing] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [showFeedback, setShowFeedback] = useState(false)

  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const localStreamRef = useRef(null)
  const remoteStreamRef = useRef(null)
  const screenStreamRef = useRef(null)
  const cameraTrackRef = useRef(null)
  const pcRef = useRef(null)
  const socketRef = useRef(null)
  const pendingIceRef = useRef([])
  const mediaReadyRef = useRef(Promise.resolve())

  useEffect(() => { sidebarOpenRef.current = sidebarOpen }, [sidebarOpen])
  useEffect(() => { activeTabRef.current = activeTab }, [activeTab])

  const attachVideoStreams = useCallback(() => {
    if (localVideoRef.current && localStreamRef.current) {
      if (localVideoRef.current.srcObject !== localStreamRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current
      }
      localVideoRef.current.play?.().catch(() => {})
    }
    if (remoteVideoRef.current && remoteStreamRef.current) {
      if (remoteVideoRef.current.srcObject !== remoteStreamRef.current) {
        remoteVideoRef.current.srcObject = remoteStreamRef.current
      }
      remoteVideoRef.current.play?.().catch(() => {})
    }
  }, [])

  // Re-attach MediaStreams whenever layout switches (waiting -> connected, grid -> screen share)
  useEffect(() => {
    attachVideoStreams()
  }, [peerConnected, peerSharing, camOn, connectionState, attachVideoStreams])

  const closePeerConnection = useCallback(() => {
    if (pcRef.current) { pcRef.current.close(); pcRef.current = null }
    remoteStreamRef.current = null
    pendingIceRef.current = []
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null
  }, [])

  const stopAllMedia = useCallback(() => {
    screenStreamRef.current?.getTracks().forEach((t) => t.stop())
    screenStreamRef.current = null
    localStreamRef.current?.getTracks().forEach((t) => t.stop())
    localStreamRef.current = null
    closePeerConnection()
  }, [closePeerConnection])

  const flushPendingIce = useCallback(async (pc) => {
    if (!pc || !pc.remoteDescription) return
    while (pendingIceRef.current.length > 0) {
      const candidate = pendingIceRef.current.shift()
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate))
      } catch {}
    }
  }, [])

  const createPeerConnection = useCallback(() => {
    closePeerConnection()
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })
    pc.onicecandidate = (e) => {
      if (e.candidate) socketRef.current?.emit("webrtc-ice-candidate", { candidate: e.candidate })
    }
    pc.ontrack = (e) => {
      const stream = e.streams?.[0] || (() => {
        const s = remoteStreamRef.current || new MediaStream()
        if (!s.getTracks().some((t) => t.id === e.track.id)) s.addTrack(e.track)
        return s
      })()
      remoteStreamRef.current = stream
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = stream
        remoteVideoRef.current.play?.().catch(() => {})
      }
      setPeerConnected(true)
    }
    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") {
        setPeerConnected(true)
        attachVideoStreams()
      }
    }
    pc.onconnectionstatechange = () => {
      if (["disconnected", "failed", "closed"].includes(pc.connectionState)) setPeerConnected(false)
      if (pc.connectionState === "connected") {
        setPeerConnected(true)
        attachVideoStreams()
      }
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => pc.addTrack(track, localStreamRef.current))
    }
    return pc
  }, [closePeerConnection, attachVideoStreams])

  useEffect(() => {
    let cancelled = false

    const setup = async () => {
      const mediaPromise = (async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
          if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return }
          const aTrack = stream.getAudioTracks()[0]
          const vTrack = stream.getVideoTracks()[0]
          if (aTrack) aTrack.enabled = initialMicOn
          if (vTrack) vTrack.enabled = initialCamOn
          localStreamRef.current = stream
          cameraTrackRef.current = vTrack
          attachVideoStreams()
        } catch {
          setConnectionError("Camera/mic access unavailable. Chat, notes, and whiteboard still work.")
        }
      })()
      mediaReadyRef.current = mediaPromise
      await mediaPromise

      if (cancelled) return
      const socket = getSocket()
      socketRef.current = socket
      socket.connect()

      socket.on("connect", () => socket.emit("join-room", isClassMode ? { classId: bookingId } : { bookingId }))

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
            senderUsername: m.senderUsername,
          }))
        )
        attachVideoStreams()
      })

      socket.on("peer-joined", async ({ username }) => {
        setPeerUsername(username)
        try {
          await mediaReadyRef.current
          const pc = createPeerConnection()
          pcRef.current = pc
          const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true })
          await pc.setLocalDescription(offer)
          socket.emit("webrtc-offer", { sdp: offer })
        } catch {
          setConnectionError("Could not start video call with peer.")
        }
      })

      socket.on("webrtc-offer", async ({ sdp }) => {
        try {
          await mediaReadyRef.current
          const pc = createPeerConnection()
          pcRef.current = pc
          await pc.setRemoteDescription(new RTCSessionDescription(sdp))
          await flushPendingIce(pc)
          const answer = await pc.createAnswer()
          await pc.setLocalDescription(answer)
          socket.emit("webrtc-answer", { sdp: answer })
        } catch {
          setConnectionError("Could not establish peer connection.")
        }
      })

      socket.on("webrtc-answer", async ({ sdp }) => {
        try {
          if (pcRef.current) {
            await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp))
            await flushPendingIce(pcRef.current)
          }
        } catch {}
      })

      socket.on("webrtc-ice-candidate", async ({ candidate }) => {
        if (!candidate) return
        try {
          if (pcRef.current && pcRef.current.remoteDescription) {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate))
          } else {
            pendingIceRef.current.push(candidate)
          }
        } catch {}
      })

      socket.on("peer-left", () => {
        setPeerConnected(false)
        setPeerUsername("")
        closePeerConnection()
      })

      socket.on("screen-share-status", ({ sharing: s }) => setPeerSharing(s))

      socket.on("raise-hand", ({ userId, username, raised }) => {
        setRaisedHands((prev) => {
          const next = { ...prev }
          if (raised) next[userId] = username
          else delete next[userId]
          return next
        })
      })

      socket.on("chat-message", (msg) => {
        setMessages((m) => [...m, msg])
        // Increment unread badge if chat panel is closed or on a different tab (and sender isn't self)
        const fromSelf = String(msg.senderId) === String(currentUserId)
        if (!fromSelf && (!sidebarOpenRef.current || activeTabRef.current !== "chat")) {
          setUnreadChat((c) => c + 1)
        }
      })

      socket.on("notes-update", ({ notes: n }) => setNotes(n))
      socket.on("board-stroke", (stroke) => setBoardStrokes((b) => [...b, stroke]))
      socket.on("board-clear", () => setBoardStrokes([]))

      socket.on("session-ended", (payload) => {
        // Immediately close learner media & room when mentor ends class
        stopAllMedia()
        const msg = isMentorProp
          ? payload?.mentorMessage || "You ended the class. You can now upload notes."
          : payload?.learnerMessage || "Your mentor has ended the class."
        setEndedMessage(msg)
        setConnectionState("ended")
        setShowFeedback(true)
      })

      socket.on("error-message", (msg) => {
        setConnectionState("error")
        setConnectionError(msg)
      })
    }

    setup()

    return () => {
      cancelled = true
      const socket = socketRef.current
      if (socket) { socket.emit("leave-room"); socket.removeAllListeners() }
      teardownSocket()
      stopAllMedia()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingId, isClassMode, closePeerConnection, createPeerConnection, stopAllMedia])

  useEffect(() => {
    if (connectionState !== "joined") return
    const t = setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [connectionState])

  const openChatPanel = () => {
    if (sidebarOpen && activeTab === "chat") {
      setSidebarOpen(false)
    } else {
      setActiveTab("chat")
      setSidebarOpen(true)
      setUnreadChat(0)
    }
  }

  const openTabPanel = (tabId) => {
    if (sidebarOpen && activeTab === tabId) {
      setSidebarOpen(false)
    } else {
      setActiveTab(tabId)
      setSidebarOpen(true)
      if (tabId === "chat") setUnreadChat(0)
    }
  }

  const handleToggleMic = () => {
    const track = localStreamRef.current?.getAudioTracks()[0]
    if (track) { track.enabled = !track.enabled; setMicOn(track.enabled) }
    else setMicOn((v) => !v)
  }

  const handleToggleCam = () => {
    const track = localStreamRef.current?.getVideoTracks()[0]
    if (track) { track.enabled = !track.enabled; setCamOn(track.enabled) }
    else setCamOn((v) => !v)
  }

  const stopSharing = async () => {
    screenStreamRef.current?.getTracks().forEach((t) => t.stop())
    screenStreamRef.current = null
    const camTrack = cameraTrackRef.current
    const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === "video")
    if (sender && camTrack) await sender.replaceTrack(camTrack)
    socketRef.current?.emit("screen-share-status", { sharing: false })
    setSharing(false)
  }

  const handleToggleScreenShare = async () => {
    if (!sharing) {
      const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === "video")
      if (!sender) {
        setConnectionError("Screen sharing requires a connected peer with camera access.")
        return
      }
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true })
        const screenTrack = screenStream.getVideoTracks()[0]
        await sender.replaceTrack(screenTrack)
        screenStreamRef.current = screenStream
        screenTrack.onended = () => stopSharing()
        socketRef.current?.emit("screen-share-status", { sharing: true })
        setSharing(true)
      } catch {}
    } else {
      stopSharing()
    }
  }

  const handleToggleHand = () => {
    const next = !handRaised
    setHandRaised(next)
    socketRef.current?.emit("raise-hand", { raised: next })
  }

  const handleSendMessage = (text) => socketRef.current?.emit("chat-message", { text })
  const handleNotesChange = (n) => { setNotes(n); socketRef.current?.emit("notes-update", { notes: n }) }
  const handleStrokeComplete = (stroke) => { setBoardStrokes((b) => [...b, stroke]); socketRef.current?.emit("board-stroke", stroke) }
  const handleClearBoard = () => { setBoardStrokes([]); socketRef.current?.emit("board-clear") }

  const handleLeave = () => {
    stopAllMedia()
    socketRef.current?.emit("leave-room")
    navigate(isMentor ? "/mentor/classes" : "/learner/classes")
  }

  const handleEndClass = () => {
    if (!window.confirm("End this class for everyone? Learners will be disconnected automatically.")) return
    socketRef.current?.emit("end-session")
  }

  const handleFeedbackSubmit = async ({ rating, comment }) => {
    await api.post(`/bookings/${bookingId}/feedback`, { rating, comment })
  }

  const theirName = peerUsername || otherUser?.fullName || otherUser?.username || "Participant"
  const skillTitle = booking.skill?.title || "Live Class"
  const participants = [
    { id: currentUserId, name: `${myName} (You)`, role: isMentor ? "Host · Mentor" : "Learner", raised: Boolean(raisedHands[currentUserId]) },
    ...(peerConnected || peerUsername ? [{ id: "peer", name: theirName, role: isMentor ? "Learner" : "Host · Mentor", raised: Object.entries(raisedHands).some(([uid]) => uid !== currentUserId) }] : []),
  ]

  // Ended overlay (distinct message for mentor vs learner!)
  if (connectionState === "ended" && (isClassMode || !otherUser)) {
    return (
      <div className="fixed inset-0 bg-[#0D1313] text-white flex items-center justify-center p-4 z-50">
        <div className="bg-white text-ink rounded-3xl p-8 max-w-md w-full text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-deep/10 text-deep flex items-center justify-center mx-auto">
            {isMentor ? <FileText className="w-7 h-7" /> : <PhoneOff className="w-7 h-7 text-coral" />}
          </div>
          <h2 className="font-display text-2xl text-ink">Class Ended</h2>
          <p className="font-body text-sm text-moss">
            {endedMessage || (isMentor ? "You ended the class. You can now upload notes." : "Your mentor has ended the class.")}
          </p>
          <button
            onClick={() => navigate(isMentor ? "/mentor/classes" : "/learner/classes")}
            className="w-full py-3 rounded-xl bg-coral hover:bg-coral-dim text-white font-body text-sm font-semibold"
          >
            {isMentor ? "Go to Classes & Upload Notes" : "Back to My Classes"}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-[#0B0F0F] flex flex-col overflow-hidden z-50">
      {showFeedback && !isClassMode && otherUser && (
        <FeedbackModal
          otherUsername={otherUser.fullName || otherUser.username}
          onSubmit={handleFeedbackSubmit}
          onSkip={() => navigate(isMentor ? "/mentor/classes" : "/learner/classes")}
        />
      )}

      {/* Top Header */}
      <div className="flex items-center justify-between px-5 py-3 bg-[#111818] border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="font-display text-white text-sm sm:text-base truncate">{skillTitle}</span>
          {connectionState === "joined" && (
            <span className="font-mono text-xs text-emerald-400 inline-flex items-center gap-1 tabular-nums bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
              <Clock className="w-3 h-3" /> {formatElapsed(elapsed)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {Object.keys(raisedHands).length > 0 && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-body">
              <Hand className="w-3.5 h-3.5" /> {Object.values(raisedHands).join(", ")} raised hand
            </span>
          )}
          {connectionError && <span className="text-amber-400 text-xs font-body max-w-xs truncate hidden md:block">{connectionError}</span>}
        </div>
      </div>

      {/* Main Stage */}
      <div className="flex flex-1 min-h-0">
        <div className="flex-1 p-3 sm:p-4 flex flex-col gap-3 min-w-0">
          {peerSharing ? (
            /* Screen-share spotlight view */
            <div className="flex-1 grid grid-rows-[1fr_140px] gap-3 min-h-0">
              <div className="relative rounded-2xl overflow-hidden bg-black border border-white/10 flex items-center justify-center">
                <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-contain" />
                <span className="absolute top-3 left-3 px-3 py-1 rounded-lg bg-black/70 text-white text-xs font-mono">
                  {theirName} is sharing screen
                </span>
              </div>
              <div className="flex justify-center gap-3">
                <div className="relative w-56 rounded-2xl overflow-hidden bg-gray-900 border border-white/10">
                  <video ref={localVideoRef} autoPlay muted playsInline className={`w-full h-full object-cover ${camOn ? "" : "opacity-0"}`} />
                  {!camOn && <div className="absolute inset-0 flex items-center justify-center text-xs text-white/60">Camera Off</div>}
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-mono">You {handRaised && "✋"}</span>
                </div>
              </div>
            </div>
          ) : (
            /* Zoom-style balanced video grid — remote <video> stays mounted so tracks always attach */
            <div className={`flex-1 grid gap-3 min-h-0 ${peerConnected ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"}`}>
              <div className={`relative rounded-2xl overflow-hidden bg-gray-900 border border-white/10 ${peerConnected ? "block" : "hidden"}`}>
                <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
                <span className="absolute bottom-3 left-3 px-3 py-1 rounded-lg bg-black/60 text-white text-xs font-mono backdrop-blur-sm">
                  {theirName} {Object.entries(raisedHands).some(([uid]) => uid !== currentUserId) && "✋"}
                </span>
              </div>

              <div className="relative rounded-2xl overflow-hidden bg-gray-900 border border-white/10 flex items-center justify-center">
                <video ref={localVideoRef} autoPlay muted playsInline className={`w-full h-full object-cover ${camOn ? "" : "opacity-0"}`} />
                {!camOn && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/60">
                    <div className="w-20 h-20 rounded-full bg-deep text-white flex items-center justify-center font-display text-3xl">
                      {myName[0]?.toUpperCase()}
                    </div>
                    <span className="font-body text-xs">Camera off</span>
                  </div>
                )}
                {!peerConnected && (
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-black/60 text-white/80 text-xs font-body backdrop-blur-sm">
                    {connectionState === "connecting" ? "Connecting…" : "Waiting for participant to join…"}
                  </div>
                )}
                <span className="absolute bottom-3 left-3 px-3 py-1 rounded-lg bg-black/60 text-white text-xs font-mono backdrop-blur-sm">
                  {myName} (You) {sharing && "· Sharing"} {handRaised && "✋"}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Side Panel: Chat / Participants / Notes / Board */}
        {sidebarOpen && (
          <aside className="w-80 sm:w-96 bg-[#131B1B] border-l border-white/10 flex flex-col p-4 shrink-0">
            <div className="flex items-center justify-between gap-2 mb-3">
              <Tabs
                tabs={PANEL_TABS}
                active={activeTab}
                onChange={(t) => { setActiveTab(t); if (t === "chat") setUnreadChat(0) }}
                dark
              />
              <button onClick={() => setSidebarOpen(false)} className="text-white/50 hover:text-white p-1" aria-label="Close panel">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              {activeTab === "chat" && (
                <ChatPanel messages={messages} onSend={handleSendMessage} currentUserId={currentUserId} dark />
              )}
              {activeTab === "participants" && (
                <div className="space-y-2 overflow-y-auto h-full">
                  {participants.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/5 border border-white/10 text-white">
                      <div>
                        <p className="font-body text-sm font-medium">{p.name}</p>
                        <p className="font-mono text-[10px] text-white/50 uppercase">{p.role}</p>
                      </div>
                      {p.raised && <Hand className="w-4 h-4 text-amber-400" />}
                    </div>
                  ))}
                </div>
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
          </aside>
        )}
      </div>

      {/* Bottom Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-[#111818] border-t border-white/10 shrink-0">
        <div className="flex items-center gap-2">
          <CtrlBtn onClick={handleToggleMic} active={micOn} label={micOn ? "Mute" : "Unmute"}>
            {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </CtrlBtn>
          <CtrlBtn onClick={handleToggleCam} active={camOn} label={camOn ? "Stop Cam" : "Start Cam"}>
            {camOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </CtrlBtn>
          <CtrlBtn onClick={handleToggleScreenShare} active={!sharing} warning={sharing} label={sharing ? "Stop Share" : "Share"}>
            {sharing ? <MonitorOff className="w-5 h-5" /> : <MonitorUp className="w-5 h-5" />}
          </CtrlBtn>
          <CtrlBtn onClick={handleToggleHand} warning={handRaised} label={handRaised ? "Lower" : "Raise"}>
            <Hand className="w-5 h-5" />
          </CtrlBtn>
        </div>

        <div className="flex items-center gap-2">
          <CtrlBtn onClick={() => openTabPanel("participants")} badge={participants.length} label="People">
            <Users className="w-5 h-5" />
          </CtrlBtn>
          <CtrlBtn onClick={openChatPanel} badge={unreadChat} label="Chat">
            <MessageSquare className="w-5 h-5" />
          </CtrlBtn>
          <CtrlBtn onClick={handleLeave} label="Leave">
            <LogOut className="w-5 h-5" />
          </CtrlBtn>
          {isMentor && (
            <CtrlBtn onClick={handleEndClass} danger label="End Class">
              <PhoneOff className="w-5 h-5" />
            </CtrlBtn>
          )}
        </div>
      </div>
    </div>
  )
}

// ── COMPLETED SESSION SUMMARY ─────────────────────────────────────────────────
const SessionSummary = ({ bookingId, isClassMode = false, booking, isMentor, otherUser, currentUserId }) => {
  const [activeTab, setActiveTab] = useState("chat")
  const alreadyGaveFeedback = isClassMode || (booking.feedback || []).some(
    (f) => (f.from?._id || f.from)?.toString() === currentUserId
  )
  const [showFeedback, setShowFeedback] = useState(!alreadyGaveFeedback)

  const messages = (booking.chatLog || []).map((m) => {
    const senderId = (m.sender?._id || m.sender)?.toString()
    const senderUsername =
      m.senderUsername ||
      (senderId === (booking.mentor?._id || booking.mentor)?.toString()
        ? booking.mentor?.fullName || booking.mentor?.username
        : booking.learner?.fullName || booking.learner?.username)
    return { text: m.text, sentAt: m.sentAt, senderId, senderUsername }
  })

  return (
    <DashboardShell>
      {showFeedback && !isClassMode && otherUser && (
        <FeedbackModal
          otherUsername={otherUser.fullName || otherUser.username}
          onSubmit={({ rating, comment }) => api.post(`/bookings/${bookingId}/feedback`, { rating, comment })}
          onSkip={() => setShowFeedback(false)}
        />
      )}
      <Link to={isMentor ? "/mentor/classes" : "/learner/classes"} className="font-body text-sm text-moss hover:text-coral mb-4 inline-block">
        ← Back to Classes
      </Link>
      <div className="bg-white border border-paper-dim rounded-2xl p-6 max-w-2xl space-y-4">
        <h1 className="font-display text-2xl text-ink">{booking.skill?.title}</h1>
        <p className="font-body text-sm text-moss">
          {isMentor ? "You ended the class. You can now upload notes." : "Your mentor has ended the class."}
        </p>
        <Tabs tabs={PANEL_TABS.filter((t) => t.id !== "participants")} active={activeTab} onChange={setActiveTab} />
        {activeTab === "chat" && <ChatPanel messages={messages} onSend={() => {}} currentUserId={currentUserId} readOnly />}
        {activeTab === "notes" && <NotesPanel notes={booking.notes || ""} onChange={() => {}} readOnly />}
        {activeTab === "board" && <Whiteboard strokes={booking.board || []} canDraw={false} onStrokeComplete={() => {}} onClear={() => {}} />}
      </div>
    </DashboardShell>
  )
}

export default LiveSession
