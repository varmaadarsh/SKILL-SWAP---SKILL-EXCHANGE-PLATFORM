import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext.jsx"
import NotificationBell from "./NotificationBell.jsx"

// Shared top navigation for every logged-in page (Dashboard, Profile, and
// everything we build after this). Keeping it as one component means the
// nav only needs to change in one place as we add more pages later.
const Navbar = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate("/login")
  }

  return (
    <nav className="border-b border-paper-dim bg-paper/80 backdrop-blur sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/dashboard" className="font-display text-xl text-deep tracking-tight">
          Skill<span className="text-coral">Swap</span>
        </Link>

        <div className="flex items-center gap-6">
          <Link
            to="/dashboard"
            className="font-body text-sm text-ink hover:text-coral transition-colors"
          >
            Dashboard
          </Link>
          <Link
            to="/learn"
            className="font-body text-sm text-ink hover:text-coral transition-colors"
          >
            Learner Hub
          </Link>
          <Link
            to="/teach"
            className="font-body text-sm text-ink hover:text-coral transition-colors"
          >
            Mentor Hub
          </Link>
          <Link
            to="/profile"
            className="font-body text-sm text-ink hover:text-coral transition-colors"
          >
            Profile
          </Link>

          <div className="flex items-center gap-3 pl-4 border-l border-paper-dim">
            <NotificationBell />
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt=""
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-deep text-paper flex items-center justify-center font-body text-xs font-semibold">
                {user?.username?.[0]?.toUpperCase() || "?"}
              </div>
            )}
            <button
              onClick={handleLogout}
              className="font-body text-sm text-moss hover:text-coral-dim transition-colors"
            >
              Log out
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
