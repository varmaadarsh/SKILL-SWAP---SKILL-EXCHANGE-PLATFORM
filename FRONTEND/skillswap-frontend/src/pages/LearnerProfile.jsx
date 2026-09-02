import { useEffect, useState } from "react"
import { useParams, Link } from "react-router-dom"
import DashboardShell from "../components/DashboardShell.jsx"
import { Banner } from "../components/FormField.jsx"
import api from "../api/axios.js"

const LearnerProfile = () => {
  const { id } = useParams()
  const [learner, setLearner] = useState(null)
  const [learnSkills, setLearnSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    api
      .get(`/users/${id}/learner-profile`)
      .then(({ data }) => {
        setLearner(data.user)
        setLearnSkills(data.learnSkills || [])
      })
      .catch((err) => setError(err.response?.data?.message || "Could not load learner profile"))
      .finally(() => setLoading(false))
  }, [id])

  return (
    <DashboardShell>
      <Link to="/teach" className="font-body text-sm text-moss hover:text-coral mb-6 inline-block">
        ← Back to Mentor Hub
      </Link>

      {loading && <p className="font-body text-moss">Loading…</p>}
      {error && <Banner type="error">{error}</Banner>}

      {learner && (
        <>
          <div className="bg-white border border-paper-dim rounded-2xl p-8 mb-8 flex items-start gap-5">
            {learner.avatar ? (
              <img src={learner.avatar} alt="" referrerPolicy="no-referrer" className="w-20 h-20 rounded-full object-cover" />
            ) : (
              <div className="w-20 h-20 rounded-full bg-deep text-paper flex items-center justify-center font-display text-3xl shrink-0">
                {learner.username?.[0]?.toUpperCase() || "?"}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <p className="font-display text-2xl text-ink">{learner.username}</p>
                {learner.isVerified && (
                  <span className="font-mono text-[11px] text-emerald-700">✓ verified</span>
                )}
              </div>
              {learner.location && <p className="font-body text-sm text-moss mb-2">{learner.location}</p>}
              <p className="font-body text-ink">
                {learner.bio || <span className="text-moss/60 italic">This learner hasn't added a bio yet.</span>}
              </p>
            </div>
          </div>

          <h2 className="font-display text-xl text-ink mb-4">Skills they want to learn</h2>
          {learnSkills.length === 0 ? (
            <p className="font-body text-sm text-moss/70 italic">No skills on their learning list yet.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {learnSkills.map((s) => (
                <div key={s._id} className="bg-white border border-paper-dim rounded-xl p-4">
                  <p className="font-display text-lg text-ink">{s.title}</p>
                  <p className="font-mono text-xs text-moss">{s.category} · {s.level}</p>
                  {s.description && (
                    <p className="font-body text-sm text-moss mt-2 line-clamp-2">{s.description}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </DashboardShell>
  )
}

export default LearnerProfile
