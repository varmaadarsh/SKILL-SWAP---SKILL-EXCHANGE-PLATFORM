import { useEffect, useState } from "react"
import { Users } from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"

const MentorLearners = () => {
  const [learners, setLearners] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get("/enrollments/mentor/learners")
      .then(({ data }) => setLearners(data.learners || []))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">My Learners</h1>
        <p className="font-body text-sm text-moss mt-1">Track course completion, attendance, and latest submission status.</p>
      </div>

      {loading ? (
        <div className="h-56 bg-white border border-paper-dim rounded-2xl animate-pulse" />
      ) : learners.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
          <Users className="w-10 h-10 text-moss/40 mx-auto mb-3" />
          <p className="font-body text-sm text-moss">No enrolled learners yet. Accept a booking request to get started.</p>
        </div>
      ) : (
        <div className="bg-white border border-paper-dim rounded-2xl overflow-x-auto">
          <table className="w-full text-left font-body text-sm">
            <thead>
              <tr className="border-b border-paper-dim bg-paper/50 font-mono text-[11px] uppercase text-moss">
                <th className="px-5 py-3">Learner</th>
                <th className="px-5 py-3">Course</th>
                <th className="px-5 py-3">Model</th>
                <th className="px-5 py-3">Progress</th>
                <th className="px-5 py-3">Attendance</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-paper-dim">
              {learners.map((en) => (
                <tr key={en._id} className="hover:bg-paper/30">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-deep text-paper text-xs flex items-center justify-center font-semibold">
                        {(en.learner?.fullName || en.learner?.username || "?")[0].toUpperCase()}
                      </div>
                      <span className="font-medium text-ink">{en.learner?.fullName || en.learner?.username}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-ink">{en.course?.title}</td>
                  <td className="px-5 py-3.5 text-xs text-moss">
                    {en.learningModel === "mutual" ? `Mutual (${en.offeredSkill})` : "One-Way"}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-2 bg-paper-dim rounded-full overflow-hidden">
                        <div className="h-full bg-coral rounded-full" style={{ width: `${en.progressPct || 0}%` }} />
                      </div>
                      <span>{en.progressPct || 0}%</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-moss">
                    {en.attendancePct !== null ? `${en.attendancePct}%` : "—"}
                  </td>
                  <td className="px-5 py-3.5"><StatusBadge status={en.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default MentorLearners
