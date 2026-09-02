import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "../context/AuthContext.jsx"
import DashboardShell from "../components/DashboardShell.jsx"
import api from "../api/axios.js"

// This is the home base after login.
const Dashboard = () => {
  const { user } = useAuth()
  const [upcoming, setUpcoming] = useState([])
  const [loadingSessions, setLoadingSessions] = useState(true)

  const profileIncomplete = !user?.bio && !user?.location

  useEffect(() => {
    // Combine both roles - a user might have upcoming sessions as a learner
    // AND as a mentor, and both should show up on the home dashboard
    Promise.all([api.get("/bookings/learner"), api.get("/bookings/mentor")])
      .then(([learnerRes, mentorRes]) => {
        const combined = [
          ...learnerRes.data.bookings.map((b) => ({ ...b, role: "learner" })),
          ...mentorRes.data.bookings.map((b) => ({ ...b, role: "mentor" })),
        ]
          .filter((b) => b.status === "confirmed")
          .sort((a, b) => new Date(a.scheduledDate) - new Date(b.scheduledDate))
          .slice(0, 3)
        setUpcoming(combined)
      })
      .catch(() => {})
      .finally(() => setLoadingSessions(false))
  }, [])

  return (
    <DashboardShell>
      <div className="mb-8">
        <h1 className="font-display text-3xl text-ink mb-1">
          Welcome back, {user?.username}
        </h1>
        <p className="font-body text-moss">
          {user?.isVerified ? "Your account is verified." : "Please verify your email."}
        </p>
      </div>

      {profileIncomplete && (
        <div className="mb-8 bg-deep/5 border border-deep/20 rounded-xl px-5 py-4 flex items-center justify-between">
          <p className="font-body text-sm text-deep">
            Your profile is looking a little empty — add a bio so people know who they're swapping skills with.
          </p>
          <Link
            to="/profile"
            className="font-body text-sm font-semibold text-coral hover:text-coral-dim whitespace-nowrap ml-4"
          >
            Complete profile →
          </Link>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-5">
        {/* Skills teaching */}
        <Link
          to="/teach"
          className="bg-white border border-paper-dim rounded-2xl p-6 hover:border-coral/40 transition-colors"
        >
          <p className="font-mono text-xs uppercase tracking-wide text-moss mb-2">Skills You Teach</p>
          <p className="font-display text-2xl text-ink mb-2">Mentor Hub</p>
          <p className="font-body text-sm text-moss mb-4">
            List a skill so others can find and book you.
          </p>
          <span className="inline-block font-body text-xs font-semibold text-coral">
            Manage your skills →
          </span>
        </Link>

        {/* Skills learning */}
        <Link
          to="/learn"
          className="bg-white border border-paper-dim rounded-2xl p-6 hover:border-coral/40 transition-colors"
        >
          <p className="font-mono text-xs uppercase tracking-wide text-moss mb-2">Skills You Want</p>
          <p className="font-display text-2xl text-ink mb-2">Learner Hub</p>
          <p className="font-body text-sm text-moss mb-4">
            Explore mentors and add what you're hoping to learn.
          </p>
          <span className="inline-block font-body text-xs font-semibold text-coral">
            Explore skills →
          </span>
        </Link>
      </div>

      {/* Upcoming sessions - now live, pulling real confirmed bookings */}
      <div className="mt-8 bg-white border border-paper-dim rounded-2xl p-6">
        <p className="font-mono text-xs uppercase tracking-wide text-moss mb-3">Upcoming Sessions</p>

        {loadingSessions ? (
          <p className="font-body text-sm text-moss">Loading…</p>
        ) : upcoming.length === 0 ? (
          <p className="font-body text-sm text-moss/70 italic">
            No upcoming sessions — book one from a mentor's profile, or check your requests if
            you're mentoring.
          </p>
        ) : (
          <div className="space-y-3">
            {upcoming.map((booking) => (
              <div
                key={booking._id}
                className="flex items-center justify-between border border-paper-dim rounded-xl px-4 py-3"
              >
                <div>
                  <p className="font-body text-sm font-semibold text-ink">{booking.skill?.title}</p>
                  <p className="font-body text-xs text-moss">
                    {booking.role === "learner"
                      ? `with ${booking.mentor?.username}`
                      : `with ${booking.learner?.username}`}{" "}
                    ·{" "}
                    {new Date(booking.scheduledDate).toLocaleDateString(undefined, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}{" "}
                    at {booking.scheduledTime}
                  </p>
                </div>
                <Link
                  to={`/session/${booking._id}`}
                  className="font-body text-xs font-semibold text-coral hover:text-coral-dim whitespace-nowrap"
                >
                  Join session →
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  )
}

export default Dashboard
