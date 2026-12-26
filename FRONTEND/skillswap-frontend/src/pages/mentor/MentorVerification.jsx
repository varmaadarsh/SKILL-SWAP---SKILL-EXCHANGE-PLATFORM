import { useEffect, useState } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import Editor from "@monaco-editor/react"
import {
  FileCheck2, Code2, Video, Send, ShieldCheck, Upload, AlertTriangle,
  CheckCircle2, ArrowRight, Play, Clock,
} from "lucide-react"
import api from "../../api/axios.js"
import StatusBadge from "../../components/ui/StatusBadge.jsx"
import VerifiedBadge from "../../components/ui/VerifiedBadge.jsx"
import { useToast } from "../../components/ui/ToastProvider.jsx"

const STEPS = [
  { id: 1, label: "Certificate & AI Scan", icon: FileCheck2 },
  { id: 2, label: "Skill Assessment", icon: Code2 },
  { id: 3, label: "Teaching Demo", icon: Video },
  { id: 4, label: "Submit for Review", icon: Send },
]

const LANG_LABELS = {
  c: "C (GCC)",
  cpp: "C++ (G++)",
  java: "Java (OpenJDK)",
  python: "Python 3",
  javascript: "JavaScript (Node.js)",
}

const MentorVerification = () => {
  const { skillId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()

  const [skills, setSkills] = useState([])
  const [skill, setSkill] = useState(null)
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(true)

  const [uploadingCert, setUploadingCert] = useState(false)

  // Step 2: LeetCode-style assessment
  const [assessmentData, setAssessmentData] = useState(null)
  const [mcqAnswers, setMcqAnswers] = useState({})
  const [codeLang, setCodeLang] = useState("javascript")
  const [codeByLang, setCodeByLang] = useState({})
  const [customInput, setCustomInput] = useState("")
  const [runningSample, setRunningSample] = useState(false)
  const [sampleOutcome, setSampleOutcome] = useState(null)
  const [submittingTest, setSubmittingTest] = useState(false)
  const [testOutcome, setTestOutcome] = useState(null)

  const [uploadingVideo, setUploadingVideo] = useState(false)
  const [demoPublic, setDemoPublic] = useState(false)
  const [submittingReview, setSubmittingReview] = useState(false)

  const loadSkills = async () => {
    setLoading(true)
    try {
      const { data } = await api.get("/skills/mine?type=teach")
      const list = data.skills || []
      setSkills(list)
      const picked = skillId ? list.find((s) => s._id === skillId) : list[0]
      if (picked) {
        setSkill(picked)
        setDemoPublic(Boolean(picked.demoVideo?.isPublic))
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSkills()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skillId])

  useEffect(() => {
    if (!skill?._id || step !== 2) return
    api.get(`/skills/${skill._id}/skill-assessment`)
      .then(({ data }) => {
        setAssessmentData(data)
        const coding = data.assessment?.coding
        if (coding) {
          const langs = coding.languages || ["javascript", "python"]
          const firstLang = langs[0]
          setCodeLang(firstLang)
          setCodeByLang(coding.starterCodes || { [firstLang]: coding.starterCode || "" })
        }
      })
      .catch(() => {})
  }, [skill?._id, step])

  const currentCode = codeByLang[codeLang] ?? assessmentData?.assessment?.coding?.starterCodes?.[codeLang] ?? ""
  const setCurrentCode = (val) => setCodeByLang((prev) => ({ ...prev, [codeLang]: val }))

  const handleCertUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !skill) return
    setUploadingCert(true)
    try {
      const fd = new FormData()
      fd.append("file", file)
      const { data } = await api.post(`/skills/${skill._id}/certificate`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      setSkill(data.skill)
      toast.success("Certificate uploaded & scanned. Review the AI notes below.")
    } catch (err) {
      toast.error(err.response?.data?.message || "Certificate upload failed")
    } finally {
      setUploadingCert(false)
    }
  }

  const handleRunSamples = async () => {
    if (!skill) return
    setRunningSample(true)
    setSampleOutcome(null)
    try {
      const { data } = await api.post(`/skills/${skill._id}/skill-assessment/run`, {
        code: currentCode,
        language: codeLang,
        customInput: customInput.trim() ? customInput : undefined,
      })
      setSampleOutcome(data)
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not run sample tests")
    } finally {
      setRunningSample(false)
    }
  }

  const handleAssessmentSubmit = async () => {
    if (!skill) return
    setSubmittingTest(true)
    try {
      const { data } = await api.post(`/skills/${skill._id}/skill-assessment/submit`, {
        mcqAnswers,
        code: currentCode,
        language: codeLang,
      })
      setTestOutcome(data)
      toast.success(`Assessment scored: ${data.score}%`)
      loadSkills()
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not submit assessment")
    } finally {
      setSubmittingTest(false)
    }
  }

  const handleVideoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !skill) return
    setUploadingVideo(true)
    try {
      const fd = new FormData()
      fd.append("file", file)
      fd.append("isPublic", String(demoPublic))
      const { data } = await api.post(`/skills/${skill._id}/demo-video`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      setSkill((prev) => ({ ...prev, demoVideo: data.demoVideo }))
      toast.success("Teaching demonstration video uploaded!")
    } catch (err) {
      toast.error(err.response?.data?.message || "Video upload failed")
    } finally {
      setUploadingVideo(false)
    }
  }

  const handleToggleDemoVisibility = async (val) => {
    setDemoPublic(val)
    if (!skill?.demoVideo?.url) return
    try {
      await api.patch(`/skills/${skill._id}/demo-video/visibility`, { isPublic: val })
      toast.success(val ? "Demo video set to public" : "Demo video visible to reviewers only")
    } catch {
      toast.error("Could not update visibility")
    }
  }

  const handleSubmitForReview = async () => {
    if (!skill) return
    setSubmittingReview(true)
    try {
      const { data } = await api.post(`/skills/${skill._id}/submit-for-review`)
      toast.success(data.message || "Submitted for review!")
      setSkill((prev) => ({ ...prev, approvalState: "pending", verificationStatus: "pending", verificationSubmittedAt: new Date().toISOString() }))
      loadSkills()
    } catch (err) {
      toast.error(err.response?.data?.message || "Please complete all required steps first")
    } finally {
      setSubmittingReview(false)
    }
  }

  if (loading) return <div className="h-64 bg-white border border-paper-dim rounded-2xl animate-pulse" />

  if (skills.length === 0) {
    return (
      <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center space-y-4">
        <ShieldCheck className="w-12 h-12 text-moss/40 mx-auto" />
        <h1 className="font-display text-2xl text-ink">Start Mentor Skill Verification</h1>
        <p className="font-body text-sm text-moss max-w-md mx-auto">
          Add a skill you want to teach first. You&apos;ll verify each skill individually with a certificate, LeetCode-style assessment, and teaching demo video.
        </p>
        <Link to="/mentor/skills" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-coral text-white text-sm font-semibold">
          Go to My Skills &amp; Add One <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    )
  }

  const hasCert = Boolean(skill?.certificate?.url || skill?.proof?.url)
  const hasScore = skill?.codeTest?.lastScore !== null && skill?.codeTest?.lastScore !== undefined
  const hasDemo = Boolean(skill?.demoVideo?.url)
  const ai = skill?.aiAnalysis || {}
  const isSubmittedPending = skill?.approvalState === "pending"
  const isApproved = skill?.approvalState === "approved" || skill?.verificationStatus === "verified"

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Link to="/mentor/skills" className="font-body text-xs text-moss hover:text-coral">← Back to My Skills</Link>
          <h1 className="font-display text-2xl sm:text-3xl text-ink mt-1">Skill Verification</h1>
          <p className="font-body text-sm text-moss mt-1">
            Approval of one skill never auto-approves others. Human admin review is final.
          </p>
        </div>
        <select
          value={skill?._id || ""}
          onChange={(e) => navigate(`/mentor/verification/${e.target.value}`)}
          className="px-4 py-2.5 rounded-xl bg-white border border-paper-dim font-body text-sm text-ink"
        >
          {skills.map((s) => (
            <option key={s._id} value={s._id}>
              {s.title} ({s.approvalState === "pending" ? "Submitted for Review" : s.approvalState || s.verificationStatus || "draft"})
            </option>
          ))}
        </select>
      </div>

      {/* Single clear Submitted for Review / Approved status (replaces the 3 checklist items) */}
      {isSubmittedPending ? (
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-8 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
            <Clock className="w-7 h-7" />
          </div>
          <h2 className="font-display text-2xl text-amber-950">Submitted for Review</h2>
          <p className="font-body text-sm text-amber-900/80 max-w-md mx-auto">
            Your verification package for <strong>{skill.title}</strong> has been submitted to the admin team.
            You will be notified once a reviewer approves it or requests updates.
          </p>
          {skill.verificationSubmittedAt && (
            <p className="font-mono text-xs text-amber-700">
              Submitted on {new Date(skill.verificationSubmittedAt).toLocaleString()}
            </p>
          )}
          <div className="pt-2">
            <Link to="/mentor/skills" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-deep text-paper text-sm font-semibold">
              Back to My Skills
            </Link>
          </div>
        </div>
      ) : isApproved ? (
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-8 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div className="flex items-center justify-center gap-2">
            <h2 className="font-display text-2xl text-emerald-950">{skill.title}</h2>
            <VerifiedBadge label="Approved" />
          </div>
          <p className="font-body text-sm text-emerald-900/80 max-w-md mx-auto">
            This skill is verified and approved ({skill.verifiedLevel || skill.level}). You can now create and publish courses for it.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link to={`/mentor/courses/new?skillId=${skill._id}`} className="px-5 py-2.5 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim">
              Create Course for {skill.title}
            </Link>
            <Link to="/mentor/skills" className="px-5 py-2.5 rounded-xl border border-emerald-300 text-emerald-900 text-sm font-medium">
              My Skills
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Stepper */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {STEPS.map((st) => {
              const Icon = st.icon
              const done = (st.id === 1 && hasCert) || (st.id === 2 && hasScore) || (st.id === 3 && hasDemo)
              const active = step === st.id
              return (
                <button
                  key={st.id}
                  onClick={() => setStep(st.id)}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                    active
                      ? "bg-deep text-paper border-deep"
                      : done
                      ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                      : "bg-white border-paper-dim text-ink hover:border-coral/40"
                  }`}
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${active ? "bg-coral text-white" : done ? "bg-emerald-600 text-white" : "bg-paper text-moss"}`}>
                    {done && !active ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-4.5 h-4.5" />}
                  </div>
                  <div className="min-w-0">
                    <p className={`font-mono text-[10px] uppercase ${active ? "text-paper/60" : "text-moss"}`}>Step {st.id}</p>
                    <p className="font-body text-xs font-semibold truncate">{st.label}</p>
                  </div>
                </button>
              )
            })}
          </div>

          <div className="bg-white border border-paper-dim rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-paper-dim">
              <div>
                <h2 className="font-display text-xl text-ink">{skill?.title} — {STEPS[step - 1].label}</h2>
                <p className="font-body text-xs text-moss">{skill?.category} · Level: {skill?.level}</p>
              </div>
              <StatusBadge status={skill?.approvalState || skill?.verificationStatus || "draft"} />
            </div>

            {skill?.adminReviews?.length > 0 && skill.approvalState === "needs_info" && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs font-body text-amber-900">
                <strong>Admin requested updates:</strong> {skill.adminReviews[skill.adminReviews.length - 1].comment || "Please update your submission and resubmit."}
              </div>
            )}

            {/* STEP 1 */}
            {step === 1 && (
              <div className="space-y-5">
                <label className="block border-2 border-dashed border-paper-dim hover:border-coral rounded-2xl p-8 text-center cursor-pointer bg-paper/30 transition-colors">
                  <Upload className="w-8 h-8 text-coral mx-auto mb-2" />
                  <p className="font-body text-sm font-medium text-ink">
                    {uploadingCert ? "Uploading & scanning certificate…" : "Upload Certificate (PDF, JPG, PNG, WEBP)"}
                  </p>
                  <p className="font-body text-xs text-moss mt-1">AI extracts holder name, issuer, title, and date to assist human reviewers.</p>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={handleCertUpload} disabled={uploadingCert} className="sr-only" />
                </label>

                {skill?.certificate?.url && (
                  <div className="p-4 rounded-xl bg-paper/60 border border-paper-dim flex items-center justify-between gap-3">
                    <div>
                      <p className="font-body text-sm font-semibold text-ink">{skill.certificate.originalName || "Uploaded Certificate"}</p>
                      <p className="font-mono text-[11px] text-moss">
                        Uploaded {skill.certificate.uploadedAt ? new Date(skill.certificate.uploadedAt).toLocaleString() : ""}
                      </p>
                    </div>
                    <a href={skill.certificate.url} target="_blank" rel="noreferrer" className="px-3.5 py-1.5 rounded-lg bg-deep text-paper text-xs font-semibold">
                      Preview File
                    </a>
                  </div>
                )}

                {ai?.status && ai.status !== "not_run" && (
                  <div className="p-5 rounded-2xl border border-paper-dim bg-white space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-lg text-ink">AI-Assisted Certificate Analysis</h3>
                      <StatusBadge status={ai.status} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-body">
                      <p><span className="text-moss">Holder Name:</span> <strong className="text-ink">{ai.holderName || ai.extractedName || "—"}</strong></p>
                      <p><span className="text-moss">Certificate Title:</span> <strong className="text-ink">{ai.certificateTitle || ai.extractedTitle || "—"}</strong></p>
                      <p><span className="text-moss">Issuer:</span> <strong className="text-ink">{ai.issuingOrganization || ai.extractedIssuer || "—"}</strong></p>
                      <p><span className="text-moss">Detected Skill:</span> <strong className="text-ink">{ai.relevantSkill || ai.extractedSkill || "—"}</strong></p>
                      <p><span className="text-moss">Issue Date:</span> <strong className="text-ink">{ai.issueDate || ai.extractedDate || "—"}</strong></p>
                      <p><span className="text-moss">Expiry:</span> <strong className="text-ink">{ai.expiryDate || ai.extractedExpiry || "None / N/A"}</strong></p>
                    </div>
                    {(ai.summary || ai.notes) && <p className="font-body text-xs text-ink bg-paper rounded-lg p-3">{ai.summary || ai.notes}</p>}
                    {(ai.inconsistencies?.length > 0 || ai.flags?.length > 0) && (
                      <ul className="text-xs font-body text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-1">
                        {(ai.inconsistencies || ai.flags).map((f, i) => <li key={i}>• {f}</li>)}
                      </ul>
                    )}
                    <p className="flex items-start gap-2 text-[11px] font-body text-moss bg-paper/70 rounded-xl p-3">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>{ai.disclaimer || "AI-assisted document analysis is NOT definitive proof of authenticity. Human admin review is required before approval."}</span>
                    </p>
                  </div>
                )}

                <div className="flex justify-end">
                  <button onClick={() => setStep(2)} className="px-5 py-2.5 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim inline-flex items-center gap-1.5">
                    Next: Skill Assessment <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Full LeetCode-Style Assessment */}
            {step === 2 && (
              <div className="space-y-6">
                {assessmentData?.mode === "fallback_coding" ? (
                  <div className="p-6 rounded-2xl bg-paper border border-paper-dim space-y-3">
                    <h3 className="font-display text-lg text-ink">Standard Skill Verification Assessment</h3>
                    <p className="font-body text-sm text-moss">
                      This skill uses our timed coding test or non-technical quiz runner with backend test cases.
                    </p>
                    <Link to={`/skills/${skill._id}/verify`} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-deep text-paper text-sm font-semibold">
                      Launch Assessment <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                ) : assessmentData?.assessment ? (
                  <>
                    {/* MCQs */}
                    <div className="space-y-3">
                      <h3 className="font-display text-lg text-ink">Part 1: Knowledge Check</h3>
                      {(assessmentData.assessment.mcqs || []).map((q, qi) => (
                        <div key={q.id} className="p-4 rounded-xl border border-paper-dim bg-paper/30 space-y-2.5">
                          <p className="font-body text-sm font-semibold text-ink">Q{qi + 1}. {q.question}</p>
                          <div className="space-y-1.5">
                            {(q.options || []).map((opt, oi) => (
                              <label key={oi} className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-sm font-body cursor-pointer ${mcqAnswers[q.id] === oi ? "bg-coral/10 border-coral" : "bg-white border-paper-dim"}`}>
                                <input
                                  type="radio"
                                  name={`mcq-${q.id}`}
                                  checked={mcqAnswers[q.id] === oi}
                                  onChange={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                                />
                                <span>{opt}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* LeetCode Split-Pane Coding Platform */}
                    {assessmentData.assessment.coding && (() => {
                      const cp = assessmentData.assessment.coding
                      return (
                        <div className="space-y-3 pt-4 border-t border-paper-dim">
                          <h3 className="font-display text-lg text-ink">Part 2: Coding Challenge</h3>
                          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                            {/* Left: Problem statement, constraints, examples */}
                            <div className="p-5 rounded-2xl border border-paper-dim bg-paper/40 space-y-4 overflow-y-auto max-h-[540px]">
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="font-display text-xl text-ink">{cp.title}</h4>
                                <StatusBadge status={cp.difficulty === "Easy" ? "approved" : "pending"} label={cp.difficulty} />
                              </div>
                              <p className="font-body text-sm text-ink leading-relaxed">{cp.prompt}</p>
                              {cp.inputFormat && (
                                <div>
                                  <p className="font-mono text-[10px] uppercase text-moss mb-1">Input Format</p>
                                  <p className="font-body text-xs text-ink">{cp.inputFormat}</p>
                                </div>
                              )}
                              {cp.outputFormat && (
                                <div>
                                  <p className="font-mono text-[10px] uppercase text-moss mb-1">Output Format</p>
                                  <p className="font-body text-xs text-ink">{cp.outputFormat}</p>
                                </div>
                              )}
                              {cp.constraints?.length > 0 && (
                                <div>
                                  <p className="font-mono text-[10px] uppercase text-moss mb-1">Constraints</p>
                                  <ul className="list-disc list-inside text-xs font-mono text-deep space-y-0.5">
                                    {cp.constraints.map((c, i) => <li key={i}>{c}</li>)}
                                  </ul>
                                </div>
                              )}
                              {cp.examples?.length > 0 && (
                                <div className="space-y-2.5">
                                  <p className="font-mono text-[10px] uppercase text-moss">Examples</p>
                                  {cp.examples.map((ex, i) => (
                                    <div key={i} className="p-3 rounded-xl bg-white border border-paper-dim font-mono text-xs space-y-1">
                                      <p><span className="text-moss">Input:</span> {ex.input || "(empty)"}</p>
                                      <p><span className="text-moss">Output:</span> {ex.output}</p>
                                      {ex.explanation && <p className="font-body text-moss text-[11px]">{ex.explanation}</p>}
                                    </div>
                                  ))}
                                </div>
                              )}
                              <p className="font-mono text-[11px] text-moss">
                                Backend checks {cp.samples?.length || 0} sample + {cp.hiddenCount || 0} hidden test cases on Submit.
                              </p>
                            </div>

                            {/* Right: Editor + Run + Results */}
                            <div className="flex flex-col gap-3">
                              <div className="flex items-center justify-between gap-2">
                                <select
                                  value={codeLang}
                                  onChange={(e) => setCodeLang(e.target.value)}
                                  className="px-3 py-2 rounded-xl bg-paper border border-paper-dim text-xs font-mono text-ink"
                                >
                                  {(cp.languages || ["javascript", "python", "java", "cpp", "c"]).map((l) => (
                                    <option key={l} value={l}>{LANG_LABELS[l] || l}</option>
                                  ))}
                                </select>
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={handleRunSamples}
                                    disabled={runningSample}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-deep text-paper text-xs font-semibold hover:bg-deep-light disabled:opacity-60"
                                  >
                                    <Play className="w-3.5 h-3.5" /> {runningSample ? "Running…" : "Run"}
                                  </button>
                                </div>
                              </div>
                              <div className="rounded-xl overflow-hidden border border-paper-dim h-72">
                                <Editor
                                  height="100%"
                                  language={codeLang === "c" ? "c" : codeLang}
                                  theme="vs-dark"
                                  value={currentCode}
                                  onChange={(v) => setCurrentCode(v ?? "")}
                                  options={{ minimap: { enabled: false }, fontSize: 13 }}
                                />
                              </div>
                              <div>
                                <label className="block font-mono text-[10px] uppercase text-moss mb-1">Custom Stdin Input (optional)</label>
                                <input
                                  value={customInput}
                                  onChange={(e) => setCustomInput(e.target.value)}
                                  placeholder="Leave empty to run sample test cases, e.g. 2 4 5"
                                  className="w-full px-3 py-2 rounded-xl bg-paper border border-paper-dim text-xs font-mono"
                                />
                              </div>

                              {sampleOutcome && (
                                <div className="p-4 rounded-xl bg-gray-950 text-gray-100 font-mono text-xs space-y-2 max-h-48 overflow-y-auto">
                                  <p className="text-[10px] text-gray-400 uppercase">Engine: {sampleOutcome.engine}</p>
                                  {sampleOutcome.fatalError ? (
                                    <pre className="text-red-400 whitespace-pre-wrap">{sampleOutcome.fatalError}</pre>
                                  ) : (sampleOutcome.results || []).map((r) => (
                                    <div key={r.index} className="p-2.5 rounded-lg bg-white/5 space-y-0.5">
                                      <p className={r.passed === false ? "text-red-400 font-semibold" : "text-emerald-400 font-semibold"}>
                                        {sampleOutcome.isCustom ? "Custom Run" : `Sample #${r.index}`}: {r.verdict}
                                      </p>
                                      <p className="text-gray-300">Input: {r.input || "(empty)"}</p>
                                      {r.expectedOutput !== null && <p className="text-gray-300">Expected: {r.expectedOutput}</p>}
                                      <p className="text-gray-100">Actual: {r.actualOutput || "(empty)"}</p>
                                      {r.error && <p className="text-amber-400">Error: {r.error}</p>}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })()}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <button
                        onClick={handleAssessmentSubmit}
                        disabled={submittingTest}
                        className="px-6 py-2.5 rounded-xl bg-deep text-paper text-sm font-semibold hover:bg-deep-light disabled:opacity-60"
                      >
                        {submittingTest ? "Grading All Test Cases…" : "Submit Assessment"}
                      </button>
                      <button onClick={() => setStep(3)} className="px-5 py-2.5 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim inline-flex items-center gap-1.5">
                        Next: Teaching Demo <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>

                    {testOutcome && (
                      <div className={`p-4 rounded-xl border text-sm font-body space-y-1.5 ${testOutcome.passed ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-amber-50 border-amber-200 text-amber-900"}`}>
                        <p>
                          <strong>Score: {testOutcome.score}%</strong> ({testOutcome.mcqCorrect}/{testOutcome.mcqTotal} MCQs
                          {testOutcome.codingResult ? ` · Coding ${testOutcome.codingResult.passedCount}/${testOutcome.codingResult.totalCount} total tests — ${testOutcome.codingResult.samplePassed}/${testOutcome.codingResult.sampleTotal} sample, ${testOutcome.codingResult.hiddenPassed}/${testOutcome.codingResult.hiddenTotal} hidden` : ""})
                        </p>
                        <p className="text-xs">{testOutcome.message}</p>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="font-body text-sm text-moss">Loading skill assessment…</p>
                )}
                {hasScore && (
                  <p className="font-mono text-xs text-deep">Latest recorded score: <strong>{skill.codeTest.lastScore}%</strong></p>
                )}
              </div>
            )}

            {/* STEP 3 */}
            {step === 3 && (
              <div className="space-y-5">
                <p className="font-body text-sm text-moss">
                  Upload a short demonstration video explaining a core concept in <strong>{skill?.title}</strong>. Reviewers assess explanation clarity, subject depth, and teaching style.
                </p>
                <label className="block border-2 border-dashed border-paper-dim hover:border-coral rounded-2xl p-8 text-center cursor-pointer bg-paper/30 transition-colors">
                  <Video className="w-8 h-8 text-coral mx-auto mb-2" />
                  <p className="font-body text-sm font-medium text-ink">
                    {uploadingVideo ? "Uploading video…" : hasDemo ? "Replace teaching demo video" : "Upload teaching demo video (MP4, WebM, MOV)"}
                  </p>
                  <input type="file" accept="video/*" onChange={handleVideoUpload} disabled={uploadingVideo} className="sr-only" />
                </label>

                {skill?.demoVideo?.url && (
                  <div className="space-y-3">
                    <video src={skill.demoVideo.url} controls className="w-full max-w-2xl rounded-2xl border border-paper-dim bg-black" />
                    <label className="flex items-center gap-2.5 text-sm font-body text-ink cursor-pointer">
                      <input type="checkbox" checked={demoPublic} onChange={(e) => handleToggleDemoVisibility(e.target.checked)} />
                      <span>Allow learners to view this teaching demo publicly on my courses (otherwise reviewers only)</span>
                    </label>
                  </div>
                )}

                <div className="flex justify-end">
                  <button onClick={() => setStep(4)} className="px-5 py-2.5 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim inline-flex items-center gap-1.5">
                    Next: Submit for Review <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4 */}
            {step === 4 && (
              <div className="space-y-5">
                <div className="space-y-2.5">
                  {[
                    { ok: hasCert, label: "Certificate or proof document uploaded" },
                    { ok: hasScore, label: `Skill assessment completed${hasScore ? ` (${skill.codeTest.lastScore}%)` : ""}` },
                    { ok: hasDemo, label: "Teaching demonstration video uploaded" },
                  ].map((item, i) => (
                    <div key={i} className={`flex items-center gap-3 p-3.5 rounded-xl border text-sm font-body ${item.ok ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-amber-50 border-amber-200 text-amber-900"}`}>
                      <CheckCircle2 className={`w-5 h-5 shrink-0 ${item.ok ? "text-emerald-600" : "text-amber-500"}`} />
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleSubmitForReview}
                  disabled={!hasCert || !hasScore || !hasDemo || submittingReview}
                  className="px-6 py-3 rounded-xl bg-coral hover:bg-coral-dim text-white font-body text-sm font-semibold disabled:opacity-50"
                >
                  {submittingReview ? "Submitting…" : "Submit Skill for Admin Verification"}
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default MentorVerification
