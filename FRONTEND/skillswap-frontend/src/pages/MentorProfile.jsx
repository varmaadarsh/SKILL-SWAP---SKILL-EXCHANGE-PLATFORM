import { useEffect, useState } from "react"
import { useParams, Link } from "react-router-dom"
import DashboardShell from "../components/DashboardShell.jsx"
import SkillCard from "../components/SkillCard.jsx"
import EmptyState from "../components/EmptyState.jsx"
import { Banner } from "../components/FormField.jsx"
import api from "../api/axios.js"

const MentorProfile = () => {
  const { id } = useParams()
  const [mentor, setMentor] = useState(null)
  const [skills, setSkills] = useState([])
  const [ratingStats, setRatingStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      setError("")
      try {
        const [userRes, skillsRes] = await Promise.all([
          api.get(`/users/${id}`),
          api.get(`/skills/user/${id}`),
        ])
        if (!cancelled) {
          setMentor(userRes.data.user)
          setRatingStats(userRes.data.ratingStats || null)
          setSkills(skillsRes.data.skills)
        }
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || "Could not load this profile")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [id])

  return (
    <DashboardShell>
      <Link to="/learn" className="font-body text-sm text-moss hover:text-coral mb-6 inline-block">
        ← Back to Explore Skills
      </Link>

      {loading && <p className="font-body text-moss">Loading…</p>}
      {error && <Banner type="error">{error}</Banner>}

      {mentor && (
        <>
          <div className="bg-white border border-paper-dim rounded-2xl p-8 mb-8 flex items-start gap-5">
            {mentor.avatar ? (
              <img
                src={mentor.avatar}
                alt=""
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-full object-cover"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-deep text-paper flex items-center justify-center font-display text-3xl shrink-0">
                {mentor.username?.[0]?.toUpperCase() || "?"}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <p className="font-display text-2xl text-ink">{mentor.username}</p>
                {mentor.isVerified && (
                  <span className="font-mono text-[11px] text-emerald-700">✓ verified</span>
                )}
              </div>
              {mentor.location && (
                <p className="font-body text-sm text-moss mb-2">
                  {mentor.location}{mentor.timezone ? ` · ${mentor.timezone}` : ""}
                </p>
              )}
              {!mentor.location && mentor.timezone && (
                <p className="font-body text-sm text-moss mb-2">{mentor.timezone}</p>
              )}
              {ratingStats?.totalRatings > 0 && (
                <p className="font-mono text-xs text-amber-700 mb-2">
                  ★ {ratingStats.averageRating} ({ratingStats.totalRatings}{" "}
                  {ratingStats.totalRatings === 1 ? "review" : "reviews"})
                </p>
              )}
              <p className="font-body text-ink">
                {mentor.bio || <span className="text-moss/60 italic">This mentor hasn't added a bio yet.</span>}
              </p>
              {(mentor.skillsAttained || mentor.experience || mentor.achievements) && (
                <div className="mt-4 pt-4 border-t border-paper-dim space-y-2 text-sm font-body">
                  {mentor.skillsAttained && (
                    <p><span className="font-mono text-xs uppercase text-moss mr-2">Skills:</span>{mentor.skillsAttained}</p>
                  )}
                  {mentor.experience && (
                    <p><span className="font-mono text-xs uppercase text-moss mr-2">Experience:</span>{mentor.experience}</p>
                  )}
                  {mentor.achievements && (
                    <p><span className="font-mono text-xs uppercase text-moss mr-2">Achievements:</span>{mentor.achievements}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {ratingStats?.reviews?.length > 0 && (
            <div className="mb-8">
              <h2 className="font-display text-xl text-ink mb-4">Session reviews</h2>
              <div className="space-y-3">
                {ratingStats.reviews.map((r, i) => (
                  <div key={i} className="bg-white border border-paper-dim rounded-xl p-4">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="font-body text-sm font-semibold text-ink">
                        {r.from?.username || "Member"}{r.skillTitle ? ` · ${r.skillTitle}` : ""}
                      </p>
                      <span className="font-mono text-xs text-amber-700">
                        {"★".repeat(r.rating)}{"☆".repeat(Math.max(0, 5 - r.rating))}
                      </span>
                    </div>
                    {r.comment && <p className="font-body text-sm text-moss">{r.comment}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <h2 className="font-display text-xl text-ink mb-4">Skills {mentor.username} teaches</h2>

          {skills.length === 0 ? (
            <EmptyState
              icon="🧑‍🏫"
              title="No skills listed yet"
              description={`${mentor.username} hasn't added anything to teach yet.`}
            />
          ) : (
            <div className="grid sm:grid-cols-2 gap-5">
              {skills.map((skill) => (
                <SkillCard key={skill._id} skill={skill} />
              ))}
            </div>
          )}
        </>
      )}
    </DashboardShell>
  )
}

export default MentorProfile
