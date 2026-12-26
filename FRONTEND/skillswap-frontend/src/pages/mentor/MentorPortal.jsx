import { Routes, Route, Navigate, useNavigate } from "react-router-dom"
import {
  LayoutDashboard, Layers, BookOpen, Inbox,
  Users, Video, ClipboardCheck, FolderOpen, CalendarCheck, BarChart3,
  MessageSquare, Bell, Star, Settings,
} from "lucide-react"
import AppShell from "../../components/ui/AppShell.jsx"
import ChatPage from "../../components/shared/ChatPage.jsx"
import NotificationsPage from "../../components/shared/NotificationsPage.jsx"
import ProfileSettingsPage from "../../components/shared/ProfileSettingsPage.jsx"
import MentorOverview from "./MentorOverview.jsx"
import MentorSkills from "./MentorSkills.jsx"
import MentorVerification from "./MentorVerification.jsx"
import CourseBuilder from "./CourseBuilder.jsx"
import MentorCourses from "./MentorCourses.jsx"
import MentorRequests from "./MentorRequests.jsx"
import MentorLearners from "./MentorLearners.jsx"
import MentorClasses from "./MentorClasses.jsx"
import MentorAssignments from "./MentorAssignments.jsx"
import {
  MentorMaterials,
  MentorAttendance,
  MentorAnalytics,
  MentorReviews,
} from "./MentorExtras.jsx"

const NAV_ITEMS = [
  { to: "/mentor", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/mentor/skills", label: "My Skills", icon: Layers },
  { to: "/mentor/courses", label: "My Courses", icon: BookOpen, end: true },
  { to: "/mentor/requests", label: "Booking Requests", icon: Inbox },
  { to: "/mentor/learners", label: "My Learners", icon: Users },
  { to: "/mentor/classes", label: "Scheduled Live Classes", icon: Video },
  { to: "/mentor/assignments", label: "Assignments & Eval", icon: ClipboardCheck },
  { to: "/mentor/materials", label: "Learning Materials", icon: FolderOpen },
  { to: "/mentor/attendance", label: "Attendance", icon: CalendarCheck },
  { to: "/mentor/analytics", label: "Course Analytics", icon: BarChart3 },
  { to: "/mentor/chat", label: "Chat", icon: MessageSquare },
  { to: "/mentor/notifications", label: "Notifications", icon: Bell },
  { to: "/mentor/reviews", label: "Reviews & Feedback", icon: Star },
  { to: "/mentor/settings", label: "Profile & Settings", icon: Settings },
]

const MentorPortal = () => {
  const navigate = useNavigate()

  return (
    <AppShell
      navItems={NAV_ITEMS}
      portalLabel="Mentor Hub"
      searchPlaceholder="Search your courses or learners…"
      onSearchSubmit={(q) => navigate(`/mentor/courses${q ? `?q=${encodeURIComponent(q)}` : ""}`)}
      chatLink="/mentor/chat"
      profileLink="/mentor/settings"
    >
      <Routes>
        <Route index element={<MentorOverview />} />
        <Route path="verification" element={<MentorVerification />} />
        <Route path="verification/:skillId" element={<MentorVerification />} />
        <Route path="skills" element={<MentorSkills />} />
        <Route path="courses/new" element={<CourseBuilder />} />
        <Route path="courses/:id/edit" element={<CourseBuilder />} />
        <Route path="courses" element={<MentorCourses />} />
        <Route path="requests" element={<MentorRequests />} />
        <Route path="learners" element={<MentorLearners />} />
        <Route path="classes" element={<MentorClasses />} />
        <Route path="assignments" element={<MentorAssignments />} />
        <Route path="materials" element={<MentorMaterials />} />
        <Route path="attendance" element={<MentorAttendance />} />
        <Route path="analytics" element={<MentorAnalytics />} />
        <Route path="chat" element={<ChatPage role="mentor" />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="reviews" element={<MentorReviews />} />
        <Route path="settings" element={<ProfileSettingsPage />} />
        <Route path="*" element={<Navigate to="/mentor" replace />} />
      </Routes>
    </AppShell>
  )
}

export default MentorPortal
