# 📹 WebRTC & Real-Time Live Session — Architectural Walkthrough & README

This document explains the step-by-step implementation, code flow, WebRTC signaling lifecycle, media handling (Audio/Video/Screen Share), collaborative features (Real-Time Notes, Shared Whiteboard, Live Chat), and visual flowcharts for **SkillSwap**.

---

## 📐 Visual Flowchart 1: WebRTC Connection & Signaling Lifecycle

```text
  LEARNER (Peer A)                     SOCKET.IO SERVER                    MENTOR (Peer B)
───────────────                      ────────────────                      ───────────────
       │                                     │                                    │
 1. Join Room (bookingId)                    │                              1. Join Room (bookingId)
       │────────────── join-room ───────────►│                                    │
       │                                     │◄───────────── join-room ───────────│
       │                                     │                                    │
       │                                     │─── peer-joined (starts offer) ────►│
       │                                     │                                    │
       │                                     │                            2. createOffer()
       │                                     │                               setLocalDescription()
       │                                     │◄────────── webrtc-offer ───────────│
       │◄───────────── webrtc-offer ─────────│  (sdp)                             │
       │                                     │                                    │
 3. setRemoteDescription(sdp)                │                                    │
    createAnswer()                           │                                    │
    setLocalDescription()                    │                                    │
       │───────────── webrtc-answer ────────►│                                    │
       │  (sdp)                              │─────────── webrtc-answer ─────────►│
       │                                     │                                    │
       │                                     │                             setRemoteDescription(sdp)
       │                                     │                                    │
 4. ICE Candidates Exchange                  │                            ICE Candidates Exchange
       │───────────── ice-candidate ────────►│                                    │
       │                                     │─────────── ice-candidate ─────────►│
       │◄──────────── ice-candidate ─────────│◄────────── ice-candidate ───────────│
       │                                     │                                    │
       ▼                                     ▼                                    ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                          DIRECT P2P WEBRTC MEDIA STREAM CONNECTED                      │
│                (Audio / Video / Screen Share via RTCPeerConnection)                   │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 📐 Visual Flowchart 2: Screen Sharing & Track Replacement (No Duplication)

```text
┌────────────────────────────────────────────────────────────────────────────────┐
│                      LOCAL PEER SCREEN SHARE CONTROLLER                        │
└────────────────────────────────────────────────────────────────────────────────┘
                                        │
                                        ▼
                  User Clicks "Screen Share" (or native browser stop)
                                        │
                                        ▼
          navigator.mediaDevices.getDisplayMedia({ video: true })
                                        │
                                        ▼
             Obtains Screen Video Track (screenStream.getVideoTracks()[0])
                                        │
                                        ▼
         pcRef.current.getSenders().find(s => s.track.kind === 'video')
                                        │
                                        ▼
             replaceTrack(screenTrack) ───► Transmits Screen to Remote Peer
                                        │
                      (IMPORTANT BUG FIX IMPLEMENTED)
        localVideoRef stays locked on localStreamRef (Camera Feed)
  ──► Prevents infinite screen-in-screen mirror duplication in local PiP!
                                        │
                                        ▼
     When Sharing Stops ──► replaceTrack(cameraTrackRef.current) Restores Cam
```

---

## 📐 Visual Flowchart 3: Real-Time Collaborative Sync (Notes, Whiteboard, Chat)

```text
┌────────────────────────────────────────────────────────────────────────────────┐
│                           SOCKET.IO REAL-TIME RELAY                            │
└────────────────────────────────────────────────────────────────────────────────┘
       │                                 │                                 │
  [💬 CHAT]                         [📝 NOTES]                      [🖌 WHITEBOARD]
       │                                 │                                 │
 Learner / Mentor types text        Learner / Mentor types          Mentor draws stroke on
       │                                 │                          HTML5 Canvas element
       ▼                                 ▼                                 ▼
socket.emit("chat-message")       socket.emit("notes-update")     socket.emit("board-stroke")
       │                                 │                                 │
       ▼                                 ▼                                 ▼
   Persists to                      Persists to                     Persists stroke to
Booking.chatLog ($push)          Booking.notes (String)           Booking.board ($push)
       │                                 │                                 │
       ▼                                 ▼                                 ▼
io.to(bookingId).emit(...)        socket.to(room).emit(...)        socket.to(room).emit(...)
```

---

## 🔍 Detailed Code & Flow Breakdown

### 1. WebRTC Setup & Media Capture (`LiveSession.jsx`)
1. **Media Authorization**: When the component mounts, `navigator.mediaDevices.getUserMedia({ video: true, audio: true })` requests camera and microphone access.
2. **Local Preview**: The camera stream is attached to `localVideoRef.current.srcObject` so the user sees their own camera in the Picture-in-Picture (PiP) window.
3. **STUN/TURN Configuration**: Configured with Google's public STUN server (`stun:stun.l.google.com:19302`) plus TURN credentials fallback for strict NAT firewalls.

---

### 2. Socket Room Signaling (`BACKEND/socket/index.js`)
1. **Authentication Handshake**: Socket connection uses JWT token verification to authenticate the user before allowing entry.
2. **Room Join (`join-room`)**: User joins a Socket room matching the `bookingId`.
   - The backend checks if the user is the assigned mentor or learner.
   - Initial state (existing chat logs, notes, whiteboard strokes) is returned to the user immediately on `joined`.
   - If a peer is already in the room, `addParticipant` triggers a `peer-joined` event.

---

### 3. Peer Connection & Offer/Answer Exchange
1. **Peer Connection Creation (`createPeerConnection`)**:
   - Closes any pre-existing connection cleanly (`closePeerConnection`) to prevent duplication.
   - Instantiates a new `RTCPeerConnection(ICE_SERVERS)`.
   - Binds `onicecandidate` to send ICE candidates over socket.
   - Binds `ontrack` to assign incoming remote media streams to `remoteVideoRef.current.srcObject`.
   - Adds local camera and microphone tracks via `pc.addTrack()`.
2. **SDP Exchange**:
   - `peer-joined` recipient calls `pc.createOffer()`, sets local description, and emits `webrtc-offer`.
   - Receiving peer sets remote description via `webrtc-offer`, calls `pc.createAnswer()`, sets local description, and emits `webrtc-answer`.
   - ICE candidates are exchanged and added asynchronously via `addIceCandidate()`.

---

### 4. Audio & Video Mute Controls
- **Toggle Mute Mic (`handleToggleMic`)**: Disables `localStreamRef.current.getAudioTracks()[0].enabled`.
- **Toggle Mute Cam (`handleToggleCam`)**: Disables `localStreamRef.current.getVideoTracks()[0].enabled`.

---

### 5. Screen Sharing (With Duplication Fix)
- **Problem**: In basic WebRTC apps, replacing local video stream with screen share causes the local preview PiP to show the screen share, producing an infinite hall-of-mirrors effect.
- **Solution**:
  - `getDisplayMedia()` retrieves the screen video track.
  - WebRTC video sender track is replaced using `sender.replaceTrack(screenTrack)` so **only the remote peer** sees the screen share.
  - `localVideoRef` remains locked on `localStreamRef` (the camera feed), avoiding local screen duplication.
  - On stopping screen share (via button or browser native bar), `sender.replaceTrack(cameraTrackRef.current)` restores the camera feed to the remote peer.

---

### 6. Real-Time Whiteboard (`Whiteboard.jsx`)
- **Mentor-Only Drawing**: Enforced on the UI and validated server-side in `socket/index.js` (`!socket.data.isMentor`).
- **Canvas Rendering**: Uses HTML5 Canvas (`2D Context`). Mouse/Touch pointer events record vector points `{x, y}`.
- **Stroke Broadcasting**: `handleStrokeComplete` sends stroke data (`points`, `color`, `width`, `tool`) over socket via `board-stroke`.
- **Persistence**: Server pushes stroke objects into `Booking.board` array in MongoDB.

---

### 7. Shared Notes Panel (`NotesPanel.jsx`)
- Collaborative textarea for real-time text notes during the session.
- Typing emits `notes-update` over socket.
- Server broadcasts to room and updates `Booking.notes` field in MongoDB.

---

### 8. Live Chat & Session Conclusion
- **Chat (`ChatPanel.jsx`)**: Real-time chat messages persisted in `Booking.chatLog`.
- **Ending Session (`handleEndSession`)**: Emits `end-session`, updates booking status to `"completed"`, records duration, and triggers `FeedbackModal.jsx` for post-session ratings and reviews.
