import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { BookOpen, Calendar, ArrowRight } from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"

const LearnerEnrolled = () => {
  const [enrollments, setEnrollments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get("/enrollments/mine")
      .then(({ data }) => setEnrollments(data.enrollments || []))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">My Enrolled Courses</h1>
        <p className="font-body text-sm text-moss mt-1">Open any course to access your roadmap, live classes, resources, and assignments.</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2].map((i) => <div key={i} className="h-56 bg-white border border-paper-dim rounded-2xl animate-pulse" />)}
        </div>
      ) : enrollments.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
          <BookOpen className="w-10 h-10 text-moss/40 mx-auto mb-3" />
          <p className="font-display text-lg text-ink mb-1">No enrolled courses yet</p>
          <p className="font-body text-sm text-moss mb-4">Once a mentor accepts your booking request, your course workspace appears here.</p>
          <Link to="/learner/courses" className="inline-flex px-4 py-2 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim">
            Explore Courses
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {enrollments.map((en) => {
            const c = en.course
            if (!c) return null
            const totalModules = c.modules?.length || 0
            const doneModules = en.completedModules?.length || 0
            return (
              <div key={en._id} className="bg-white border border-paper-dim rounded-2xl overflow-hidden flex flex-col hover:border-coral/40 transition-all">
                <div className="h-36 bg-deep relative overflow-hidden">
                  {c.thumbnail ? (
                    <img src={c.thumbnail} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-deep to-deep-light">
                      <BookOpen className="w-10 h-10 text-paper/30" />
                    </div>
                  )}
                  <div className="absolute top-3 right-3"><StatusBadge status={en.status} /></div>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <span className="font-mono text-[10px] uppercase text-coral">{c.category}</span>
                  <h3 className="font-display text-xl text-ink mt-1">{c.title}</h3>
                  <p className="font-body text-xs text-moss mt-1">
                    Mentor: {c.mentor?.fullName || c.mentor?.username} · Enrolled {new Date(en.createdAt).toLocaleDateString()}
                  </p>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs font-mono mb-1">
                      <span className="text-moss">{doneModules}/{totalModules} modules complete</span>
                      <span className="text-ink font-semibold">{en.progressPct || 0}%</span>
                    </div>
                    <div className="h-2 bg-paper-dim rounded-full overflow-hidden">
                      <div className="h-full bg-coral rounded-full transition-all" style={{ width: `${en.progressPct || 0}%` }} />
                    </div>
                  </div>

                  {en.nextClass && (
                    <p className="mt-3 text-xs font-body text-deep flex items-center gap-1.5 bg-paper rounded-lg px-3 py-2">
                      <Calendar className="w-3.5 h-3.5 text-coral shrink-0" />
                      Next class: {new Date(en.nextClass.scheduledDate).toLocaleDateString()} · {en.nextClass.startTime}
                    </p>
                  )}

                  <Link
                    to={`/learner/enrolled/${c._id}`}
                    className="mt-4 w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-deep hover:bg-deep-light text-paper text-sm font-body font-medium transition-colors"
                  >
                    Continue Learning <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default LearnerEnrolled
