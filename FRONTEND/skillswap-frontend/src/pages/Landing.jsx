import { Link, Navigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext.jsx"

// The actual front door of the app. Previously "/" just hard-redirected to
// /login with nothing to look at first - this gives new visitors something
// real to read before deciding to sign up, and sends already-logged-in users
// straight past it to their dashboard.
const FEATURES = [
  {
    icon: "🤝",
    title: "Swap skills, not cash",
    description: "Teach what you know, learn what you don't. Book real sessions with real people.",
  },
  {
    icon: "✅",
    title: "Verified, not just claimed",
    description:
      "Technical skills get a sandboxed coding test. Non-technical skills go through peer review. No empty claims.",
  },
  {
    icon: "🎥",
    title: "Live sessions, built in",
    description: "Video call, real-time chat, a shared whiteboard, and screen share - all in one room, no extra app.",
  },
  {
    icon: "📋",
    title: "Practice that sticks",
    description:
      "Mentors assign hands-on tasks - a real in-browser code editor with instant sandboxed feedback, or record/upload proof of practice.",
  },
]

const Landing = () => {
  const { user, loading } = useAuth()

  if (!loading && user) return <Navigate to="/dashboard" replace />

  return (
    <div className="min-h-screen bg-paper">
      <nav className="border-b border-paper-dim">
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between">
          <span className="font-display text-xl text-deep tracking-tight">
            Skill<span className="text-coral">Swap</span>
          </span>
          <div className="flex items-center gap-4">
            <Link to="/login" className="font-body text-sm text-ink hover:text-coral transition-colors">
              Log in
            </Link>
            <Link
              to="/signup"
              className="font-body text-sm font-semibold px-4 py-2 rounded-lg bg-deep text-paper hover:bg-deep/90 transition-colors"
            >
              Sign up
            </Link>
          </div>
        </div>
      </nav>

      <header className="max-w-3xl mx-auto px-6 pt-20 pb-16 text-center">
        <h1 className="font-display text-4xl sm:text-5xl text-ink leading-tight mb-5">
          Learn anything. Teach anything.
          <br />
          <span className="text-coral">Prove it actually works.</span>
        </h1>
        <p className="font-body text-lg text-moss mb-8 max-w-xl mx-auto">
          SkillSwap connects people who want to learn with people who want to teach - with real
          verification, real live sessions, and real practice, not just a profile that says "expert."
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link
            to="/signup"
            className="font-body text-sm font-semibold px-6 py-3 rounded-lg bg-coral text-white hover:bg-coral-dim transition-colors"
          >
            Get started free
          </Link>
          <Link
            to="/login"
            className="font-body text-sm font-semibold px-6 py-3 rounded-lg border border-paper-dim text-ink hover:bg-white transition-colors"
          >
            I already have an account
          </Link>
        </div>
      </header>

      <section className="max-w-5xl mx-auto px-6 pb-24">
        <div className="grid sm:grid-cols-2 gap-5">
          {FEATURES.map((f) => (
            <div key={f.title} className="bg-white border border-paper-dim rounded-2xl p-6">
              <p className="text-2xl mb-3">{f.icon}</p>
              <p className="font-display text-lg text-ink mb-2">{f.title}</p>
              <p className="font-body text-sm text-moss">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-paper-dim py-8 text-center">
        <p className="font-body text-xs text-moss/70">
          Skill<span className="text-coral">Swap</span> — a peer-to-peer skill exchange platform.
        </p>
      </footer>
    </div>
  )
}

export default Landing
