# Skill Swap

**Learn Something New. Share What You Know.**

Skill Swap is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) skill-learning, peer-exchange, and verified mentorship ecosystem built to solve a practical problem: quality 1:1 mentorship and structured coding practice are often expensive or fragmented across five separate tools (chat, video, docs, LMS, and code judges).

Skill Swap unifies three role-based portals (**Learner**, **Mentor**, and **Admin**), live WebRTC classes, real-time chat and notifications, learning materials, verifiable certificates, and a multi-language LeetCode-style sandboxed coding platform (**C, C++, Java, Python, JavaScript**).

> **User Manual:** For step-by-step instructions on using every portal, see **[USER_GUIDE.md](./USER_GUIDE.md)**.

## Table of Contents

- [Key Features & Functionality](#key-features--functionality)
- [Screenshots & Demonstration Gallery](#screenshots--demonstration-gallery)
- [Core Learning Models](#core-learning-models)
- [Architecture Overview](#architecture-overview)
- [Repository Structure](#repository-structure)
- [End-to-End Application Flows](#end-to-end-application-flows)
- [Local Setup & Running](#local-setup--running)
- [Production Deployment Guide](#production-deployment-guide)
- [How to Push Cleanly to GitHub](#how-to-push-cleanly-to-github)
- [Testing, Debugging & Known Limitations](#testing-debugging--known-limitations)
- [Development Tooling & Code0 Extension Checklist](#development-tooling--code0-extension-checklist)
- [Key Security & Production Notes](#key-security--production-notes)

---

## Key Features & Functionality

- **3 Role-Based Portals**: Dedicated **Learner Hub**, **Mentor Hub**, and **Admin Console** with instant mode switching and persisted top-right mode badge.
- **Two Learning Models**: Mutual Skill Exchange (1-for-1) and One-Way Mentorship.
- **Per-Skill Mentor Verification**: Certificate upload + AI-assisted analysis + LeetCode-style skill assessment + teaching demo video + admin approval queue + Verified Badge.
- **Structured Courses & Roadmaps**: Module/topic builder with explicit **minutes** and **days**, prerequisites, objectives, and booking approval flow.
- **Zoom-Style Live 1:1 Classes**: Pre-join camera/mic preview, WebRTC video grid, screen share spotlight, whiteboard, shared notes, raise hand, participant list, chat unread badges, real-time class-started notifications with **Join**, and mentor-only **End Class**.
- **Multi-Format Assignments & Coding Platform**: Notes, Video, and Code assignments (5 languages: **C, C++, Java, Python, JavaScript**), manual + auto-fill coding problems via API, mentor validation gate, learner split-pane Monaco IDE, `"X% completed"` tracker, hidden test grading, and submission history.
- **Learning Materials**: Topic/subtopic organization, upload progress, pre-save preview, inline viewer, and original-filename downloads.
- **Real-Time Chat, Notifications, Progress & Certificates**: Socket.IO 1:1 messaging with live unread badges, analytics charts, and QR-verifiable completion certificates (`/verify-certificate/:code`).

---

## Screenshots & Demonstration Gallery

All screenshots below were captured live at `1440×900` against the running MERN stack and seeded MongoDB database.

### Public & Authentication

| Landing Page | Role-Selection Sign Up | Login |
|---|---|---|
| ![Landing Page](docs/screenshots/landing.png) | ![Sign Up](docs/screenshots/signup.png) | ![Login](docs/screenshots/login.png) |

| Public Course Catalog | Public QR-Verifiable Certificate |
|---|---|
| ![Public Courses](docs/screenshots/public-courses.png) | ![Verify Certificate](docs/screenshots/verify-certificate.png) |

### Learner Hub (`/learner/*`)

| Overview Dashboard | Available Courses | Course Details & Roadmap |
|---|---|---|
| ![Learner Overview](docs/screenshots/learner-overview.png) | ![Learner Courses](docs/screenshots/learner-courses.png) | ![Course Details](docs/screenshots/learner-course-detail.png) |

| My Enrolled Courses | Course Learning Workspace | Scheduled Live Classes |
|---|---|---|
| ![Enrolled Courses](docs/screenshots/learner-enrolled.png) | ![Course Workspace](docs/screenshots/learner-workspace.png) | ![Learner Classes](docs/screenshots/learner-classes.png) |

| Assignments List | LeetCode-Style Coding IDE | Learning Progress Charts |
|---|---|---|
| ![Learner Assignments](docs/screenshots/learner-assignments.png) | ![Learner Coding IDE](docs/screenshots/learner-ide.png) | ![Learner Progress](docs/screenshots/learner-progress.png) |

| Learning Materials | Real-Time Chat (Unread Badges) |
|---|---|
| ![Learner Materials](docs/screenshots/learner-materials.png) | ![Learner Chat](docs/screenshots/learner-chat.png) |

| Verifiable Certificates | Reviews & Feedback |
|---|---|
| ![Learner Certificates](docs/screenshots/learner-certificates.png) | ![Learner Reviews](docs/screenshots/learner-reviews.png) |

### Mentor Hub (`/mentor/*`)

| Overview Dashboard | My Skills & Verified Badges | My Courses |
|---|---|---|
| ![Mentor Overview](docs/screenshots/mentor-overview.png) | ![Mentor Skills](docs/screenshots/mentor-skills.png) | ![Mentor Courses](docs/screenshots/mentor-courses.png) |

| Booking Requests (Mutual Exchange) | My Learners | Scheduled Live Classes |
|---|---|---|
| ![Mentor Requests](docs/screenshots/mentor-requests.png) | ![Mentor Learners](docs/screenshots/mentor-learners.png) | ![Mentor Classes](docs/screenshots/mentor-classes.png) |

| Assignments & Evaluation | Learning Materials | Attendance Reports |
|---|---|---|
| ![Mentor Assignments](docs/screenshots/mentor-assignments.png) | ![Mentor Materials](docs/screenshots/mentor-materials.png) | ![Mentor Attendance](docs/screenshots/mentor-attendance.png) |

| Course Analytics | Real-Time Chat |
|---|---|
| ![Mentor Analytics](docs/screenshots/mentor-analytics.png) | ![Mentor Chat](docs/screenshots/mentor-chat.png) |

### Admin Console (`/admin/*`)

| Admin Overview & Charts | Verification Queue | User Management |
|---|---|---|
| ![Admin Overview](docs/screenshots/admin-overview.png) | ![Admin Verifications](docs/screenshots/admin-verifications.png) | ![Admin Users](docs/screenshots/admin-users.png) |

**Demo Accounts (seeded via `npm --prefix BACKEND/skillswap-backend run seed:demo`):**

Default password for all demo accounts: `SkillSwapDemo123!` *(override with `DEMO_PASSWORD`)*

| Role | Name | Email | Highlighted Data |
|---|---|---|---|
| Mentor (Verified) | Aarav Sharma | `aarav.mentor@skillswap.local` | Approved Python & DSA skills, 2 published courses, pending mutual request, unread notification |
| Mentor (Verified) | Priya Nair | `priya.mentor@skillswap.local` | Approved Java skill, pending UI/UX verification (for Admin Queue), unread chat message |
| Learner | Rohan Verma | `rohan.learner@skillswap.local` | Active Python (65%), completed Java (100% + certificate `SS-DEMO-JAVA-2026`), `Accepted 5/5` submission, unread chat |
| Learner | Meera Iyer | `meera.learner@skillswap.local` | Mutual skill exchange in Python & DSA, `4/5 Wrong Answer` submission needing resubmission |
| Learner | Kabir Patel | `kabir.learner@skillswap.local` | Active Java (55%), pending mutual booking request for Python |

---

## Core Learning Models

1. **Mutual Skill Exchange** — Two users teach and learn from each other (e.g., User A teaches Java and learns UI/UX Design; User B teaches UI/UX Design and learns Java).
2. **One-Way Mentorship** — A verified mentor teaches a skill to a learner without requiring a return skill.

---

## Architecture Overview

```mermaid
flowchart LR
  subgraph Client["Frontend (React 19 + Vite 8 + Tailwind 4)"]
    Pub["Landing, Public Courses, Auth, Cert Verify"]
    L["Learner Hub (/learner/*)"]
    M["Mentor Hub (/mentor/*)"]
    A["Admin Console (/admin/*)"]
    Live["Live Class (/session/:id) & Monaco IDE"]
  end

  subgraph Server["Backend (Express 5 + Socket.IO 4.8, ESM)"]
    REST["REST API (/api/*) · JWT + RBAC + Rate Limits"]
    WS["Socket.IO (WebRTC Signaling, Chat, Notifications)"]
    AI["Gemini AI (Cert Analysis & Problem Generation)"]
    Judge["Code Sandbox (Judge0 / Self-Hosted Piston)"]
    Store["Storage (Cloudinary or Local /uploads)"]
    Mail["Brevo Transactional Email + ICS Invites"]
  end

  DB[(MongoDB Atlas / Mongoose 9)]

  Client <--> REST
  Client <--> WS
  REST --> DB
  REST --> AI
  REST --> Judge
  REST --> Store
  REST --> Mail
  WS --> DB
```

### Tech Stack

- **Frontend**: React 19, Vite 8, React Router 7, Tailwind CSS 4, Monaco Editor, Recharts, Lucide Icons, Socket.IO Client, Axios, `@react-oauth/google`
- **Backend**: Node.js 20+, Express 5 (ES Modules), Mongoose 9, Socket.IO 4.8, JWT (`jsonwebtoken`), `bcryptjs`, Multer, PDFKit, QRCode, `google-auth-library`, `@google/genai`
- **Database**: MongoDB (Atlas or local)
- **Code Execution Sandbox**: Self-hosted **Piston** (Docker) or **Judge0 CE** (never executes untrusted C/C++/Java/Python inside the main Node process)
- **Media Storage**: Cloudinary (recommended for production) or local disk fallback (`uploads/`)
- **Email**: Brevo HTTP API (works on hosts that block SMTP ports like Render)

---

## Repository Structure

```text
SKILL SWAP/
├── .gitignore
├── README.md                          # Architecture, flows, setup, deployment, GitHub push
├── USER_GUIDE.md                      # Step-by-step guide for Learners, Mentors, and Admins
├── BACKEND/
│   └── skillswap-backend/
│       ├── server.js                  # Express + Socket.IO entry point, security headers, DB guard
│       ├── package.json               # Scripts: start, dev, test, seed:admin, seed:demo
│       ├── .env.example               # Template for backend environment variables
│       ├── config/
│       │   ├── db.js                  # MongoDB connection with retry backoff
│       │   └── storage.js             # Cloudinary / local disk upload abstraction
│       ├── middleware/
│       │   ├── authMiddleware.js      # JWT verification, tokenVersion check, requireRole()
│       │   ├── errorMiddleware.js     # Clean JSON 404 & error handler (hides stacks in prod)
│       │   ├── rateLimit.js           # In-memory rate limiter for auth, AI, and code execution
│       │   └── uploadMiddleware.js    # Multer MIME/size validation
│       ├── models/                    # Mongoose schemas (User, Skill, Course, Booking,
│       │                              # Enrollment, LiveClass, Attendance, Assignment,
│       │                              # AssignmentSubmission, Material, Conversation, Message,
│       │                              # Certificate, Review, Report, Notification, AuditLog...)
│       ├── controllers/               # Route handlers for auth, skills, verification pipeline,
│       │                              # courses, bookings, classes, assignments, chat, admin
│       ├── routes/                    # Express routers mounted under /api/*
│       ├── services/
│       │   ├── aiQuestionService.js   # Coding question authoring helpers
│       │   └── certificateAnalyzer.js # AI-assisted certificate review (always paired with admin)
│       ├── socket/index.js            # WebRTC signaling, room chat, raise hand, end-class events
│       ├── utils/
│       │   ├── assignmentProblemBank.js # Verified stdio problems (5 langs) + Gemini generator
│       │   ├── skillAssessmentBank.js # Per-skill MCQs + LeetCode-style mentor assessments
│       │   ├── codeSandbox.js         # Judge0 -> Piston -> Docker/VM orchestration
│       │   ├── piston.js / judge0.js  # Sandbox clients
│       │   ├── generateToken.js       # JWT signing with tokenVersion & expiry
│       │   ├── notify.js / socketRegistry.js # Real-time notification dispatch
│       │   └── validators.js / auditLog.js / sendEmail.js / calendarInvite.js
│       ├── scripts/
│       │   ├── seedAdmin.js           # Create/promote an Admin account
│       │   └── seedDemoData.js        # Idempotent 2-mentor + 3-learner demo dataset
│       └── tests/                     # 58 unit tests via `node --test`
└── FRONTEND/
    └── skillswap-frontend/
        ├── index.html                 # App entry & metadata
        ├── vite.config.js             # Vite + React + Tailwind plugin config
        ├── vercel.json                # SPA rewrite rule for Vercel
        ├── public/_redirects          # SPA rewrite rule for Netlify / Render Static
        ├── .env.example               # Template for frontend environment variables
        └── src/
            ├── main.jsx / App.jsx     # GoogleOAuthProvider sync + protected role routes
            ├── api/                   # axios.js (JWT + 401 handling) & socket.js
            ├── context/AuthContext.jsx
            ├── components/            # AppShell, NotificationBell, Live/UI components,
            │                          # VerifiedBadge, Modal, ToastProvider, GoogleAuthButton
            ├── pages/
            │   ├── Landing.jsx, PublicCourses.jsx, CourseDetailPage.jsx
            │   ├── Login.jsx, Signup.jsx, VerifyEmail.jsx, ForgotPassword.jsx, ResetPassword.jsx
            │   ├── LiveSession.jsx    # Zoom-style WebRTC classroom (pre-join, share, chat, end)
            │   ├── VerifyCertificate.jsx
            │   ├── learner/           # Learner Hub (courses, requests, enrolled, classes,
            │   │                      # assignments + LeetCode IDE, materials, certs, progress, chat)
            │   ├── mentor/            # Mentor Hub (skills, verification, courses/roadmaps,
            │   │                      # requests, learners, classes, assignments, materials, chat)
            │   └── admin/             # Admin Console (overview, users, verifications, reports)
            └── utils/roleHome.js
```

---

## End-to-End Application Flows

### 1. Authentication & Role Security

- **Email Sign Up** → role selection (`Learner` or `Mentor`) → email verification (Brevo) → JWT session.
- **Google OAuth** → frontend fetches `GET /api/auth/config` so its Google Client ID automatically stays synced with the backend `audience` check (prevents audience mismatch errors).
- **Protected Routes & RBAC** → backend enforces `protect` + `requireRole()` and `tokenVersion` revocation on password reset / suspension.
- **Active Mode Label** → top-right label tracks **Learner** / **Mentor** / **Admin** immediately when switching hubs and persists across refreshes.

### 2. Mentor Skill Verification (Per Skill)

1. **My Skills → Add New Skill** (category, name, experience level, certificate file).
2. **AI-Assisted Certificate Analysis** (flags inconsistencies for human review — never auto-approves).
3. **LeetCode-Style Skill Assessment** (MCQs + sandboxed coding with sample `Run` and hidden `Submit`; hidden cases never leave the backend).
4. **Teaching Demo Video** upload and preview.
5. **Submit for Review** → displays a single **Submitted for Review** status (prevents duplicates).
6. **Admin Verification Queue** → approve, reject, or request more info. Approving sets `User.isVerified = true` and enables publishing courses for that specific skill.

### 3. Courses, Bookings & Enrollment

- Mentors create structured courses (**Modules → Topics → Minutes & Days**) only under **approved** skills.
- Learners browse published courses, open full details + roadmap + mentor profile modal, and submit a **One-Way** or **Mutual Exchange** booking request.
- Enrollment is created **only after mentor acceptance** (no duplicates).

### 4. Zoom-Style Live Classes & Attendance

- Mentor schedules a class → clicks **Start Class** → learners receive a real-time **notification with a Join button**.
- Pre-join camera/mic preview → WebRTC video grid, mute/camera, screen share spotlight, participant list, raise hand, whiteboard, shared notes, class timer, and **chat panel with unread badge (1, 2, 3…)**.
- **Leave** lets either participant exit; **End Class** (mentor only) automatically disconnects learners and shows distinct messages:
  - Mentor: *"You ended the class. You can now upload notes."*
  - Learner: *"Your mentor has ended the class."*

### 5. Assignments & LeetCode-Style Coding Platform

- Supported types: **Notes**, **Video**, and **Code** (Online Assessment removed from assignments; mentor skill verification stays intact).
- Mentor creation order: **Course → Student(s) → Type → Details → Publish**.
- For **Code** assignments:
  - Supports **Manual** authoring AND **Auto-Fill via API** (`POST /api/assignments/generate-problem` — e.g., `"sum of two even numbers"`, `"two sum"`, `"palindrome"`, `"fibonacci"`, `"factorial"`, or Gemini generation when `GEMINI_API_KEY` is configured).
  - Starter tabs and reference solution selector strictly show **only the selected languages**.
  - Mentors **must validate test cases** against a passing reference solution before publishing.
- Learner IDE:
  - Split-pane layout (`Description` / `Submissions` + Monaco editor + `Testcase` / `Custom Input` / `Test Result` console).
  - Supports **Run** (sample/custom), **Check All** (all cases with hidden count only), and **Submit** (server-side grading across sample + hidden cases, storing `Accepted` / `Wrong Answer` / error verdict + submission history).
  - Shows a pre-submit **`"X% completed"`** indicator.

### 6. Learning Materials, Chat & Certificates

- **Materials**: mentor upload with course, title, description, topic, subtopic, progress bar, and pre-save preview. Authorized `/view` (inline modal) and `/download` (preserves original filename).
- **Chat**: 1:1 real-time messaging (`Socket.IO`) with file/image sharing, read receipts, live unread badges in both top bar and sidebar, and toast notifications.
- **Certificates**: automatically issued when course completion requirements are satisfied (unique ID + QR verification URL at `/verify-certificate/:code`).

---

## Local Setup & Running

### Prerequisites
- **Node.js 20+** (`node -v`)
- **MongoDB Atlas** cluster (with your current IP whitelisted) or local MongoDB
- **Docker Desktop** (for running self-hosted Piston code sandbox)

### 1. Configure Environment Variables

Copy the example templates (never commit real `.env` files):

```bash
cp BACKEND/skillswap-backend/.env.example BACKEND/skillswap-backend/.env
cp FRONTEND/skillswap-frontend/.env.example FRONTEND/skillswap-frontend/.env
```

Fill in the required values:

| Side | Variable | Purpose |
|---|---|---|
| Backend | `PORT` | API + Socket.IO port (default `5000`) |
| Backend | `NODE_ENV` | `development` or `production` |
| Backend | `CLIENT_URL` | Allowed CORS origin(s), comma-separated (e.g. `http://localhost:5173`) |
| Backend | `MONGO_URI` | MongoDB connection string |
| Backend | `JWT_SECRET` | Strong random secret (required in production) |
| Backend | `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`) |
| Backend | `GOOGLE_CLIENT_ID` | Google OAuth Web Client ID (must match frontend) |
| Backend | `BREVO_API_KEY`, `EMAIL_FROM` | Transactional emails (verification, password reset, invites) |
| Backend | `CLOUDINARY_*` | Optional (recommended in production for persistent file uploads) |
| Backend | `GEMINI_API_KEY` | Optional (AI certificate review & custom coding problem generation) |
| Backend | `PISTON_API_URL` | Self-hosted Piston endpoint (e.g. `http://localhost:2000/api/v2`) |
| Backend | `JUDGE0_API_URL`, `JUDGE0_API_KEY` | Optional alternative to Piston |
| Backend | `REDIS_URL` | Optional for multi-instance Socket.IO scaling |
| Frontend | `VITE_API_URL` | Backend API base URL (e.g. `http://localhost:5000/api`) |
| Frontend | `VITE_GOOGLE_CLIENT_ID` | Must match backend `GOOGLE_CLIENT_ID` |
| Frontend | `VITE_TURN_URL`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL` | Optional TURN server for WebRTC across strict NATs |

### 2. Install & Run

```bash
# Backend
cd BACKEND/skillswap-backend
npm install
npm run dev

# Frontend (new terminal)
cd FRONTEND/skillswap-frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` and backend at `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

### 3. Seed an Admin Account

PowerShell:
```powershell
$env:ADMIN_EMAIL="admin@skillswap.local"
$env:ADMIN_PASSWORD="StrongAdminPassword123!"
$env:ADMIN_NAME="SkillSwap Admin"
npm --prefix BACKEND/skillswap-backend run seed:admin
```

macOS / Linux:
```bash
ADMIN_EMAIL="admin@skillswap.local" ADMIN_PASSWORD="StrongAdminPassword123!" ADMIN_NAME="SkillSwap Admin" npm --prefix BACKEND/skillswap-backend run seed:admin
```

Log in at `/login` with those credentials to open `/admin`.

### 4. Start Self-Hosted Piston (Docker) for Code Execution

```bash
docker run -d --name piston --privileged -p 2000:2000 -v piston_packages:/piston/packages ghcr.io/engineer-man/piston
```

Install the 5 required runtimes:
```bash
curl -X POST http://localhost:2000/api/v2/packages -H "Content-Type: application/json" -d '{"language":"node","version":"20.11.1"}'
curl -X POST http://localhost:2000/api/v2/packages -H "Content-Type: application/json" -d '{"language":"python","version":"3.9.4"}'
curl -X POST http://localhost:2000/api/v2/packages -H "Content-Type: application/json" -d '{"language":"java","version":"15.0.2"}'
curl -X POST http://localhost:2000/api/v2/packages -H "Content-Type: application/json" -d '{"language":"gcc","version":"10.2.0"}'
```

> **Note**: The public Piston API (`emkc.org`) became whitelist-only (`HTTP 401`) on `2026-02-15`, so always use a self-hosted Piston instance or Judge0 CE.

### 5. Verification Commands

```bash
# Backend unit tests
npm --prefix BACKEND/skillswap-backend test

# Frontend lint & production build
npm --prefix FRONTEND/skillswap-frontend run lint
npm --prefix FRONTEND/skillswap-frontend run build
```

---

## Production Deployment Guide

### Step 1: Database (MongoDB Atlas)
1. Create a free M0 (or paid) cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and URL-encode any special characters in the password.
3. Under **Network Access**, allow your backend host's IP (or `0.0.0.0/0` for dynamic cloud IPs).
4. Copy the `mongodb+srv://...` connection string into `MONGO_URI`.

### Step 2: Code Execution Sandbox (Choose One)
- **Option A — Judge0 CE (easiest for cloud)**: Sign up for Judge0 CE on RapidAPI and set `JUDGE0_API_URL` and `JUDGE0_API_KEY` on the backend.
- **Option B — Self-hosted Piston**: Deploy `ghcr.io/engineer-man/piston` on a VPS (e.g. DigitalOcean / EC2 / Hetzner) with Docker and `--privileged`, install the 5 packages above, secure it behind a private network/firewall, and set `PISTON_API_URL`.

### Step 3: File Storage (Recommended)
- Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` on the backend so certificates, demo videos, assignments, and learning materials persist across container restarts (free cloud hosts like Render wipe local `uploads/` on redeploy).

### Step 4: Deploy Backend (Render / Railway / Fly.io)
1. Connect your GitHub repository.
2. Set **Root Directory** to `BACKEND/skillswap-backend`.
3. **Build Command**: `npm install`
4. **Start Command**: `npm start` *(uses `"start": "node server.js"`)*
5. Add all production environment variables (`NODE_ENV=production`, `MONGO_URI`, strong `JWT_SECRET`, `CLIENT_URL=https://your-frontend.vercel.app`, `GOOGLE_CLIENT_ID`, `BREVO_API_KEY`, `EMAIL_FROM`, `CLOUDINARY_*`, `GEMINI_API_KEY`, and `JUDGE0_*` or `PISTON_API_URL`).
6. Verify `https://your-backend-url/api/health` returns `{ "status": "ok", "dbReady": true }`.
7. Run `npm run seed:admin` once with your production `MONGO_URI` and admin credentials to bootstrap your Admin user.

### Step 5: Deploy Frontend (Vercel / Netlify)
1. Connect your GitHub repository.
2. Set **Root Directory** to `FRONTEND/skillswap-frontend`.
3. **Build Command**: `npm run build`
4. **Output Directory**: `dist`
5. Add environment variables:
   - `VITE_API_URL=https://your-backend-url/api`
   - `VITE_GOOGLE_CLIENT_ID=<exact same Client ID as backend>`
   - Optional: `VITE_TURN_URL`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL`
6. SPA routing fallback is already included via [vercel.json](./FRONTEND/skillswap-frontend/vercel.json) (Vercel) and [public/_redirects](./FRONTEND/skillswap-frontend/public/_redirects) (Netlify / Render Static).
7. In **Google Cloud Console → Credentials → OAuth Client ID**, add `https://your-frontend.vercel.app` to **Authorized JavaScript origins**.

### Production Security Checklist
- [ ] `NODE_ENV=production` and strong random `JWT_SECRET` set
- [ ] `CLIENT_URL` restricted to your real frontend origin(s) (no wildcard `*`)
- [ ] `GOOGLE_CLIENT_ID` matches `VITE_GOOGLE_CLIENT_ID`
- [ ] `.env` files are **never** committed to GitHub
- [ ] Cloudinary configured for persistent uploads
- [ ] Admin account seeded with a strong unique password
- [ ] Live WebRTC video tested across two different networks (add a TURN server if either user is on a strict corporate/mobile NAT)

---

## How to Push Cleanly to GitHub

1. **Create a new empty repository** on GitHub (do **not** initialize with README/license).
2. **Verify no secrets or build artifacts are staged** (root `.gitignore` already excludes `node_modules/`, `.env`, `dist/`, and `uploads/*`):

```bash
git status
git ls-files | grep -E '\.env$|uploads/|node_modules/' || echo "SAFE: no secrets tracked"
```

*(PowerShell equivalent)*:
```powershell
git ls-files | Select-String -Pattern "\.env$|uploads/|node_modules/"
```
If that prints nothing, your secrets are safely ignored.

3. **Stage, commit, and push**:

```bash
git add -A
git commit -m "Clean up repo, finalize production config, and update docs"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```

If `origin` already exists, check it with `git remote -v` and just run `git push -u origin main`.

---

## Testing, Debugging & Known Limitations

### Automated Verification
- **Backend unit tests (`npm --prefix BACKEND/skillswap-backend test`)**: **58/58 passing** across 14 suites covering code sandbox safety, timeout handling, role-based access control (`requireRole`), assessment metadata stripping, problem bank generation, file storage fallback, validators, room presence, and verification outcomes.
- **Frontend static lint (`npm --prefix FRONTEND/skillswap-frontend run lint`)**: **0 errors** (5 non-blocking warnings).
- **Frontend production build (`npm --prefix FRONTEND/skillswap-frontend run build`)**: succeeds cleanly (`3023` modules).
- **Live sandbox verification**: Tested *Sum of Even Numbers* across all 5 languages against self-hosted Docker Piston (**C, C++, Java, Python, JavaScript: 5/5 passed; wrong Python code: 0/5**).

### Notable Bugs Caught & Fixed
1. **Chat unread-count race condition (`chatController.js`)**: Socket emits fired before `await conv.save()`, causing stale refetched counts. Fixed by saving before emitting.
2. **Mongoose empty-stdin test case rejection (`models/Assignment.js`)**: `testCaseSchema.input` was `required: true`, blocking empty-input edge cases like `"" -> "0"`. Changed to `default: ""`.
3. **WebRTC remote video unmounting (`LiveSession.jsx`)**: Remote `<video>` was conditionally rendered after `ontrack` fired, causing missing peer video. Kept element mounted and added `remoteStreamRef` + ICE candidate queueing.
4. **Stale learner IDE verdict panel (`LearnerAssignmentDetail.jsx`)**: Clicking `Run` after `Check All`/`Submit` kept the old verdict visible. Now resets previous result states before each run.
5. **Authorization gap on code run endpoints (`assignmentController.js`)**: Added enrollment / mentor ownership checks on `run-sample` and `run-all`.
6. **Self-hosted Piston timeout cap (`utils/piston.js`)**: Clamped `run_timeout` to `<= 3000ms` so self-hosted Piston accepts submissions cleanly.

### Known Limitations
- **Public Piston API (`emkc.org`)** is whitelist-only (`HTTP 401`); production deployments must configure **Judge0 CE** or a **self-hosted Piston** container.
- **WebRTC across strict NAT/firewalls**: Uses Google STUN by default; add a TURN server (`VITE_TURN_*`) for reliable cross-network calls.
- **Local file storage**: Falls back to `uploads/` disk storage when Cloudinary keys aren't set (ephemeral cloud hosts like Render require Cloudinary for persistent files).
- **In-memory rate limiter & presence**: Works for single-instance hosting; configure `REDIS_URL` before running multiple backend replicas.

---

## Development Tooling & Code0 Extension Checklist

1. **Auth & Role-Based Access Review** (`BACKEND/skillsgit statuswap-backend/middleware/authMiddleware.js`, `controllers/authController.js`)
   - *How Code0 helped:* I used Code0 to trace how JWT expiry is handled, how suspended accounts are checked, and how the `requireRole` guards control access to protected routes.
   - *What I independently verified:* I sent a request to `/api/admin` with a learner token and confirmed that it was rejected with HTTP 403.
   - *Outcome:* Confirmed that role-based access enforcement works across routes.

2. **Code Assignment Validation & Test Runner** (`BACKEND/skillswap-backend/controllers/assignmentController.js`, `utils/assignmentProblemBank.js`)
   - *How Code0 helped:* I asked Code0 to trace how hidden test cases are stripped from the data before it reaches the client.
   - *What I independently verified:* I ran a correct solution (5/5 passed) and incorrect code (0/5 passed) against Piston, and checked how empty stdin is handled.
   - *Outcome:* Confirmed that Mongoose accepts test cases with an empty-string stdin and that empty submissions are rejected.

3. **Real-Time Chat & Socket Unread Badge Flow** (`BACKEND/skillswap-backend/controllers/chatController.js`, `FRONTEND/skillswap-frontend/src/components/ui/AppShell.jsx`)
   - *How Code0 helped:* I used Code0 to review the order in which `sendMessage` saves a message and emits the socket event.
   - *What I independently verified:* I sent messages between two browser windows and confirmed that the unread badge increments on new messages and resets when the chat is opened.
   - *Outcome:* Verified that real-time badge updates match the database state.

4. **WebRTC Live Classroom Signaling** (`FRONTEND/skillswap-frontend/src/pages/LiveSession.jsx`, `BACKEND/skillswap-backend/socket/index.js`)
   - *How Code0 helped:* I asked Code0 to walk through how ICE candidates are queued in `pendingIceRef` and how the remote stream is attached to `remoteVideoRef`.
   - *What I independently verified:* I joined the same room from Mentor and Learner tabs, then tested the chat unread count and the End Class messages.
   - *Outcome:* Confirmed that Mentor and Learner see distinct end-of-class states and that media is cleaned up.

5. **Unit Testing & Edge Cases** (`BACKEND/skillswap-backend/tests/pipeline.test.js`)
   - *How Code0 helped:* I asked Code0 to suggest edge-case assertions for `fetchOrGenerateCodingProblem` and `requireRole`.
   - *What I independently verified:* I ran `npm --prefix BACKEND/skillswap-backend test` and all 58 of 58 tests passed.
   - *Outcome:* Documented the passing test suite and edge-case coverage in the README.

---

## Key Security & Production Notes

- `server.js` sets baseline security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), `trust proxy`, CORS allow-listing, DB readiness `503` guard, and fails fast if `JWT_SECRET` is missing in production.
- `errorMiddleware.js` hides stack traces when `NODE_ENV=production`.
- Auth, AI problem generation, and code execution routes are rate-limited (`middleware/rateLimit.js`).
- Hidden test cases and reference solutions are stripped server-side and never sent to learner browsers.
