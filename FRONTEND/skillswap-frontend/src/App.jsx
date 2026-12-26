import { Routes, Route, Navigate } from "react-router-dom"
import Landing from "./pages/Landing.jsx"
import Signup from "./pages/Signup.jsx"
import Login from "./pages/Login.jsx"
import VerifyEmail from "./pages/VerifyEmail.jsx"
import ForgotPassword from "./pages/ForgotPassword.jsx"
import ResetPassword from "./pages/ResetPassword.jsx"
import PublicCourses from "./pages/PublicCourses.jsx"
import CourseDetailPage from "./pages/CourseDetailPage.jsx"
import VerifyCertificate from "./pages/VerifyCertificate.jsx"
import LearnerPortal from "./pages/learner/LearnerPortal.jsx"
import MentorPortal from "./pages/mentor/MentorPortal.jsx"
import AdminPortal from "./pages/admin/AdminPortal.jsx"
import Profile from "./pages/Profile.jsx"
import LearnerDashboard from "./pages/LearnerDashboard.jsx"
import MentorDashboard from "./pages/MentorDashboard.jsx"
import MentorProfile from "./pages/MentorProfile.jsx"
import LearnerProfile from "./pages/LearnerProfile.jsx"
import SkillDetail from "./pages/SkillDetail.jsx"
import VerifySkill from "./pages/VerifySkill.jsx"
import LiveSession from "./pages/LiveSession.jsx"
import ProtectedRoute from "./components/ProtectedRoute.jsx"
import RoleRoute from "./components/ui/RoleRoute.jsx"
import { useAuth } from "./context/AuthContext.jsx"
import { getRoleHome } from "./utils/roleHome.js"

const RoleRedirect = ({ fallback }) => {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={fallback || getRoleHome(user.role)} replace />
}

function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<Landing />} />
      <Route path="/courses" element={<PublicCourses />} />
      <Route path="/courses/:id" element={<CourseDetailPage />} />
      <Route path="/verify-certificate/:code" element={<VerifyCertificate />} />

      {/* Auth */}
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/verify-email/:token" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />

      {/* New Role-Based SaaS Portals */}
      <Route
        path="/learner/*"
        element={
          <ProtectedRoute>
            <LearnerPortal />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mentor/*"
        element={
          <ProtectedRoute>
            <MentorPortal />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/*"
        element={
          <RoleRoute allowedRoles={["admin"]}>
            <AdminPortal />
          </RoleRoute>
        }
      />

      {/* Smart redirects for legacy dashboard URLs */}
      <Route path="/dashboard" element={<RoleRedirect />} />
      <Route path="/learn" element={<RoleRedirect fallback="/learner" />} />
      <Route path="/teach" element={<RoleRedirect fallback="/mentor" />} />

      {/* Legacy hubs kept accessible for classic 1:1 practice tasks & AI assessments */}
      <Route
        path="/legacy/learn"
        element={
          <ProtectedRoute>
            <LearnerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/legacy/teach"
        element={
          <ProtectedRoute>
            <MentorDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mentors/:id"
        element={
          <ProtectedRoute>
            <MentorProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/learners/:id"
        element={
          <ProtectedRoute>
            <LearnerProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/skills/:id"
        element={
          <ProtectedRoute>
            <SkillDetail />
          </ProtectedRoute>
        }
      />
      <Route
        path="/skills/:id/verify"
        element={
          <ProtectedRoute>
            <VerifySkill />
          </ProtectedRoute>
        }
      />

      {/* Live WebRTC Classrooms (both course LiveClass & legacy Booking) */}
      <Route
        path="/session/class/:id"
        element={
          <ProtectedRoute>
            <LiveSession mode="class" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/session/:id"
        element={
          <ProtectedRoute>
            <LiveSession mode="booking" />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
