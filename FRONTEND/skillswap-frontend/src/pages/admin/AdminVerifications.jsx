import { useEffect, useState } from "react"
import { ShieldCheck, AlertTriangle, ExternalLink, Check, X, MessageSquareWarning } from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"
import Modal from "../../components/ui/Modal.jsx"
import { useToast } from "../../components/ui/ToastProvider.jsx"

const TABS = ["pending", "needs_info", "approved", "rejected"]

const AdminVerifications = () => {
  const toast = useToast()
  const [tab, setTab] = useState("pending")
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [decision, setDecision] = useState("approve")
  const [approvedLevel, setApprovedLevel] = useState("intermediate")
  const [comment, setComment] = useState("")
  const [saving, setSaving] = useState(false)

  const load = () => {
    setLoading(true)
    api.get(`/admin/verifications?state=${tab}`)
      .then(({ data }) => setRequests(data.requests || []))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  const openDetail = (req) => {
    setSelected(req)
    setApprovedLevel(req.level || "intermediate")
    setDecision("approve")
    setComment("")
  }

  const handleDecide = async (e) => {
    e.preventDefault()
    if (!selected) return
    setSaving(true)
    try {
      await api.post(`/admin/verifications/${selected._id}/decide`, {
        decision,
        approvedLevel,
        comment,
      })
      toast.success(`Verification marked "${decision}"`)
      setSelected(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not record decision")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">Mentor Skill Verification Queue</h1>
        <p className="font-body text-sm text-moss mt-1">
          Inspect certificates, AI notes (advisory only), assessment scores, and teaching demo videos before approving.
        </p>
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
            {t.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-24 bg-white border border-paper-dim rounded-2xl animate-pulse" />)}</div>
      ) : requests.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
          <ShieldCheck className="w-10 h-10 text-moss/40 mx-auto mb-3" />
          <p className="font-body text-sm text-moss">No {tab.replace(/_/g, " ")} verification requests.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <div key={r._id} className="bg-white border border-paper-dim rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-lg text-ink">{r.title}</h3>
                  <StatusBadge status={r.approvalState || r.verificationStatus} />
                  {r.aiAnalysis?.status && <StatusBadge status={r.aiAnalysis.status} label={`AI: ${r.aiAnalysis.status.replace(/_/g, " ")}`} />}
                </div>
                <p className="font-body text-xs text-moss">
                  Mentor: <strong className="text-ink">{r.user?.fullName || r.user?.username}</strong> ({r.user?.email}) · Level: {r.level}
                </p>
                <p className="font-mono text-[11px] text-deep">
                  Score: {r.codeTest?.lastScore ?? "—"}% · Cert: {r.certificate?.url ? "Yes" : "No"} · Demo: {r.demoVideo?.url ? "Yes" : "No"}
                </p>
              </div>
              <button onClick={() => openDetail(r)} className="px-4 py-2 rounded-xl bg-coral text-white text-xs font-semibold hover:bg-coral-dim shrink-0">
                Inspect Evidence
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Review: ${selected?.title}`} subtitle={`Mentor: ${selected?.user?.fullName || selected?.user?.username}`} size="xl">
        {selected && (
          <div className="space-y-5">
            {/* Certificate + AI Analysis */}
            <div className="p-4 rounded-xl bg-paper/60 border border-paper-dim space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base text-ink">1. Certificate &amp; AI Analysis</h3>
                {(selected.certificate?.url || selected.proof?.url) && (
                  <a href={selected.certificate?.url || selected.proof?.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-coral hover:underline">
                    Open Certificate <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
              {selected.aiAnalysis?.status ? (
                <div className="space-y-1.5 text-xs font-body">
                  <StatusBadge status={selected.aiAnalysis.status} />
                  <p>Name: <strong>{selected.aiAnalysis.holderName || selected.aiAnalysis.extractedName || "—"}</strong> · Issuer: <strong>{selected.aiAnalysis.issuingOrganization || selected.aiAnalysis.extractedIssuer || "—"}</strong> · Skill: <strong>{selected.aiAnalysis.relevantSkill || selected.aiAnalysis.extractedSkill || "—"}</strong></p>
                  {(selected.aiAnalysis.summary || selected.aiAnalysis.notes) && <p className="text-ink">{selected.aiAnalysis.summary || selected.aiAnalysis.notes}</p>}
                  <p className="flex items-start gap-1.5 text-amber-800 text-[11px] bg-amber-50 p-2 rounded-lg">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    {selected.aiAnalysis.disclaimer || "AI analysis is advisory only; human review is final."}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-moss">No AI analysis recorded.</p>
              )}
            </div>

            {/* Assessment Score */}
            <div className="p-4 rounded-xl bg-paper/60 border border-paper-dim">
              <h3 className="font-display text-base text-ink">2. Skill Assessment</h3>
              <p className="font-mono text-sm text-deep mt-1">
                Latest Score: <strong>{selected.codeTest?.lastScore ?? "Not taken"}%</strong> ({selected.codeTest?.attempts?.length || 0} attempt(s))
              </p>
            </div>

            {/* Teaching Demo Video */}
            <div className="p-4 rounded-xl bg-paper/60 border border-paper-dim space-y-2">
              <h3 className="font-display text-base text-ink">3. Teaching Demonstration Video</h3>
              {selected.demoVideo?.url ? (
                <video src={selected.demoVideo.url} controls className="w-full max-w-xl rounded-xl border border-paper-dim bg-black" />
              ) : (
                <p className="text-xs text-moss">No demo video uploaded.</p>
              )}
            </div>

            {/* Review History */}
            {selected.adminReviews?.length > 0 && (
              <div className="p-4 rounded-xl border border-paper-dim space-y-2">
                <h3 className="font-display text-base text-ink">Previous Reviews</h3>
                {selected.adminReviews.map((rev, i) => (
                  <div key={i} className="text-xs font-body bg-paper/40 p-2.5 rounded-lg">
                    <strong className="capitalize">{rev.decision}</strong> by {rev.reviewer?.fullName || rev.reviewer?.username || "Admin"} ({new Date(rev.reviewedAt).toLocaleString()})
                    {rev.comment && <p className="text-moss mt-0.5">{rev.comment}</p>}
                  </div>
                ))}
              </div>
            )}

            {/* Decision Form */}
            <form onSubmit={handleDecide} className="pt-4 border-t border-paper-dim space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <button type="button" onClick={() => setDecision("approve")} className={`py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 border ${decision === "approve" ? "bg-emerald-600 text-white border-emerald-600" : "bg-white border-paper-dim"}`}>
                  <Check className="w-4 h-4" /> Approve
                </button>
                <button type="button" onClick={() => setDecision("needs_info")} className={`py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 border ${decision === "needs_info" ? "bg-amber-500 text-white border-amber-500" : "bg-white border-paper-dim"}`}>
                  <MessageSquareWarning className="w-4 h-4" /> Request Info
                </button>
                <button type="button" onClick={() => setDecision("reject")} className={`py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 border ${decision === "reject" ? "bg-red-600 text-white border-red-600" : "bg-white border-paper-dim"}`}>
                  <X className="w-4 h-4" /> Reject
                </button>
              </div>
              {decision === "approve" && (
                <select value={approvedLevel} onChange={(e) => setApprovedLevel(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm">
                  <option value="beginner">Approve as Beginner</option>
                  <option value="intermediate">Approve as Intermediate</option>
                  <option value="advanced">Approve as Advanced</option>
                </select>
              )}
              <textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Internal review comment (shared with mentor)…" className="w-full px-3.5 py-2.5 rounded-xl border border-paper-dim bg-paper/50 text-sm" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSelected(null)} className="px-4 py-2 rounded-xl border border-paper-dim text-sm">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-deep text-paper text-sm font-semibold disabled:opacity-60">
                  {saving ? "Saving…" : "Record Decision"}
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default AdminVerifications
