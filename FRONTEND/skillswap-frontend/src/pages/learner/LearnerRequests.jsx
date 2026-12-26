import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { ArrowLeftRight, UserCheck, XCircle, ExternalLink } from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx"
import { useToast } from "../../components/ui/ToastProvider.jsx"

const TABS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "accepted", label: "Accepted" },
  { id: "declined", label: "Rejected" },
  { id: "cancelled", label: "Cancelled" },
]

const LearnerRequests = () => {
  const toast = useToast()
  const [tab, setTab] = useState("all")
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling, setCancelling] = useState(false)

  const load = async (status = tab) => {
    setLoading(true)
    try {
      const { data } = await api.get(`/enrollments/requests/learner?status=${status}`)
      setRequests(data.requests || [])
    } catch {
      toast.error("Could not load requests")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(tab)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  const handleCancel = async () => {
    if (!cancelTarget) return
    setCancelling(true)
    try {
      await api.put(`/enrollments/requests/${cancelTarget._id}/cancel`)
      toast.success("Booking request cancelled")
      setCancelTarget(null)
      load(tab)
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not cancel request")
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">My Course Requests</h1>
        <p className="font-body text-sm text-moss mt-1">
          Enrollment happens once your mentor accepts your booking request.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl font-body text-sm font-medium transition-colors ${
              tab === t.id
                ? "bg-deep text-paper"
                : "bg-white border border-paper-dim text-moss hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-24 bg-white border border-paper-dim rounded-2xl animate-pulse" />)}
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
          <p className="font-display text-lg text-ink mb-2">No requests here</p>
          <p className="font-body text-sm text-moss mb-4">Explore published courses and send a mentorship or skill-exchange request.</p>
          <Link to="/learner/courses" className="inline-flex px-4 py-2 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim">
            Explore Courses
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <div key={r._id} className="bg-white border border-paper-dim rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/learner/courses/${r.course?._id}`} className="font-display text-lg text-ink hover:text-coral transition-colors">
                    {r.course?.title || "Course"}
                  </Link>
                  <StatusBadge status={r.status} />
                </div>
                <p className="font-body text-xs text-moss flex flex-wrap items-center gap-3">
                  <span>Mentor: <strong className="text-ink">{r.mentor?.fullName || r.mentor?.username}</strong></span>
                  <span className="inline-flex items-center gap-1">
                    {r.learningModel === "mutual" ? <ArrowLeftRight className="w-3.5 h-3.5 text-coral" /> : <UserCheck className="w-3.5 h-3.5 text-deep" />}
                    {r.learningModel === "mutual" ? `Mutual Exchange (offering: ${r.offeredSkill})` : "One-Way Mentorship"}
                  </span>
                  <span className="font-mono text-[11px]">{new Date(r.createdAt).toLocaleDateString()}</span>
                </p>
                {r.mentorResponse && (
                  <p className="font-body text-xs text-ink bg-paper rounded-lg px-3 py-1.5 border border-paper-dim mt-2">
                    Mentor note: &ldquo;{r.mentorResponse}&rdquo;
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {r.status === "accepted" && r.course?._id && (
                  <Link
                    to={`/learner/enrolled/${r.course._id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-deep text-paper text-xs font-semibold hover:bg-deep-light"
                  >
                    Open Course <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                )}
                {r.status === "pending" && (
                  <button
                    onClick={() => setCancelTarget(r)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Cancel
                  </button>
                )}
                <Link
                  to={`/learner/courses/${r.course?._id}`}
                  className="px-3.5 py-2 rounded-xl border border-paper-dim text-ink text-xs font-medium hover:bg-paper"
                >
                  View Course
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel booking request?"
        message={`Cancel your pending request for "${cancelTarget?.course?.title}"?`}
        confirmLabel="Cancel Request"
        danger
        loading={cancelling}
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  )
}

export default LearnerRequests
