# 🚀 SkillSwap — Peer-to-Peer Skill Exchange & AI-Powered Coding Platform

SkillSwap is a full-stack production-ready MERN web application for peer-to-peer skill sharing, live WebRTC mentorship, skill verification, practice tasks, and **AI-Assisted Online Coding Assessments** evaluated using an isolated execution judge engine (Judge0 CE / Docker).

---

## 🏗 System Architecture & Technology Stack

### Frontend Stack
- **Framework**: React 18 (Vite)
- **Styling**: TailwindCSS, Vanilla CSS, Custom Glassmorphism Theme
- **State & Routing**: React Context API, React Router v6
- **Code Editors**: `@monaco-editor/react` (VS Code Engine)
- **Real-Time Communication**: Socket.IO Client, WebRTC (PeerConnection, DataChannels)
- **Media Recording**: HTML5 MediaRecorder API (Video/Audio submission & playback)

### Backend Stack
- **Runtime**: Node.js (ES Modules, ESM)
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Real-Time Engine**: Socket.IO Server (WebRTC Signaling, Room Presence)
- **Code Execution Judge**: Three-tier architecture (Judge0 CE REST API -> Docker Isolated Containers -> Node V8 VM Context)
- **Email Service**: Nodemailer (SMTP with fallback to dev log)
- **Storage**: Local Disk Uploads with Cloudinary CDN fallback

---

## 📁 Project Directory & File Structure

```text
SKILL SWAP/
├── FRONTEND/
│   └── skillswap-frontend/
│       ├── src/
│       │   ├── api/
│       │   │   ├── axios.js                # Axios HTTP client with JWT interceptor & origin helpers
│       │   │   └── socket.js               # Global Socket.IO instance manager
│       │   ├── components/
│       │   │   ├── assessment/             # AI Coding Assessment Builder & Runner
│       │   │   │   ├── AICodingAssessmentBuilder.jsx  # 2-step AI question search & assessment generator
│       │   │   │   └── LearnerAssessmentRunner.jsx    # Distraction-free LeetCode-grade coding interface
│       │   │   ├── AuthLayout.jsx          # Shared layout for Login / Signup / Reset Password
│       │   │   ├── BookSessionForm.jsx     # Date & slot selection modal
│       │   │   ├── ChatPanel.jsx           # Live session real-time chat
│       │   │   ├── CodeEditor.jsx          # Monaco wrapper for practice tasks
│       │   │   ├── DashboardShell.jsx      # Navigation wrapper with responsive sidebar & topbar
│       │   │   ├── FeedbackModal.jsx       # Post-session rating & review modal
│       │   │   ├── JudgeArena.jsx          # Full standalone Judge arena component
│       │   │   ├── Navbar.jsx              # Public header navigation
│       │   │   ├── NotificationBell.jsx    # Real-time notification drawer
│       │   │   ├── ProtectedRoute.jsx      # Auth guard for protected routes
│       │   │   ├── RecordUploadPanel.jsx   # Webcam/Audio recording & proof upload
│       │   │   ├── SkillCard.jsx           # Skill listing card with level badges
│       │   │   ├── VideoPanel.jsx          # WebRTC video feed container
│       │   │   └── Whiteboard.jsx         # Real-time HTML5 canvas whiteboard
│       │   ├── context/
│       │   │   └── AuthContext.jsx         # Global auth state, JWT token, user role
│       │   └── pages/
│       │       ├── Landing.jsx             # Public homepage & platform showcase
│       │       ├── Login.jsx / Signup.jsx  # Auth pages with Google OAuth
│       │       ├── LearnerDashboard.jsx    # Learner Hub (Explore, Enrolled, Learnings, Progress, AI Tests, Assignments)
│       │       ├── MentorDashboard.jsx     # Mentor Hub (My Skills, AI Assessments, Availability, Requests, Sessions, Tasks, Reviews)
│       │       ├── LiveSession.jsx         # 1-on-1 WebRTC Video + Audio + Chat + Whiteboard + Code Sharing
│       │       ├── SkillDetail.jsx         # Detailed skill view with mentor profile & booking trigger
│       │       ├── VerifySkill.jsx         # Mentor skill verification portal
│       │       └── Profile.jsx             # User profile editor (bio, experience, achievements, profile picture)
│
└── BACKEND/
    └── skillswap-backend/
        ├── config/
        │   ├── db.js                       # MongoDB connection initializer
        │   └── storage.js                  # Multer disk/Cloudinary storage engine
        ├── controllers/
        │   ├── assessmentController.js     # AI question search, assessment creation & hidden-test submission
        │   ├── authController.js           # Signup, login, Google OAuth, password reset
        │   ├── availabilityController.js   # Mentor schedule slot management
        │   ├── bookingController.js        # Session booking lifecycle (request -> accept -> confirm -> complete)
        │   ├── notificationController.js   # Notification read/unread management
        │   ├── practiceController.js       # Practice task assignment & submission grading
        │   ├── skillController.js          # Skill browsing, creation, update, deletion
        │   ├── userController.js           # Profile updates & user queries
        │   └── verificationController.js   # Mentor verification submissions & admin reviews
        ├── models/
        │   ├── AssessmentSubmission.js     # Learner assessment evaluation & score schema
        │   ├── Availability.js             # Mentor date & slot availability schema
        │   ├── Booking.js                  # Session booking relationship schema
        │   ├── CodingAssessment.js         # Assessment container schema (duration, marks, questions)
        │   ├── CodingQuestion.js           # Problem statement, starter codes & hidden test cases schema
        │   ├── Notification.js             # User notification schema
        │   ├── PracticeSubmission.js       # Single task submission schema
        │   ├── PracticeTask.js             # Mentor-assigned task schema
        │   ├── Skill.js                    # Skill definition & category schema
        │   └── User.js                     # User account, bio, skills attained, experience schema
        ├── routes/                         # Express REST API routes (/api/*)
        ├── services/
        │   └── aiQuestionService.js        # AI Question Generator engine
        ├── socket/
        │   └── index.js                    # WebRTC signaling, room presence, chat socket handlers
        ├── utils/
        │   ├── codeSandbox.js              # Multi-tier code execution (Judge0 -> Docker -> Node VM)
        │   ├── judge0.js                   # Judge0 REST API client (native fetch)
        │   └── sendEmail.js                # Email dispatch helper (Nodemailer)
        └── server.js                       # Express application bootstrap & Socket.IO server init
```

---

## 🔄 Complete Platform User Flow

### 1. Public Journey (Landing & Discovery)
1. **Landing Page (`Landing.jsx`)**:
   - Hero banner with CTA to explore skills or get started.
   - Live feature highlights: Peer Skill Exchange, Verified Mentors, Live Video Sessions, Practice Sandboxes, and AI Coding Tests.
2. **Skill Exploration (`ExploreSkills` in Learner Hub / Skill Detail)**:
   - Browse skills filtered by Search Keyword, Category (Programming, Music, Art, Languages, etc.), and Level (Beginner, Intermediate, Advanced).
   - Click into any skill to open `SkillDetail.jsx` showing the mentor's bio, syllabus, total classes, and reviews.

---

### 2. User Authentication & Onboarding
1. **Sign Up / Login (`Signup.jsx`, `Login.jsx`)**:
   - Register via Email/Password or 1-Click **Google OAuth**.
   - Email verification link sent via SMTP.
   - JWT authentication token issued upon successful login, stored in localStorage and handled by Axios interceptors.
2. **Profile Customization (`Profile.jsx`)**:
   - Users can update their **Avatar / Profile Picture**, **Bio**, **Skills Attained**, **Work Experience**, and **Achievements**.

---

### 3. Mentor Workflow (Teaching & Assessment Creation)
1. **Add Skills to Teach (`MySkills` in Mentor Hub)**:
   - Mentors specify skill title, category, level, total number of classes, description, and weekly syllabus.
2. **Set Availability (`MyAvailability`)**:
   - Select dates and time slots when available for 1-on-1 teaching sessions.
3. **Accept Mentee Requests (`MenteeRequests`)**:
   - Review incoming booking requests from learners, accept or decline them.
4. **Create AI Coding Assessments (`AICodingAssessmentBuilder.jsx`)**:
   - **Step 1 — Details**: Enter Assessment Name, Description, Target Skill, Difficulty, Question Count, Duration (minutes), Passing Marks, and Allowed Languages (`JavaScript`, `Python`, `Java`, `C++`, `Go`).
   - **Step 2 — AI Question Search**: Mentor enters an AI Prompt (e.g., *"Generate beginner JavaScript array questions"* or *"Medium Binary Search DSA"*).
   - AI generates complete problem statements with sample test cases, hidden evaluation test cases, constraints, and per-language starter code.
   - Mentor selects the desired questions and clicks **Publish Assessment**.

---

### 4. Learner Workflow (Learning & Testing)
1. **Book a Session (`BookSessionForm.jsx`)**:
   - Select an available date/time slot from the mentor's schedule and submit a learning request.
2. **Enrolled Courses (`EnrolledCourses`)**:
   - Track progress across enrolled skills, view total completed vs. remaining classes.
3. **Join Live 1-on-1 Class (`LiveSession.jsx`)**:
   - Real-time WebRTC peer-to-peer video & audio session.
   - Shared collaborative Whiteboard, live Chat panel, and code scratchpad.
   - Automatic room presence tracking and clean peer connection tear-down.
4. **Complete Practice Tasks (`MyAssignments`)**:
   - Work on mentor-assigned hands-on coding or proof submission tasks.
5. **Take AI Coding Tests (`LearnerAssessmentRunner.jsx`)**:
   - Distraction-free, full-screen LeetCode-style environment.
   - **Left Panel**: Problem description, constraints, input/output formats, sample examples with explanations.
   - **Right Panel (Monaco Editor)**:
     - Dark theme, syntax highlighting, bracket matching, line numbers.
     - **Language Selector**: Instantly switches starter code template to the chosen language (`JavaScript`, `Python`, `Java`, `C++`, `Go`) with a confirmation dialog if code was edited.
     - **Run Code**: Tests solution strictly against visible sample test cases.
     - **Submit Assessment**: Evaluates solution against **hidden test cases** via Judge0 / Docker sandbox, auto-calculates total score, records pass/fail status, and notifies the mentor.

---

### 5. Code Execution & Grading Pipeline

```text
Learner Clicks "Submit Code"
         │
         ▼
POST /api/assessments/:id/submit
         │
         ▼
Backend retrieves Question & Hidden Test Cases (Never exposed to client)
         │
         ▼
utils/codeSandbox.js (Three-Tier Sandbox Engine)
 ├── 1. Judge0 CE REST API (Primary Engine for JS, Python, C++, Java, Go, Rust, C#)
 ├── 2. Isolated Docker Container (Fallback for JS)
 └── 3. Node.js V8 VM Context (Dev Fallback)
         │
         ▼
Normalizes Verdict (Accepted / Wrong Answer / TLE / Compilation Error)
         │
         ▼
Calculates Score & Saves AssessmentSubmission to MongoDB
         │
         ▼
Triggers Real-time Notification to Mentor & Returns Grade to Learner
```

---

## ⚡ API Endpoints Summary

### Authentication (`/api/auth`)
- `POST /api/auth/signup` — Register new user
- `POST /api/auth/login` — Login user & return JWT token
- `POST /api/auth/google` — Google OAuth authentication
- `GET /api/auth/me` — Get current logged-in user details

### Skills (`/api/skills`)
- `GET /api/skills/browse` — Browse public skills with search & pagination
- `GET /api/skills/mine` — Get user's created/taught skills
- `POST /api/skills` — Create a new skill listing

### Session Bookings (`/api/bookings`)
- `POST /api/bookings` — Create a new session request
- `GET /api/bookings/learner` — Fetch learner's booked sessions
- `GET /api/bookings/mentor` — Fetch mentor's incoming requests
- `PUT /api/bookings/:id/status` — Accept/Decline/Confirm/Complete booking

### AI Coding Assessments (`/api/assessments`)
- `POST /api/assessments/ai-search` — AI question generator endpoint
- `POST /api/assessments` — Create and publish AI Coding Assessment
- `GET /api/assessments/mentor` — Fetch mentor's published assessments
- `GET /api/assessments/learner` — Fetch learner's available assessments
- `GET /api/assessments/:id` — Fetch assessment details (hidden cases stripped)
- `POST /api/assessments/:id/run-sample` — Execute code against sample test cases
- `POST /api/assessments/:id/submit` — Submit assessment solutions for hidden Judge0 evaluation

---

## ⚙ Setup & Local Running Instructions

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **MongoDB**: Local MongoDB instance (`mongodb://localhost:27017`) or MongoDB Atlas URI

### 1. Backend Setup
```bash
cd BACKEND/skillswap-backend
npm install
npm run dev
```
*Backend runs on `http://localhost:5000`*

### 2. Frontend Setup
```bash
cd FRONTEND/skillswap-frontend
npm install
npm run dev
```
*Frontend runs on `http://localhost:5173`*

---

## 🌟 Verification & Quality Assurance
- **Frontend Build**: Verified with Vite (`npx vite build --mode development`) — **0 Errors**.
- **Backend Syntax**: Verified with Node (`node --check server.js`) — **0 Errors**.
- **Security**: Hidden test cases strictly protected server-side and never sent in client API responses.
