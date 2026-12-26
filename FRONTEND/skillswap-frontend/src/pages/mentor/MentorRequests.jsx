import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Check, X, ArrowLeftRight, UserCheck, MessageSquare } from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"
import Modal from "../../components/ui/Modal.jsx"
import { useToast } from "../../components/ui/ToastProvider.jsx"

const TABS = ["pending", "accepted", "declined", "all"]

const MentorRequests = () => {
  const toast = useToast()
  const [tab, setTab] = useState("pending")
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [respondTarget, setRespondTarget] = useState(null)
  const [responseNote, setResponseNote] = useState("")
  const [acting, setActing] = useState(false)

  const load = () => {
    setLoading(true)
    api.get(`/enrollments/requests/mentor?status=${tab}`)
      .then(({ data }) => setRequests(data.requests || []))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  const handleRespond = async () => {
    if (!respondTarget) return
    setActing(true)
    try {
      await api.put(`/enrollments/requests/${respondTarget.req._id}/respond`, {
        action: respondTarget.action,
        message: responseNote,
      })
      toast.success(respondTarget.action === "accept" ? "Learner enrolled!" : "Request declined")
      setRespondTarget(null)
      setResponseNote("")
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed")
    } finally {
      setActing(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">Booking Requests</h1>
        <p className="font-body text-sm text-moss mt-1">Review learner requests for One-Way Mentorship and Mutual Skill Exchange.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-xs font-body font-medium capitalize ${
              tab === t ? "bg-deep text-paper" : "bg-white border border-paper-dim text-moss hover:text-ink"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-28 bg-white border border-paper-dim rounded-2xl animate-pulse" />)}</div>
      ) : requests.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center font-body text-sm text-moss">
          No {tab} booking requests.
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <div key={r._id} className="bg-white border border-paper-dim rounded-2xl p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  {r.learner?.avatar ? (
                    <img src={r.learner.avatar} alt="" className="w-11 h-11 rounded-full object-cover" />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-deep text-paper flex items-center justify-center font-semibold">
                      {(r.learner?.fullName || r.learner?.username || "?")[0].toUpperCase()}
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-lg text-ink">{r.learner?.fullName || r.learner?.username}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="font-body text-xs text-moss">Course: <strong className="text-ink">{r.course?.title}</strong> · {new Date(r.createdAt).toLocaleDateString()}</p>
                    <p className="font-body text-xs text-deep flex items-center gap-1.5">
                      {r.learningModel === "mutual" ? <ArrowLeftRight className="w-3.5 h-3.5 text-coral" /> : <UserCheck className="w-3.5 h-3.5" />}
                      {r.learningModel === "mutual" ? `Mutual Skill Exchange — Offering: "${r.offeredSkill}"` : "One-Way Mentorship"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  {r.status === "pending" && (
                    <>
                      <button
                        onClick={() => setRespondTarget({ req: r, action: "accept" })}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        <Check className="w-3.5 h-3.5" /> Accept
                      </button>
                      <button
                        onClick={() => setRespondTarget({ req: r, action: "reject" })}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    </>
                  )}
                  <Link to="/mentor/chat" className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-paper-dim text-xs font-medium text-ink hover:bg-paper">
                    <MessageSquare className="w-3.5 h-3.5" /> Message
                  </Link>
                </div>
              </div>
              {r.learnerNote && (
                <p className="font-body text-xs text-ink bg-paper/70 rounded-xl p-3 border border-paper-dim">
                  Learner note: &ldquo;{r.learnerNote}&rdquo;
                </p>
              )}
              {r.learner?.knownSkills?.length > 0 && (
                <p className="font-mono text-[11px] text-moss">Known skills: {r.learner.knownSkills.join(", ")}</p>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(respondTarget)}
        onClose={() => setRespondTarget(null)}
        title={respondTarget?.action === "accept" ? "Accept & Enroll Learner" : "Decline Request"}
        subtitle={respondTarget?.req?.course?.title}
      >
        <div className="space-y-4">
          <textarea
            rows={3}
            value={responseNote}
            onChange={(e) => setResponseNote(e.target.value)}
            placeholder={respondTarget?.action === "accept" ? "Welcome message or first steps (optional)…" : "Polite reason for declining (optional)…"}
            className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm font-body"
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => setRespondTarget(null)} className="px-4 py-2 rounded-xl border border-paper-dim text-sm">Cancel</button>
            <button
              onClick={handleRespond}
              disabled={acting}
              className={`px-5 py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-60 ${
                respondTarget?.action === "accept" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-600 hover:bg-red-700"
              }`}
            >
              {acting ? "Working…" : respondTarget?.action === "accept" ? "Confirm Accept" : "Confirm Decline"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default MentorRequests
