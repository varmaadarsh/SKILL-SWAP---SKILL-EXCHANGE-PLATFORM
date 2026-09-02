# 🎨 SkillSwap — Complete Feature & Implementation Walkthrough

This document provides a comprehensive step-by-step walkthrough of all features implemented across SkillSwap, focusing on the **AI-Assisted Coding Assessment System**, **Judge0 Online Code Execution Engine**, **LeetCode-Style Coding Arena**, **Live WebRTC Sessions**, and **Mentor/Learner Dashboard Upgrades**.

---

## 📸 Component & Module Walkthrough

### 1. Public Landing Page & Skill Discovery (`Landing.jsx`, `SkillDetail.jsx`)
- **Hero & Navigation (`Navbar.jsx`)**: Glassmorphism navbar with quick links to Explore Skills, Mentors, AI Coding Arena, and Authentication.
- **Skill Browsing**: Search skills by keyword, category filter, and difficulty level.
- **Skill Detail Page**: Displays mentor bio, weekly syllabus, total classes, and booking trigger modal (`BookSessionForm.jsx`).

---

### 2. Mentor Hub — AI Coding Assessment Builder (`AICodingAssessmentBuilder.jsx`)
Mentors never write coding questions manually. The AI Assessment Builder handles everything in 2 simple steps:

#### Step 1: Assessment Details
- **Inputs**: Assessment Title, Target Skill, Difficulty (`Easy`/`Medium`/`Hard`), Question Count, Duration (minutes), Passing Marks, Total Marks, and Allowed Languages (`JavaScript`, `Python`, `Java`, `C++`, `Go`).

#### Step 2: AI Question Search & Auto-Generation
- **Prompt Input**: Mentor types a prompt such as `"Generate beginner JavaScript array questions"` or `"Medium Binary Search problems"`.
- **AI Engine (`services/aiQuestionService.js`)**: Generates structured question cards containing:
  - Problem Title & Topic
  - Short Description & Constraints
  - Sample Test Cases (visible to learners)
  - **Hidden Test Cases** (secured server-side for evaluation)
  - Language-specific starter code (`function solve(input)`, `def solve(input)`, `class Solution`, `vector<int> solve(...)`, `func solve(...)`).
- **One-Click Selection**: Mentor clicks **"Select"** on desired questions and publishes the assessment automatically.

---

### 3. Learner Hub — Distraction-Free AI Coding Runner (`LearnerAssessmentRunner.jsx`)
Built to mirror top online judges (LeetCode / CodeSignal) without unnecessary clutter:

#### Layout Structure
- **Left Panel (Problem Description)**:
  - Problem Title, difficulty badge, marks allocation.
  - Problem Statement, Constraints, Input Format, Output Format.
  - Formatted Examples with Sample Inputs, Sample Outputs, and Explanations.
  - Top Question Selector tabs (`Q1`, `Q2`, `Q3`...).

- **Right Panel (Monaco Editor)**:
  - VS Code Monaco editor engine (`vs-dark` theme) with line numbers, syntax highlighting, bracket colorization, and auto-completion.
  - **Language Selector**: Instantly updates starter code for that language (`JavaScript`, `Python`, `Java`, `C++`, `Go`).
  - **Confirmation Alert**: Warns the learner if they switch languages after writing code (`"Changing language will replace your current code."`).

#### Execution Controls
- **▶ Run Code**: Runs solution strictly against visible sample test cases. Displays passed/failed status, runtime (ms), expected output vs. actual output in the bottom drawer.
- **↑ Submit Assessment**: Evaluates solution against **hidden test cases** via Judge0 / Docker sandbox, auto-calculates total score, records pass/fail status, and notifies the mentor.

---

### 4. Standalone Coding Arena (`JudgeArena.jsx`)
- Full LeetCode-style arena component with split resizable panels.
- Multi-language support (10 languages).
- Interactive test case results drawer, submission history log, and custom stdin input testing.

---

### 5. Live 1-on-1 WebRTC Sessions (`LiveSession.jsx`)
- **Video & Audio Stream (`VideoPanel.jsx`)**: Real-time peer-to-peer WebRTC connection.
- **Collaborative Whiteboard (`Whiteboard.jsx`)**: Real-time HTML5 canvas for drawing diagrams and system designs.
- **Live Chat (`ChatPanel.jsx`)**: Text messaging with timestamps.
- **Presence & Cleanup**: Room presence tracking with auto-cleanup of peer connections to prevent duplication errors.

---

## 🧪 Verification & Build Status

| Module | Command | Status |
|--------|---------|--------|
| **Frontend Build** | `npx vite build --mode development` | ✅ **0 Errors** (Built cleanly) |
| **Backend Syntax** | `node --check server.js` | ✅ **0 Errors** (Clean ESM execution) |
| **Judge Engine** | Native Node `fetch` in `utils/judge0.js` | ✅ **0 Errors** (No missing dependency crash) |

---

## 📁 Key File Map

- **AI Question Engine**: [`BACKEND/skillswap-backend/services/aiQuestionService.js`](file:///c:/Users/VARMA/Desktop/SKILL%20SWAP/BACKEND/skillswap-backend/services/aiQuestionService.js)
- **Assessment Controller**: [`BACKEND/skillswap-backend/controllers/assessmentController.js`](file:///c:/Users/VARMA/Desktop/SKILL%20SWAP/BACKEND/skillswap-backend/controllers/assessmentController.js)
- **AI Assessment Builder UI**: [`FRONTEND/skillswap-frontend/src/components/assessment/AICodingAssessmentBuilder.jsx`](file:///c:/Users/VARMA/Desktop/SKILL%20SWAP/FRONTEND/skillswap-frontend/src/components/assessment/AICodingAssessmentBuilder.jsx)
- **Learner Assessment Runner UI**: [`FRONTEND/skillswap-frontend/src/components/assessment/LearnerAssessmentRunner.jsx`](file:///c:/Users/VARMA/Desktop/SKILL%20SWAP/FRONTEND/skillswap-frontend/src/components/assessment/LearnerAssessmentRunner.jsx)
- **Mentor Dashboard**: [`FRONTEND/skillswap-frontend/src/pages/MentorDashboard.jsx`](file:///c:/Users/VARMA/Desktop/SKILL%20SWAP/FRONTEND/skillswap-frontend/src/pages/MentorDashboard.jsx)
- **Learner Dashboard**: [`FRONTEND/skillswap-frontend/src/pages/LearnerDashboard.jsx`](file:///c:/Users/VARMA/Desktop/SKILL%20SWAP/FRONTEND/skillswap-frontend/src/pages/LearnerDashboard.jsx)
