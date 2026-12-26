import { Navigate } from "react-router-dom"
import { useAuth } from "../../context/AuthContext.jsx"
import { getRoleHome } from "../../utils/roleHome.js"

const RoleRoute = ({ allowedRoles, children }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <p className="font-body text-moss">Loading…</p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role || "learner")) {
    return <Navigate to={getRoleHome(user.role)} replace />
  }

  return children
}

export default RoleRoute
