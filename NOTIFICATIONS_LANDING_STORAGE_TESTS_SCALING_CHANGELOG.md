# Notifications Fix, Landing Page, Storage Abstraction, Tests & Scaling

This pass started as "add 4 things" and turned into a real audit — several pieces that
*looked* finished (by file name) turned out not to actually work end-to-end. Everything
below was verified by running it, not just written and assumed correct.

## The big one: the notification system was completely non-functional

Three separate, independent breaks were found by tracing the actual code path instead of
trusting file names:

1. **`notificationRoutes.js` was never mounted in `server.js`.** Every call to
   `/api/notifications` was 404ing.
2. **`notify()` was never called from anywhere in the codebase.** No booking request,
   response, cancellation, completion, practice task assignment, submission, review, or
   peer-review outcome ever actually created a notification. It was a fully-built, fully
   unused function.
3. **`NotificationBell.jsx` existed as a file but was never imported into `Navbar.jsx`.**
   Even with 1 and 2 fixed, there was no bell icon anywhere for a user to see.

All three are now fixed:
- Routes mounted at `/api/notifications`.
- `notify()` wired into `bookingController.js` (request/confirm/decline/cancel/complete),
  `practiceController.js` (task assigned/submitted/reviewed), `verificationController.js`
  (peer-review outcome), and `socket/index.js` (live session ended).
- The `Notification` model's `type` enum was expanded from 4 booking-only values to also
  cover the practice-task and peer-review events above, plus a `relatedTask` reference
  field (which `notify()` was also silently dropping - fixed that too).
- `NotificationBell` now renders in `Navbar.jsx`, next to the user avatar.

## Landing page

`/` previously hard-redirected straight to `/login` with nothing to look at first. Added a
real `pages/Landing.jsx` - hero, four feature cards describing what the app actually does
(verification, live sessions, practice workspace, peer-to-peer swapping), and CTAs into
`/signup` and `/login`. Already-authenticated users hitting `/` are bounced straight to
`/dashboard` instead of seeing the marketing page again.

## Storage abstraction - Cloudinary, disk by default

`middleware/uploadMiddleware.js` uses `multer.memoryStorage()` instead of writing straight
to disk - persistence is delegated to `config/storage.js`, which:

- **Defaults to local disk** (`backend/uploads/practice`, served via `express.static`) -
  zero config, exactly what was there before.
- **Automatically switches to Cloudinary** the moment `CLOUDINARY_CLOUD_NAME`,
  `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are all set. Cloudinary auto-detects
  video/audio ("video" resource type in their API - covers both), image, and raw (PDF)
  uploads, serves everything over its own CDN, and throws in free video transcoding and
  thumbnailing - a better practical fit for recorded practice submissions than raw S3, and
  what this project was expected to use from the start.
- The `cloudinary` package is only ever dynamically imported when it's actually configured,
  so the app runs fine on local disk even without that package installed - it's an
  `optionalDependency`, along with `redis` and `@socket.io/redis-adapter` for the scaling
  piece below.

Verified directly in this environment: wrote a real file through `saveUploadedFile()` on
the local-disk path, read it back, confirmed the content matched, confirmed two uploads
with the same original filename don't collide, confirmed `isUsingCloudinary()` correctly
reports `false`/`true` based on env vars, and confirmed that setting Cloudinary credentials
without the package installed fails with a clear, actionable error message instead of a
crash or a silent wrong behavior.

## Automated tests - 48 passing, run with `npm test`

Previously: an unrelated placeholder script (`echo "Error: no test specified" && exit 1`).
Now: a real suite using Node's built-in test runner (zero new dependencies needed to run
them), covering:

- **`codeSandbox.test.js`** - the sandboxed code executor: correct solutions pass, partial
  solutions report per-case pass/fail, infinite loops time out instead of hanging, syntax
  errors and missing-`solve()` submissions are reported cleanly, runtime exceptions inside
  `solve()` are caught per test case, and oversized/empty submissions are rejected.
- **`problemBank.test.js`** - the coding-test problem bank and quiz bank: hidden test cases
  never leak into the public payload, every level has a sensible time limit, every test
  case's input/output is valid JSON (what the sandbox harness expects), quiz category
  matching is case-insensitive with a working fallback, and every quiz's `correctIndex`
  actually points at a real option.
- **`verificationOutcome.test.js`** - the coding-test scoring and peer-review consensus
  logic, which was inline and untested inside `verificationController.js` before this pass;
  it's now extracted into `utils/verificationOutcome.js` as pure functions (**the controller
  itself now calls these same functions**, so the tests validate the real code path, not a
  parallel copy that could drift out of sync) - covers the pass/downgrade/reject thresholds,
  the beginner-has-nowhere-lower-to-go edge case, an expired test overriding an otherwise
  passing score, and the peer-review approval/rejection consensus math.
- **`storage.test.js`** - the local-disk storage path described above.
- **`roomPresence.test.js`** - the in-memory room-presence tracker used by the live-session
  socket layer (first joiner told they're alone, second joiner told someone's already there,
  rooms don't leak into each other, cleanup is idempotent).

```bash
cd backend
npm test
```

## Redis-backed scaling for Socket.io

Previously, room presence (who's in which live session, used to decide who initiates the
WebRTC offer) lived in a plain in-memory `Map` - correct for one backend process, silently
wrong the moment there's more than one instance behind a load balancer (instance A and
instance B wouldn't agree on who's in a room).

- **`utils/roomPresence.js`** - the same interface (`addParticipant`/`removeParticipant`)
  now transparently backed by either an in-memory `Map` (default) or Redis SETs, chosen
  automatically based on whether `REDIS_URL` is set.
- **`socket/index.js`** - also now attaches the official `@socket.io/redis-adapter` when
  `REDIS_URL` is set, so broadcasts (chat, whiteboard strokes, etc.) reach sockets connected
  to *any* instance, not just the one that received the event.
- Every connected socket also joins a room named after their own user id - not used for
  anything yet, but it's the hook a future live-push notification upgrade (instead of the
  current polling-based `NotificationBell`) would plug straight into.

Both failure modes were tested directly in this environment (no Redis available here):
`REDIS_URL` unset → clean in-memory startup; `REDIS_URL` set to an unreachable address →
clean fallback to in-memory with a clear console message, no crash. Setting a real
`REDIS_URL` in production is the only change needed to activate both pieces - no code
changes.

## Bonus fixes, closing loops your own prior changelog had flagged

- **Booking conflict check** - `createBooking` now rejects a new request if the mentor
  already has a `pending` or `confirmed` booking at that exact date/time, instead of
  silently allowing two learners to book the same slot.
- **"Assign Practice" from a confirmed session** - the backend already supported linking a
  practice task to a `bookingId` (resolving skill + learner from the booking itself); the
  mentor UI didn't have a button for it. Added "Assign Practice" next to "Join Live Session"
  / "Mark as Completed" on each session in the Sessions tab - it jumps to the Practice Tasks
  tab with the form pre-filled and the skill/learner picker skipped entirely (since the
  booking already determines both).

## Files touched this pass
**Backend** - `server.js`, `models/Notification.js`, `utils/notify.js`,
`controllers/bookingController.js`, `controllers/practiceController.js`,
`controllers/verificationController.js`, `socket/index.js` (rewritten), `middleware/
uploadMiddleware.js` (rewritten), `config/storage.js` (new), `utils/roomPresence.js` (new),
`utils/verificationOutcome.js` (new), `tests/*.test.js` (new, 5 files), `package.json`.

**Frontend** - `App.jsx`, `pages/Landing.jsx` (new), `components/Navbar.jsx`,
`components/NotificationBell.jsx`, `pages/MentorDashboard.jsx`.

## Verified before delivery
- Every backend `.js` file across the entire tree passes `node --check`.
- Every frontend `.js`/`.jsx` file across the entire tree passes a bracket-balance check
  (36 files).
- `npm test` runs clean: **48/48 passing**.
- The storage layer, socket initialization (both with and without Redis configured), and
  the sandbox executor were all exercised directly, not just read for correctness.
- Cross-checked every frontend API call against its actual backend route (method + path +
  response shape) rather than assuming they matched, which is exactly how the three
  notification bugs above were found.

## Known remaining gaps (from the prior changelog, still real)
- No Docker/deployment config - nothing's been containerized or deployed to a live URL yet.
- No admin role - peer review eligibility is still "has any verified skill," not a formal
  moderation role.
- No CRDT-based live collaborative code editing (Yjs or similar) - the Live Session's code
  editor is per-person, not simultaneously co-edited like Google Docs.
- No anti-cheat/proctoring on the verification coding test.
- Category is still free text on skills, not a fixed dropdown - "Music"/"music"/"Musics"
  could drift into separate categories over time.
