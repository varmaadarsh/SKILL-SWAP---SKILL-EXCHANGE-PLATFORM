import { Routes, Route, Navigate } from "react-router-dom"
import Landing from "./pages/Landing.jsx"
import Signup from "./pages/Signup.jsx"
import Login from "./pages/Login.jsx"
import VerifyEmail from "./pages/VerifyEmail.jsx"
import ForgotPassword from "./pages/ForgotPassword.jsx"
import ResetPassword from "./pages/ResetPassword.jsx"
import Dashboard from "./pages/Dashboard.jsx"
import Profile from "./pages/Profile.jsx"
import LearnerDashboard from "./pages/LearnerDashboard.jsx"
import MentorDashboard from "./pages/MentorDashboard.jsx"
import MentorProfile from "./pages/MentorProfile.jsx"
import LearnerProfile from "./pages/LearnerProfile.jsx"
import SkillDetail from "./pages/SkillDetail.jsx"
import VerifySkill from "./pages/VerifySkill.jsx"
import LiveSession from "./pages/LiveSession.jsx"
import ProtectedRoute from "./components/ProtectedRoute.jsx"

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/verify-email/:token" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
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
        path="/learn"
        element={
          <ProtectedRoute>
            <LearnerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/teach"
        element={
          <ProtectedRoute>
            <MentorDashboard />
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
      <Route
        path="/session/:id"
        element={
          <ProtectedRoute>
            <LiveSession />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App
