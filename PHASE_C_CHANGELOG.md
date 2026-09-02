# Phase C Extension — Skill Verification + In-Platform Practice Environment

This replaces the earlier lightweight Phase C verification (quiz-or-URL) with the full flow
you described, and adds the practice environment on top. Nothing outside these files changed.

## Part 1 — Teacher Skill Verification Flow

### Step 1: Choose Skill Type
- `PATCH /api/skills/:id/skill-type` — `{ skillType: "technical" | "non-technical" }`.
  Choosing (or changing) this resets any prior verification progress on that skill, since a
  type change means a fresh path.
- Frontend: `VerifySkill.jsx` shows a two-card chooser the first time you visit
  `/skills/:id/verify` for a skill that hasn't picked a type yet.

### Step 2A: Technical — Sandboxed Coding Test
- **Problem bank** (`utils/problemBank.js`): 2 problems per level — Beginner (loops/logic),
  Intermediate (data structures/recursion), Advanced (DP/graph-flavored). Each problem defines
  a `solve(input)` contract, visible sample cases, and hidden grading cases.
- **Sandbox** (`utils/codeSandbox.js`): runs submitted code against test cases.
  - **Primary path**: spawns `docker run --rm -i --network none --memory 128m --cpus 0.5
    --pids-limit 64 node:20-alpine`, so arbitrary code never touches the host FS/network/other
    processes — this is the "Docker container per submission" architecture from the spec.
  - **Fallback path**: if `docker` isn't installed on the machine (true in this sandbox, and
    common in local dev), it falls back to Node's `vm` module — a separate V8 context, no
    `require`/`process`/filesystem access, hard timeout per call. This is **not** container-grade
    isolation and is clearly commented as a dev-only fallback. For a real deployment: install
    Docker on the server and `docker pull node:20-alpine` once, and the primary path is used
    automatically — no code changes needed.
  - Verified directly in this environment (no Docker available here): correct solutions pass,
    an infinite loop times out cleanly instead of hanging the server, and a syntax error is
    caught and reported instead of crashing anything.
- **Flow** (`controllers/verificationController.js` + `VerifySkill.jsx`):
  `GET /api/skills/:id/coding-test` (starts the timer + returns problems/starter code, no hidden
  cases) → `POST .../run-sample` (Run button, samples only, ungraded) → `POST .../submit`
  (grades everything: samples + hidden, in Monaco, using `@monaco-editor/react`).
- **Timing**: 30/35/45 minutes for Beginner/Intermediate/Advanced, enforced both client-side
  (visible countdown, auto-submits at 0) and server-side (a submission past the time limit +
  1 minute grace is treated as expired, regardless of what the client sends).

### Step 2B: Non-Technical — Proof + Knowledge Check + Peer Review
- **Proof-of-work**: `POST /api/skills/:id/proof` — type (video/audio/image/document) + a link.
  (No file storage bucket exists in this app yet, so — same as the file this replaces — proof
  is a pasted shareable link, e.g. YouTube/Drive. Swapping to direct upload later is a
  self-contained change to this one endpoint.)
- **Knowledge check**: `utils/problemBank.js` also holds a `QUIZ_BANK` keyed by category
  (music, language, cooking, fitness, design, public speaking) with a generic
  "teaching fundamentals" fallback for anything else — so every non-technical skill has one
  available, per the spec's "where applicable." It's auto-graded but is a **supporting signal
  for reviewers**, not a hard gate — recorded and shown alongside the proof, doesn't verify or
  reject on its own.
- **Peer/community review queue**: `GET /api/skills/review-queue` (eligible reviewers = anyone
  with at least one of their own VERIFIED skills — same-category submissions surface first) and
  `POST /api/skills/:id/peer-review` (`approve` at a chosen level, or `reject`). Consensus rule:
  2 approvals → verified at the lowest agreed level; 2 rejections → rejected + cooldown.
  **Bootstrap note**: this app has no formal admin role in the schema yet, so early on (before
  there are verified teachers in every category) this reviewer pool is the de facto
  "admin review" the spec mentions. Worth adding a real admin role once the platform has more
  verified teachers.

### Step 3: Verification Outcome
Implemented exactly as specified, in `submitCodingTest` (technical) and the peer-review
consensus logic (non-technical):

| Outcome | What happens |
|---|---|
| Score >= 70% (technical) / 2 approvals at claimed level (non-technical) | Verified at the claimed level |
| 50-69% (technical) / approved at a lower level (non-technical) | Verified at the lower level instead |
| < 50% (technical) / 2 rejections (non-technical) | Rejected — cooldown before retry (24h technical, 48h peer-review) |

Cooldowns are enforced server-side (`cooldownUntil` on the Skill doc, checked on every retry
attempt) and shown client-side as a live countdown.

## Part 2 — In-Platform Practice Environment

New models: `PracticeTask` (a task a mentor assigns to a specific learner, tied to one of the
mentor's "teach" skills) and `PracticeSubmission` (the learner's attempt — full history kept,
not overwritten, so re-submissions after "changes requested" are tracked).

- **Mentor side** (`MentorDashboard.jsx` -> new "Practice Tasks" tab): pick one of your skills,
  see learners who've listed that skill/category on their "learn" list (`GET
  /api/practice/skills/:skillId/learners` — a lightweight stand-in for a real mentor<->learner
  relationship until the booking system in Phase E exists), assign a task — either a **code
  task** (starter code + test cases, with a visible/hidden toggle per case, auto-graded in the
  same sandbox as the verification test) or a **submission task** (proof link, reviewed
  manually). Review submissions with Approve / Request Changes + written feedback.
- **Learner side** (`LearnerDashboard.jsx` -> wired up the existing "My Assignments" tab, which
  was a placeholder): tasks assigned to you, worked on **directly in the platform** — the same
  Monaco editor, a "Run Sample" button for instant feedback against visible cases, then Submit
  to run every case and get an auto-graded score. No outside files change hands. Submission
  tasks get a simple proof-link form instead. Mentor feedback shows once reviewed.

## Files touched
**Backend** — `models/Skill.js` (extended), `models/PracticeTask.js` (new),
`models/PracticeSubmission.js` (new), `utils/codeSandbox.js` (new), `utils/problemBank.js`
(new), `controllers/verificationController.js` (rewritten), `controllers/practiceController.js`
(new), `routes/verificationRoutes.js` (rewritten), `routes/practiceRoutes.js` (new),
`server.js` (mounted practice routes).

**Frontend** — `pages/VerifySkill.jsx` (rewritten), `pages/MentorDashboard.jsx` (two new tabs:
Practice Tasks, Peer Review), `pages/LearnerDashboard.jsx` (My Assignments tab now real),
`components/SkillCard.jsx` (badge now reflects verified-vs-claimed level), `components/CodeEditor.jsx`
(new, wraps Monaco), `package.json` (added `@monaco-editor/react`).

## Setup — one new package
```bash
cd frontend
npm install          # pulls in @monaco-editor/react (added to package.json)
npm run dev

cd backend
npm run dev           # no new backend packages needed
```
For real container isolation on the coding test, install Docker on the server and run
`docker pull node:20-alpine` once. Without Docker, the app still fully works via the `vm`
fallback — you'll see `"engine": "vm"` vs `"engine": "docker"` in API responses so you can tell
which path graded a given submission.

## Verified before delivery
- All backend files pass `node --check` syntax validation.
- The sandbox executor (`utils/codeSandbox.js`) was run directly in this environment (no Docker
  available here, so it exercised the `vm` fallback): a correct solution passed all 3 sample/
  hidden cases, an infinite-loop submission timed out cleanly instead of hanging, and a
  syntax-broken submission was caught and reported instead of crashing the process.
- The verification outcome logic (verified-at-claimed / verified-lower / rejected, including the
  beginner-has-no-lower-level edge case and the expired-test-overrides-a-passing-score case) was
  tested standalone against 6 scenarios — all matched the spec.
- Found and fixed a bug during review: two internal helpers (`loadOwnedSkill`,
  `loadTaskForParticipant`) were setting a custom `err.status` property instead of calling
  `res.status(...)`, which the shared `errorHandler` middleware doesn't read — every
  ownership/not-found error from those helpers would have incorrectly come back as 500 instead
  of 404/403. Fixed by having both call `res.status()` before throwing, matching the existing
  `raise()` helper pattern already used elsewhere in the codebase.
- **Not verified here** (no network/Docker/MongoDB in this delivery sandbox): a live
  `npm install` + `npm run build` for the new `@monaco-editor/react` dependency, and a real
  end-to-end run against your MongoDB Atlas cluster. Both should be your first steps after
  pulling this in — everything is written against your existing patterns (same Express/Mongoose
  conventions, same Tailwind design tokens, same component structure), but please flag anything
  that doesn't boot cleanly and I'll fix it directly.

## Known simplifications / next steps
- Proof-of-work is a pasted link, not a direct file upload (no storage bucket configured yet).
- The coding test's timer restarts on "Start" every time (no resume-from-refresh mid-test).
- Peer review eligibility is "has any verified skill," not a formal admin role — fine for
  bootstrap, worth revisiting once there's a real moderation team.
- Learner-for-task-assignment is matched via title/category on their "learn" list rather than a
  real booking relationship — Phase E's booking system is the natural place to tighten this up.
