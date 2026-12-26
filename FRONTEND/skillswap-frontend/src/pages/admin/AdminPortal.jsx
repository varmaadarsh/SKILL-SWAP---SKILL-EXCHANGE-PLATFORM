import { Routes, Route, Navigate, useNavigate } from "react-router-dom"
import {
  LayoutDashboard, Users, ShieldCheck, BookOpen, Flag, Megaphone, History, Settings,
} from "lucide-react"
import AppShell from "../../components/ui/AppShell.jsx"
import ProfileSettingsPage from "../../components/shared/ProfileSettingsPage.jsx"
import AdminOverview from "./AdminOverview.jsx"
import AdminUsers from "./AdminUsers.jsx"
import AdminVerifications from "./AdminVerifications.jsx"
import {
  AdminCourses,
  AdminReports,
  AdminAnnouncements,
  AdminAuditLogs,
} from "./AdminExtras.jsx"

const NAV_ITEMS = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/verifications", label: "Verification Queue", icon: ShieldCheck },
  { to: "/admin/users", label: "User Management", icon: Users },
  { to: "/admin/courses", label: "Courses & Categories", icon: BookOpen },
  { to: "/admin/reports", label: "Reports & Complaints", icon: Flag },
  { to: "/admin/announcements", label: "Announcements", icon: Megaphone },
  { to: "/admin/audit-logs", label: "Audit Logs", icon: History },
  { to: "/admin/settings", label: "Settings", icon: Settings },
]

const AdminPortal = () => {
  const navigate = useNavigate()

  return (
    <AppShell
      navItems={NAV_ITEMS}
      portalLabel="Admin Console"
      searchPlaceholder="Search users…"
      onSearchSubmit={(q) => navigate(`/admin/users${q ? `?q=${encodeURIComponent(q)}` : ""}`)}
      profileLink="/admin/settings"
    >
      <Routes>
        <Route index element={<AdminOverview />} />
        <Route path="verifications" element={<AdminVerifications />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="courses" element={<AdminCourses />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="announcements" element={<AdminAnnouncements />} />
        <Route path="audit-logs" element={<AdminAuditLogs />} />
        <Route path="settings" element={<ProfileSettingsPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AppShell>
  )
}

export default AdminPortal
