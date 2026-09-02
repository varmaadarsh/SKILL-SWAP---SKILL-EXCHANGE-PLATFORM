# Phase F — Live Session Core

Built directly on top of the Booking system that was already in this upload (Phase E) - a
live session **is** a confirmed Booking, not a separate thing you schedule twice. No new
top-level collection; this extends `Booking` and adds a real-time layer next to the REST API.

## What's in it

- **Video call (WebRTC)** — peer-to-peer, browser-to-browser. The backend never touches your
  camera/mic/screen data, only the small signaling messages needed to connect two browsers
  directly (SDP offer/answer, ICE candidates), via a public STUN server.
- **Real-time chat (Socket.io)** — persisted onto the booking (`chatLog`), so it survives a
  refresh mid-session and is still readable afterwards.
- **Shared notes panel** — a single collaborative text box, synced live (debounced ~400ms),
  persisted onto `booking.notes` (the field that was already stubbed in for this in the
  Booking model).
- **A small whiteboard the teach can use** — canvas-based, **mentor-only drawing**, enforced
  both in the UI (learner sees a read-only board) and again on the server (the socket handler
  silently drops any stroke from a non-mentor, so it can't be spoofed by hitting the socket
  directly). Strokes persist to `booking.board` so a late joiner sees the full board, not just
  what's drawn after they arrive.
- **Screen share** — `getDisplayMedia()` + `RTCRtpSender.replaceTrack()`, so sharing your
  screen swaps the outgoing video track without renegotiating the whole connection; stopping
  (or hitting the browser's native "Stop sharing" bar) swaps your camera back in automatically.
- **Post-session feedback, both directions** — after "End Session," each participant is asked
  to rate the other (1-5 stars + optional comment). Re-submitting replaces your own prior
  feedback rather than duplicating it. Feedback can also be revisited later from the session
  summary if you skipped it in the moment.

## How a session actually flows

1. A booking gets **confirmed** by the mentor (existing Phase E flow, unchanged).
2. Either person clicks **"Join Live Session"** from their dashboard's Sessions tab →
   `/session/:bookingId`.
3. The page requests camera/mic, connects to Socket.io, and emits `join-room`. The server checks
   you're actually the mentor or learner on that specific booking and that it's `confirmed`
   before letting you in.
4. First person in waits; when the second joins, the server tells the first one to kick off a
   WebRTC offer. Standard offer → answer → ICE exchange, then video/audio flow directly between
   the two browsers.
5. Chat, notes, and the whiteboard all work immediately, independent of whether the video
   connection has finished negotiating (nice fallback if a camera/mic permission gets denied -
   you can still do everything else).
6. **"End Session"** (either party) flips `booking.status` to `completed` - the exact same
   status Phase E's manual "Mark as Completed" button already produces, so both paths converge.
   Everyone still in the room gets kicked to the feedback prompt.
7. Visiting a `completed` booking's session link later shows a **read-only summary**: the full
   chat history, the notes as left, the whiteboard as left, and a "Leave feedback" prompt if you
   haven't yet.

## Files touched

**Backend** — `models/Booking.js` (added `chatLog`, `board`, `feedback`, `liveStartedAt`,
`liveEndedAt`), `socket/index.js` (new — the entire real-time layer),
`controllers/bookingController.js` (added `submitFeedback`), `routes/bookingRoutes.js` (wired
`POST /:id/feedback`), `server.js` (now boots a raw `http.Server` so Socket.io can share the
REST API's port), `package.json` (added `socket.io`).

**Frontend** — `api/socket.js` (new, the client connection singleton), `components/
Whiteboard.jsx`, `components/VideoPanel.jsx`, `components/ChatPanel.jsx` (now supports a
read-only mode for the summary view), `components/NotesPanel.jsx` (same), `components/
FeedbackModal.jsx`, `pages/LiveSession.jsx` (new - the live room + the read-only summary,
in one page that branches on booking status), `App.jsx` (added `/session/:id`),
`pages/MentorDashboard.jsx` and `pages/LearnerDashboard.jsx` (both already had a Sessions
list wired to real bookings - added "Join Live Session" / "View session summary" links to the
existing rows rather than building a new list from scratch), `package.json` (added
`socket.io-client`).

## Setup — one new package on each side
```bash
cd backend
npm install        # pulls in socket.io

cd frontend
npm install         # pulls in socket.io-client
```
No new env vars. Socket.io rides the same port/URL as your existing `VITE_API_URL` (it strips
the trailing `/api` to get the socket base).

## Design notes / known simplifications
- **Single-process room tracking.** `roomParticipants` (who's currently in which room, used to
  decide who initiates the WebRTC offer) lives in memory on the Node process. Fine for one
  backend instance; a multi-instance deployment behind a load balancer would need this moved to
  Redis (or sticky sessions) so two instances agree on room state. Flagged in the code comment.
- **2-party mesh only.** The signaling relay forwards to "everyone else in the room," which
  works cleanly for exactly two participants (a mentor + a learner). Group calls would need an
  SFU (e.g. mediasoup/LiveKit) instead of pure mesh WebRTC - out of scope here since every
  booking is 1:1 by design.
- **CORS is wide open** (`origin: "*"`) on the Socket.io server, matching the existing
  permissive `cors()` on the REST API. Worth tightening both together before a real deployment.
- **Notes are last-write-wins.** Fine for two people typing in the same short session; not a
  CRDT, so simultaneous edits to the exact same region can occasionally clobber each other.
  Good enough here, not what you'd want for a full collaborative doc editor.
- **React StrictMode double-invoke.** `main.jsx` has `<StrictMode>` on, so in dev the live-room
  effect mounts, cleans up, and mounts again once - you may briefly see two camera-permission
  prompts on first load. The cleanup path is written to fully tear down media/socket/peer
  connection each time, so the second mount starts clean; this is a known dev-only artifact of
  StrictMode, not a bug in the session logic itself, and won't happen in a production build.
- **Feedback gating.** Feedback can only be left once a booking is `completed`. If someone just
  closes the tab mid-session without hitting "End Session," the booking stays `confirmed`
  forever until someone uses the existing "Mark as Completed" fallback button - same manual
  fallback Phase E already had.

## Verified before delivery
- Every backend `.js` file (not just the ones touched) passes `node --check` — ran across the
  whole `BACKEND/skillswap-backend` tree, all clean.
- Every frontend `.js`/`.jsx` file passes a bracket-balance check (no build tooling available
  in this delivery sandbox — no network, so `npm install` for `@monaco-editor/react` /
  `socket.io-client` / etc. couldn't be run here; please run it as your first step and flag
  anything that doesn't boot).
- Caught and fixed two real bugs during review: `SessionSummary` was resolving chat message
  usernames off an unpopulated `sender` field (would've shown blank names in the read-only chat
  history) - fixed to resolve against the already-populated `booking.mentor`/`booking.learner`.
  Also removed two dead `useNavigate()` calls that weren't wired to anything.
- **Not verified here** (no browsers/network/MongoDB in this sandbox): an actual two-browser
  WebRTC handshake, a live Socket.io connection, or a real end-to-end run against your Mongo
  instance. The signaling protocol and sandboxing logic follow the standard, well-established
  pattern for 2-party WebRTC via Socket.io, and every file is syntax-clean, but please do a real
  run-through (two browser tabs / two devices) as your first smoke test after installing.
