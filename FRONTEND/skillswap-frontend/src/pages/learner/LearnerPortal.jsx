import { Routes, Route, Navigate, useNavigate } from "react-router-dom"
import {
  LayoutDashboard, Compass, Send, BookOpen, Video, ClipboardList,
  TrendingUp, FolderOpen, Award, MessageSquare, Bell, Star, Settings,
} from "lucide-react"
import AppShell from "../../components/ui/AppShell.jsx"
import CourseDetailPage from "../CourseDetailPage.jsx"
import ChatPage from "../../components/shared/ChatPage.jsx"
import NotificationsPage from "../../components/shared/NotificationsPage.jsx"
import ProfileSettingsPage from "../../components/shared/ProfileSettingsPage.jsx"
import LearnerOverview from "./LearnerOverview.jsx"
import LearnerCourses from "./LearnerCourses.jsx"
import LearnerRequests from "./LearnerRequests.jsx"
import LearnerEnrolled from "./LearnerEnrolled.jsx"
import LearnerWorkspace from "./LearnerWorkspace.jsx"
import LearnerClasses from "./LearnerClasses.jsx"
import LearnerAssignments from "./LearnerAssignments.jsx"
import LearnerAssignmentDetail from "./LearnerAssignmentDetail.jsx"
import LearnerProgress from "./LearnerProgress.jsx"
import {
  LearnerMaterials,
  LearnerCertificates,
  LearnerReviews,
} from "./LearnerExtras.jsx"

const NAV_ITEMS = [
  { to: "/learner", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/learner/courses", label: "Available Courses", icon: Compass },
  { to: "/learner/requests", label: "My Requests", icon: Send },
  { to: "/learner/enrolled", label: "My Enrolled Courses", icon: BookOpen },
  { to: "/learner/classes", label: "Scheduled Live Classes", icon: Video },
  { to: "/learner/assignments", label: "Assignments", icon: ClipboardList },
  { to: "/learner/progress", label: "My Progress", icon: TrendingUp },
  { to: "/learner/materials", label: "Learning Materials", icon: FolderOpen },
  { to: "/learner/certificates", label: "Certificates", icon: Award },
  { to: "/learner/chat", label: "Chat", icon: MessageSquare },
  { to: "/learner/notifications", label: "Notifications", icon: Bell },
  { to: "/learner/reviews", label: "Reviews & Feedback", icon: Star },
  { to: "/learner/settings", label: "Profile & Settings", icon: Settings },
]

const LearnerPortal = () => {
  const navigate = useNavigate()

  return (
    <AppShell
      navItems={NAV_ITEMS}
      portalLabel="Learner Hub"
      searchPlaceholder="Search courses, skills, mentors…"
      onSearchSubmit={(q) => navigate(`/learner/courses${q ? `?q=${encodeURIComponent(q)}` : ""}`)}
      chatLink="/learner/chat"
      profileLink="/learner/settings"
    >
      <Routes>
        <Route index element={<LearnerOverview />} />
        <Route path="courses" element={<LearnerCourses />} />
        <Route path="courses/:id" element={<CourseDetailPage embedded basePath="/learner/courses" />} />
        <Route path="requests" element={<LearnerRequests />} />
        <Route path="enrolled" element={<LearnerEnrolled />} />
        <Route path="enrolled/:courseId" element={<LearnerWorkspace />} />
        <Route path="classes" element={<LearnerClasses />} />
        <Route path="assignments" element={<LearnerAssignments />} />
        <Route path="assignments/:id" element={<LearnerAssignmentDetail />} />
        <Route path="progress" element={<LearnerProgress />} />
        <Route path="materials" element={<LearnerMaterials />} />
        <Route path="certificates" element={<LearnerCertificates />} />
        <Route path="chat" element={<ChatPage role="learner" />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="reviews" element={<LearnerReviews />} />
        <Route path="settings" element={<ProfileSettingsPage />} />
        <Route path="*" element={<Navigate to="/learner" replace />} />
      </Routes>
    </AppShell>
  )
}

export default LearnerPortal
