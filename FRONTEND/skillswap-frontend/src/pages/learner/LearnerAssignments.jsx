import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { ClipboardList, Calendar, ArrowRight } from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"

const FILTERS = [
  { id: "all", label: "All" },
  { id: "not_started", label: "Not Started" },
  { id: "submitted", label: "Submitted" },
  { id: "under_review", label: "Under Review" },
  { id: "approved", label: "Approved" },
  { id: "resubmission_required", label: "Resubmission" },
  { id: "rejected", label: "Rejected" },
  { id: "overdue", label: "Overdue" },
]

const LearnerAssignments = () => {
  const [assignments, setAssignments] = useState([])
  const [filter, setFilter] = useState("all")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get("/assignments/learner")
      .then(({ data }) => setAssignments(data.assignments || []))
      .finally(() => setLoading(false))
  }, [])

  const shown = filter === "all"
    ? assignments
    : assignments.filter((a) => a.derivedStatus === filter)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">Assignments</h1>
        <p className="font-body text-sm text-moss mt-1">
          Submit notes, videos, or multi-language LeetCode-style code assignments with live test cases.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-body font-medium transition-colors ${
              filter === f.id ? "bg-deep text-paper" : "bg-white border border-paper-dim text-moss hover:text-ink"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-24 bg-white border border-paper-dim rounded-2xl animate-pulse" />)}</div>
      ) : shown.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
          <ClipboardList className="w-10 h-10 text-moss/40 mx-auto mb-3" />
          <p className="font-body text-sm text-moss">No assignments matching this filter.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {shown.map((a) => (
            <Link
              key={a._id}
              to={`/learner/assignments/${a._id}`}
              className="block bg-white border border-paper-dim rounded-2xl p-5 hover:border-coral/40 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg text-ink">{a.title}</h3>
                    <StatusBadge status={a.derivedStatus} />
                  </div>
                  <p className="font-body text-xs text-moss">
                    {a.course?.title} · Mentor: {a.mentor?.fullName || a.mentor?.username} · Max {a.maxMarks} marks
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-moss">
                    <span>Formats: {(a.allowedFormats || []).join(", ")}</span>
                    {a.dueDate && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-coral" /> Due {new Date(a.dueDate).toLocaleDateString()}
                      </span>
                    )}
                    {a.latestSubmission?.marksObtained !== null && a.latestSubmission?.marksObtained !== undefined && (
                      <span className="text-emerald-700 font-semibold">
                        Score: {a.latestSubmission.marksObtained}/{a.maxMarks}
                      </span>
                    )}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-body font-semibold text-coral shrink-0">
                  {a.latestSubmission ? "View & History" : "Open Assignment"} <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export default LearnerAssignments
