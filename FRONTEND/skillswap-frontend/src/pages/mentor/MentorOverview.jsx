import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  ShieldCheck, BookOpen, Users, Inbox, Video, ClipboardCheck,
  PlusCircle, ArrowRight, Star,
} from "lucide-react"
import api from "../../api/axios.js"
import { useAuth } from "../../context/AuthContext.jsx"
import StatCard from "../../components/ui/StatCard.jsx"
import StatusBadge from "../../components/ui/StatusBadge.jsx"

const MentorOverview = () => {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get("/analytics/mentor"),
      api.get("/enrollments/requests/mentor?status=pending"),
    ])
      .then(([analyticsRes, reqRes]) => {
        setData(analyticsRes.data)
        setRequests(reqRes.data.requests || [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const s = data?.summary || {}
  const name = user?.fullName || user?.username || "Mentor"

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 bg-paper-dim rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 bg-white border border-paper-dim rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-ink">Welcome back, {name}!</h1>
          <p className="font-body text-sm text-moss mt-1">
            Verify skills, publish structured courses, mentor learners, and evaluate submissions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/mentor/skills"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-deep text-paper text-sm font-body font-medium hover:bg-deep-light transition-colors"
          >
            <ShieldCheck className="w-4 h-4" /> My Skills
          </Link>
          <Link
            to="/mentor/courses"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-coral text-white text-sm font-body font-semibold hover:bg-coral-dim transition-colors"
          >
            <PlusCircle className="w-4 h-4" /> My Courses
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Verified Skills" value={s.verifiedSkills ?? 0} sub={`${s.totalSkills ?? 0} total added`} icon={ShieldCheck} accent="emerald" />
        <StatCard label="Published Courses" value={s.publishedCourses ?? 0} sub={`${s.totalCourses ?? 0} total courses`} icon={BookOpen} accent="deep" />
        <StatCard label="Total Learners" value={s.totalLearners ?? 0} sub={`${s.activeLearners ?? 0} active`} icon={Users} accent="sky" />
        <StatCard label="Pending Requests" value={requests.length} icon={Inbox} accent="coral" />
        <StatCard label="Upcoming Classes" value={s.upcomingClassesCount ?? 0} icon={Video} accent="amber" />
        <StatCard
          label="Pending Evaluations"
          value={s.pendingEvalCount ?? 0}
          sub={s.avgRating ? `Avg rating: ${s.avgRating}★` : "No reviews yet"}
          icon={ClipboardCheck}
          accent="deep"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Booking Requests */}
        <section className="bg-white border border-paper-dim rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg text-ink">Pending Booking Requests</h2>
            <Link to="/mentor/requests" className="text-xs font-body font-medium text-coral hover:underline flex items-center gap-1">
              Manage <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {requests.length === 0 ? (
            <p className="font-body text-sm text-moss py-8 text-center">No pending requests right now.</p>
          ) : (
            <div className="space-y-3">
              {requests.slice(0, 4).map((r) => (
                <div key={r._id} className="p-3.5 rounded-xl bg-paper/60 border border-paper-dim flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-body text-sm font-semibold text-ink truncate">
                      {r.learner?.fullName || r.learner?.username}
                    </p>
                    <p className="font-body text-xs text-moss truncate">{r.course?.title}</p>
                    <p className="font-mono text-[10px] uppercase text-coral mt-0.5">
                      {r.learningModel === "mutual" ? `Mutual: ${r.offeredSkill}` : "One-Way Mentorship"}
                    </p>
                  </div>
                  <Link to="/mentor/requests" className="px-3 py-1.5 rounded-lg bg-deep text-paper text-xs font-medium shrink-0">
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Upcoming Classes */}
        <section className="bg-white border border-paper-dim rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg text-ink">Upcoming Live Classes</h2>
            <Link to="/mentor/classes" className="text-xs font-body font-medium text-coral hover:underline">
              Schedule
            </Link>
          </div>
          {(data?.upcomingClasses || []).length === 0 ? (
            <p className="font-body text-sm text-moss py-8 text-center">No classes scheduled yet.</p>
          ) : (
            <div className="space-y-3">
              {data.upcomingClasses.map((cls) => (
                <div key={cls._id} className="p-3.5 rounded-xl bg-paper/60 border border-paper-dim flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-body text-sm font-semibold text-ink truncate">{cls.title}</p>
                      <StatusBadge status={cls.status} />
                    </div>
                    <p className="font-mono text-[11px] text-moss mt-0.5">
                      {cls.course?.title} · {new Date(cls.scheduledDate).toLocaleDateString()} {cls.startTime}
                    </p>
                  </div>
                  <Link to={`/session/class/${cls._id}`} className="px-3 py-1.5 rounded-lg bg-coral text-white text-xs font-semibold shrink-0">
                    Start
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Reviews */}
      <section className="bg-white border border-paper-dim rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg text-ink">Recent Reviews</h2>
          <Link to="/mentor/reviews" className="text-xs font-body font-medium text-coral hover:underline">View all</Link>
        </div>
        {(data?.recentReviews || []).length === 0 ? (
          <p className="font-body text-sm text-moss py-4">No learner reviews yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.recentReviews.slice(0, 4).map((r) => (
              <div key={r._id} className="p-4 rounded-xl bg-paper/50 border border-paper-dim space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="font-body text-sm font-semibold text-ink">{r.learner?.fullName || r.learner?.username}</p>
                  <span className="inline-flex items-center gap-1 text-xs font-mono text-amber-600 font-semibold">
                    <Star className="w-3.5 h-3.5 fill-amber-400" /> {r.rating}/5
                  </span>
                </div>
                <p className="font-mono text-[10px] text-moss uppercase">{r.course?.title}</p>
                <p className="font-body text-xs text-ink line-clamp-2">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default MentorOverview
