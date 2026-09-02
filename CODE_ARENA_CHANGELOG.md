# Code Arena — real-time collaborative coding room

A completely separate module from the mentor/learner booking system, built
on top of your uploaded snapshot without touching any existing file's
behavior except `server.js` (two lines added to mount it) and both
`package.json` files (new dependencies).

**Not wired into your router or Navbar on purpose** — you asked to add that
yourself. When ready, the two pieces are:
- `<Route path="/code-arena" element={<ProtectedRoute><ArenaLobby /></ProtectedRoute>} />`
- `<Route path="/code-arena/:id" element={<ProtectedRoute><ArenaRoom /></ProtectedRoute>} />`

(`ArenaLobby`/`ArenaRoom` import from `./pages/CodeArena/ArenaLobby.jsx` and
`./pages/CodeArena/ArenaRoom.jsx`.)

## What's in it

- **Real-time collaborative code editor** — Monaco (same engine as your
  practice workspace) bound to a Yjs `Y.Text` via `y-monaco`. This is true
  CRDT sync, not "last save wins": everyone's edits merge automatically, and
  everyone sees everyone else's live cursor and selection.
- **Embedded WebRTC video call** — full mesh (every participant connects
  directly to every other), so it works for the 2-6 person room sizes Arena
  is capped at. Same STUN-only-by-default / optional TURN env vars as your
  existing Live Session module (`VITE_TURN_URL` etc.) — same caveat applies:
  STUN alone won't traverse every NAT, a TURN server is needed for reliable
  cross-network connections in production.
- **Screen sharing** — swaps the outgoing video track to `getDisplayMedia()`
  across every peer connection, restores the camera track when stopped.
- **Chat and shared notes** — reused your existing `ChatPanel.jsx` and
  `NotesPanel.jsx` as-is (they were already generic enough, not
  booking-specific), so no duplicate components.
- **Sandboxed "Run Code"** — reuses your *existing* `utils/codeSandbox.js`
  execution engine (same Docker-primary/vm-fallback isolation), extended
  with a new `runFreeform()` harness for REPL-style output instead of
  test-case grading. One person clicks Run, the code executes once on the
  server, and the result broadcasts to everyone in the room - a genuinely
  shared Run button, not each person running their own copy.

## Architecture notes (read before wiring this in)

- **Separate Socket.io namespace** (`/arena`), not mixed into
  `socket/index.js`'s events/rooms. Same JWT auth handshake pattern, just
  fully isolated so nothing here can collide with Live Session's booking
  rooms or event names.
- **Yjs sync is hand-rolled over your existing Socket.io connection**,
  instead of running a separate y-websocket server on another port. The
  backend keeps one authoritative `Y.Doc` per room in memory; new joiners
  get the full current state, then only diffs after that. This is
  functionally the same job y-websocket's server does.
- **In-memory state, single-process**: `roomDocs` and `roomSockets` in
  `socket/arenaSocket.js` are plain Maps, same limitation your own
  `socket/index.js` already flags for `roomParticipants` — fine for one
  backend instance, would need Redis (or similar) behind a multi-instance
  deployment.
- **Persistence is deliberately light**: only `lastCode` and `notes` get
  snapshotted to Mongo (every 10s while active, immediately when the last
  person leaves). Chat history and full CRDT history are NOT persisted —
  they're relay-only, gone when everyone leaves. Worth building out if you
  want rooms to be resumable with chat history intact later.
- **JavaScript only, for now** — the sandbox harness (both the existing
  test-grading one and the new freeform one) executes via Node's `vm`/a
  Node Docker image, so Arena rooms are JS-only. Multi-language would need a
  different execution backend (e.g. Judge0) behind `runFreeform`.

## Bug caught and fixed during review

While building this I found a real issue before it shipped: the server was
sending a new joiner the *IDs* of everyone already in the room, but not
their usernames — so video tiles for existing peers would have shown
"Someone" instead of their real name until an unrelated event happened to
populate it. Fixed on both sides (`socket/arenaSocket.js` now tracks
`{socketId, username}` per user, not just the socket ID).

## New dependencies

**Backend** (`package.json`): `yjs` (server-side doc merging - pure JS, no
native build step).

**Frontend** (`package.json`): `yjs`, `y-monaco`, `y-protocols`.

No other existing dependencies changed.

## Files added
```
BACKEND/skillswap-backend/
  models/ArenaRoom.js
  controllers/arenaController.js
  routes/arenaRoutes.js
  socket/arenaSocket.js
  utils/codeSandbox.js          (extended, not replaced - added runFreeform())

FRONTEND/skillswap-frontend/src/
  api/arenaSocket.js
  utils/yjsBridge.js
  components/arena/CollaborativeEditor.jsx
  components/arena/ArenaVideoGrid.jsx
  pages/CodeArena/ArenaLobby.jsx
  pages/CodeArena/ArenaRoom.jsx
```

## Verified before delivery
- Every backend `.js` file in the whole tree passes `node --check` (not just
  the new ones - re-ran the full sweep after the username fix too).
- Every new/touched frontend file passes a bracket-balance check, and every
  import was cross-checked against the actual exported name in its target
  file (catches typos in import names that would otherwise only surface at
  build time).
- Checked for accidental duplicate top-level declarations in the larger new
  files (none found), confirmed both page files end with their
  `export default`.
- **Not verified here** (no network, no Docker, no browser, no MongoDB in
  this sandbox): an actual `npm install`, a real two-browser-tab test of the
  collaborative editor / video mesh, or a real sandboxed code execution run.
  These are exactly the things worth testing first on your machine once
  Docker is available - if `docker` isn't installed where you're running
  this, `runFreeform` (like `runTests` already does) falls back to Node's
  `vm` module automatically, so Run Code still works, just with weaker
  isolation.

## Setup
```bash
cd backend && npm install && npm run dev
cd frontend && npm install && npm run dev
```

## Quick test once you've wired the routes in
1. Open `/code-arena`, create a room.
2. Open the same room URL in a second browser (or incognito) window, logged
   in as a different user, and join.
3. Type in the editor from both windows - confirm edits merge live and you
   see each other's cursor.
4. Confirm both video tiles connect (camera/mic permission prompts in both
   windows).
5. Click Run Code from either side - confirm the output shows up in *both*
   windows' Output tab.
6. Try Share Screen from one side, confirm the other side's tile updates.
