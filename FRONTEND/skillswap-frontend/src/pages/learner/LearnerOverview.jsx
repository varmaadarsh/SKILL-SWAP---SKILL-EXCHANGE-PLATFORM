import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  BookOpen, CheckCircle2, Clock, Video, ClipboardList, TrendingUp,
  ArrowRight, Compass, Award,
} from "lucide-react"
import api from "../../api/axios.js"
import { useAuth } from "../../context/AuthContext.jsx"
import StatCard from "../../components/ui/StatCard.jsx"
import StatusBadge from "../../components/ui/StatusBadge.jsx"

const LearnerOverview = () => {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [recommended, setRecommended] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get("/analytics/learner"),
      api.get("/courses/browse?sort=popular&limit=3"),
    ])
      .then(([analyticsRes, coursesRes]) => {
        setData(analyticsRes.data)
        setRecommended(coursesRes.data.courses || [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const s = data?.summary || {}
  const name = user?.fullName || user?.username || "Learner"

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
          <h1 className="font-display text-2xl sm:text-3xl text-ink">
            Welcome back, {name}!
          </h1>
          <p className="font-body text-sm text-moss mt-1">
            Track your active courses, upcoming live sessions, and skill progress.
          </p>
        </div>
        <Link
          to="/learner/courses"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-coral hover:bg-coral-dim text-white font-body text-sm font-semibold transition-colors shrink-0"
        >
          <Compass className="w-4 h-4" /> Explore Courses
        </Link>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Total Enrolled" value={s.totalEnrolled ?? 0} icon={BookOpen} accent="deep" />
        <StatCard label="Active Courses" value={s.activeCourses ?? 0} icon={Clock} accent="sky" />
        <StatCard label="Completed" value={s.completedCourses ?? 0} icon={CheckCircle2} accent="emerald" />
        <StatCard label="Upcoming Classes" value={s.upcomingClassesCount ?? 0} icon={Video} accent="coral" />
        <StatCard label="Pending Assignments" value={s.pendingAssignments ?? 0} icon={ClipboardList} accent="amber" />
        <StatCard
          label="Overall Progress"
          value={`${s.avgProgress ?? 0}%`}
          sub={`${s.certificatesCount ?? 0} certificate${s.certificatesCount === 1 ? "" : "s"} earned`}
          icon={TrendingUp}
          accent="deep"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Continue Learning */}
        <section className="lg:col-span-2 bg-white border border-paper-dim rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg text-ink">Continue Learning</h2>
            <Link to="/learner/enrolled" className="text-xs font-body font-medium text-coral hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {(data?.recentEnrollments || []).length === 0 ? (
            <div className="py-10 text-center">
              <BookOpen className="w-10 h-10 text-moss/40 mx-auto mb-3" />
              <p className="font-body text-sm text-moss mb-4">You haven&apos;t enrolled in any courses yet.</p>
              <Link to="/learner/courses" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-deep text-paper text-sm font-body hover:bg-deep-light transition-colors">
                Browse Available Courses
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {data.recentEnrollments.map((en) => (
                <Link
                  key={en._id}
                  to={`/learner/enrolled/${en.course?._id}`}
                  className="flex items-center justify-between gap-4 p-4 rounded-xl border border-paper-dim hover:border-coral/40 hover:bg-paper/40 transition-all"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-body text-sm font-semibold text-ink truncate">
                        {en.course?.title || "Course"}
                      </p>
                      <StatusBadge status={en.status} />
                    </div>
                    <p className="font-mono text-[11px] text-moss">
                      {en.course?.category} · {en.course?.level}
                    </p>
                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="flex-1 h-2 bg-paper-dim rounded-full overflow-hidden">
                        <div className="h-full bg-coral rounded-full transition-all" style={{ width: `${en.progressPct || 0}%` }} />
                      </div>
                      <span className="font-mono text-xs text-ink tabular-nums">{en.progressPct || 0}%</span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-moss shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Upcoming Classes */}
        <section className="bg-white border border-paper-dim rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg text-ink">Upcoming Classes</h2>
            <Link to="/learner/classes" className="text-xs font-body font-medium text-coral hover:underline">
              Schedule
            </Link>
          </div>
          {(data?.upcomingClasses || []).length === 0 ? (
            <div className="py-10 text-center">
              <Video className="w-9 h-9 text-moss/40 mx-auto mb-2" />
              <p className="font-body text-sm text-moss">No upcoming classes scheduled.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.upcomingClasses.map((cls) => (
                <div key={cls._id} className="p-3.5 rounded-xl bg-paper/60 border border-paper-dim">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-body text-sm font-semibold text-ink truncate">{cls.title}</p>
                    <StatusBadge status={cls.status} />
                  </div>
                  <p className="font-body text-xs text-moss mt-1 truncate">{cls.course?.title}</p>
                  <p className="font-mono text-[11px] text-deep mt-2">
                    {new Date(cls.scheduledDate).toLocaleDateString()} · {cls.startTime} ({cls.durationMinutes}m)
                  </p>
                  {cls.status === "ongoing" && (
                    <Link
                      to={`/session/class/${cls._id}`}
                      className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-coral text-white text-xs font-semibold hover:bg-coral-dim"
                    >
                      Join Live Now
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recommended Courses */}
      <section className="bg-white border border-paper-dim rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg text-ink">Recommended Courses</h2>
          <Link to="/learner/courses" className="text-xs font-body font-medium text-coral hover:underline flex items-center gap-1">
            Browse catalog <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {recommended.length === 0 ? (
          <p className="font-body text-sm text-moss py-4">No published courses available yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recommended.map((c) => (
              <Link
                key={c._id}
                to={`/learner/courses/${c._id}`}
                className="group border border-paper-dim rounded-2xl overflow-hidden hover:border-coral/40 hover:shadow-sm transition-all flex flex-col"
              >
                <div className="h-32 bg-deep flex items-center justify-center overflow-hidden">
                  {c.thumbnail ? (
                    <img src={c.thumbnail} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  ) : (
                    <Award className="w-9 h-9 text-paper/40" />
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <span className="font-mono text-[10px] uppercase text-coral">{c.category}</span>
                  <p className="font-display text-base text-ink mt-1 line-clamp-1">{c.title}</p>
                  <p className="font-body text-xs text-moss mt-1">
                    by {c.mentor?.fullName || c.mentor?.username} · {c.level}
                  </p>
                  <div className="mt-auto pt-3 flex items-center justify-between text-[11px] font-mono text-moss">
                    <span>{c.enrolledCount || 0} learners</span>
                    <span>{c.durationWeeks || 4} wks</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default LearnerOverview
