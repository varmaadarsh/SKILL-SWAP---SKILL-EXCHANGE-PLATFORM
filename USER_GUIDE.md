# Skill Swap — User Guide

Welcome to **Skill Swap**! This guide walks every user (**Learner**, **Mentor**, and **Admin**) through the full platform step by step.

---

## Getting Started

1. Open the website and click **Sign Up**.
2. Choose how you want to start:
   - **Continue as Learner** — discover courses, book mentors, attend live classes, and submit assignments.
   - **Continue as Mentor** — verify your skills, publish courses, teach live sessions, and grade submissions.
3. Complete registration (or use **Continue with Google**) and verify your email if prompted.
4. You can switch between **Learner Hub** and **Mentor Hub** at any time from the bottom of the left sidebar. The label in the top-right corner immediately updates to show your active mode (**Learner** / **Mentor** / **Admin**).

---

## 1. Learner Guide

### A. Discovering & Booking Courses
1. Go to **Available Courses** and search/filter by skill, category, level, or rating.
2. Click **View Details** to read the full course description, prerequisites, structured module roadmap, and mentor details.
3. Click **View Mentor** to inspect the mentor's verified badge, experience, ratings, and approved skills without losing your place.
4. Click **Book Course**, choose your learning model:
   - **One-Way Mentorship** — learn directly from the mentor.
   - **Mutual Skill Exchange** — list the skill you can teach in return.
5. Track your booking in **My Requests** (you can cancel while it is still *Pending*). Once accepted by the mentor, the course moves to **My Enrolled Courses**.

### B. Learning Workspace & Progress
- Open **My Enrolled Courses → Continue Learning** to view:
  - Course roadmap and module topics
  - Upcoming, ongoing, completed, and missed live classes
  - Assigned work and uploaded resources
  - Overall progress percentage
- Visit **My Progress** for charts covering course completion, assignment scores, attendance, and milestones.

### C. Joining Live Classes (Zoom-Style)
1. When your mentor starts a class, you receive a real-time notification with a **Join** button (or go to **Scheduled Live Classes → Ongoing**).
2. Check your camera and microphone in the **Pre-Join Preview**, then click **Join Class**.
3. Inside the room you can:
   - Mute/unmute mic, turn camera on/off, share screen, or **Raise Hand**
   - Open **People** to see participants and raised hands
   - Open **Chat** (unread message count appears as a badge on the Chat button when closed and resets when opened)
   - View shared **Notes** and the mentor's **Whiteboard**
4. Click **Leave** to exit anytime. When the mentor clicks **End Class**, your session closes automatically with *"Your mentor has ended the class."*

### D. Submitting Assignments (Notes, Video, Code)
Open **Assignments** and click **View Assignment**:
- **Notes / Document**: attach PDF/DOCX/PPT/image files, add an optional note, watch the upload/completion progress bar (`"X% completed"`), and click **Submit Assignment**.
- **Video**: upload a video explanation, preview it directly, and submit.
- **Code (LeetCode-Style IDE)**:
  1. Read the problem statement, input/output format, constraints, and examples on the left pane.
  2. Pick one of the mentor's allowed languages (**C, C++, Java, Python, JavaScript**) and write your solution in the Monaco editor.
  3. Click **Run** to test against sample cases (or switch to **Custom Input** to test your own stdin).
  4. Click **Check All** to evaluate all sample + hidden cases (shows `"X% completed"` and hidden pass count without exposing hidden inputs).
  5. Click **Submit** to save your graded attempt. You will immediately see **Accepted**, **Wrong Answer**, **Compilation Error**, or **Runtime Error**, plus full attempt history under the **Submissions** tab.

### E. Learning Materials, Chat & Certificates
- **Learning Materials**: organized by course, topic, and subtopic. Click **Open** to preview PDFs, images, or videos right inside the app, or **Download** to save with the original filename.
- **Chat**: message your mentors in real time with text, files, and images. Unread counts show in both the sidebar and top bar.
- **Certificates**: automatically generated once you meet a course's completion requirements. View, download, or share your unique verification link (`/verify-certificate/<CODE>`).
- **Reviews & Feedback**: rate and review your mentor after completing a course.

---

## 2. Mentor Guide

### A. Verifying Each Skill
Mentors must verify **each skill individually** before publishing a course for it.
1. Go to **My Skills → Add New Skill**.
2. Fill in category, skill name, experience level, and upload a supporting certificate (PDF/JPG/PNG).
3. Review the **AI-assisted certificate analysis** (this helps reviewers check readability/consistency — human admins make the final decision).
4. Complete the **LeetCode-style skill assessment** (MCQs + coding challenge with **Run** for sample cases and **Submit** for hidden cases).
5. Upload a short **Teaching Demonstration Video**, preview it, and click **Submit for Review**.
6. After submission, your skill shows a single **Submitted for Review** status until an admin approves or responds. Once approved, you receive the **Verified Badge** on your profile and can publish courses for that skill.

### B. Creating Courses & Roadmaps
1. Go to **My Courses → Create Course** (uses only your **approved** skills).
2. Add course details, prerequisites, learning objectives, and structured modules (with clear labels for **minutes**, **days**, topics, and planned classes).
3. Choose learning model (**One-Way Mentorship**, **Mutual Skill Exchange**, or **Both**).
4. Preview and **Publish** (or save as Draft).

### C. Managing Bookings & Learners
- Open **Booking Requests** to review learner introductions, goals, and offered return skills (for mutual exchanges).
- Click **Accept** to enroll the learner into **My Learners**, or **Reject** with a reason.

### D. Hosting Live Classes
1. Go to **Scheduled Live Classes** to schedule a session (course, module, topic, learners, date, time, duration).
2. Click **Start Class** when ready — enrolled learners receive a real-time notification with a **Join** button.
3. Use the Zoom-style classroom controls (mic, camera, screen share, whiteboard, notes, chat with unread badge, people/raised hands).
4. Click **End Class** to finish for everyone. You will see *"You ended the class. You can now upload notes."*

### E. Creating & Grading Assignments
1. Go to **Assignments & Evaluation → Create Assignment**.
2. Follow the 5 guided steps: **Course → Student(s) → Type (`Notes`, `Video`, or `Code`) → Details → Publish**.
3. For **Code** assignments:
   - Either fill everything **manually** OR use the **Auto-Fill Coding Problem via API** bar (e.g., type `"sum of two even numbers"`, `"two sum"`, `"palindrome"`, `"fibonacci"`, or `"factorial"` and click **Fetch & Auto-Fill**).
   - Select the allowed languages — starter code tabs and the reference solution dropdown automatically show **only** the languages you selected.
   - Click **Run & Validate Test Cases** with a passing reference solution. Publishing is enabled once all test cases pass.
4. Click **Review Submissions** on any assignment to inspect learner files, videos, or code results, assign marks, give feedback, approve, reject, or request resubmission.

### F. Uploading Learning Materials
- Open **Learning Materials**, pick the course, enter title, description, **topic**, and **subtopic**, choose a file, preview it before saving, and upload (with live upload progress).

---

## 3. Admin Guide

Log in using the seeded Admin account to access `/admin`:
- **Overview**: platform-wide counts and engagement charts (users, verified skills, courses, enrollments, reports).
- **User Management**: search users, filter by role, suspend or reactivate accounts.
- **Mentor Skill Verification Queue**: inspect uploaded certificates, AI-assisted analysis, coding assessment scores, and teaching demo videos, then **Approve**, **Reject**, or **Request More Information** with review comments.
- **Course Management & Categories**: review, suspend, or remove courses and manage categories.
- **Reports & Complaints**: investigate and resolve reports submitted by learners or mentors.
- **Announcements**: broadcast platform-wide notices to all users.
