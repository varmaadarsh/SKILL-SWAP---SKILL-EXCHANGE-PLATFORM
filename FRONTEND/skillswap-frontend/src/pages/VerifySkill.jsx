import { useState, useEffect, useRef, useCallback } from "react"
import { useParams, Link } from "react-router-dom"
import DashboardShell from "../components/DashboardShell.jsx"
import CodeEditor from "../components/CodeEditor.jsx"
import { Button, Banner } from "../components/FormField.jsx"
import api from "../api/axios.js"

const statusLabel = {
  unverified: "Not verified yet",
  pending: "Under review",
  verified: "Verified",
  rejected: "Not verified",
}

const levelLabel = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" }

const formatDuration = (ms) => {
  if (ms <= 0) return "0s"
  const totalSeconds = Math.ceil(ms / 1000)
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}

// ---------------------------------------------------------------------------
const VerifySkill = () => {
  const { id } = useParams()
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const loadMeta = useCallback(() => {
    setLoading(true)
    setError("")
    api
      .get(`/skills/${id}/verification-meta`)
      .then(({ data }) => setMeta(data))
      .catch((err) => setError(err.response?.data?.message || "Could not load this skill"))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    loadMeta()
  }, [loadMeta])

  if (loading && !meta) {
    return (
      <DashboardShell>
        <p className="font-body text-moss">Loading…</p>
      </DashboardShell>
    )
  }

  if (error) {
    return (
      <DashboardShell>
        <Banner type="error">{error}</Banner>
        <Link to="/teach" className="font-body text-sm text-coral hover:underline">
          ← Back to Mentor Hub
        </Link>
      </DashboardShell>
    )
  }

  return (
    <DashboardShell>
      <Link to="/teach" className="font-body text-sm text-moss hover:text-coral transition-colors mb-6 inline-block">
        ← Back to Mentor Hub
      </Link>

      <h1 className="font-display text-3xl text-ink mb-1">Get Verified — {meta.skill.title}</h1>
      <p className="font-body text-moss mb-8">
        Verified skills get a badge that helps learners trust you're the real deal.
      </p>

      {!meta.skill.skillType ? (
        <SkillTypeChooser skillId={id} onChosen={loadMeta} />
      ) : meta.skill.skillType === "technical" ? (
        <TechnicalFlow skillId={id} meta={meta} onUpdated={loadMeta} />
      ) : (
        <NonTechnicalFlow skillId={id} meta={meta} onUpdated={loadMeta} />
      )}
    </DashboardShell>
  )
}

// ---------------------------------------------------------------------------
// Step 1 — choose Technical vs Non-Technical
// ---------------------------------------------------------------------------
const SkillTypeChooser = ({ skillId, onChosen }) => {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  const choose = async (skillType) => {
    setSubmitting(true)
    setError("")
    try {
      await api.patch(`/skills/${skillId}/skill-type`, { skillType })
      onChosen()
    } catch (err) {
      setError(err.response?.data?.message || "Could not save your choice")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <p className="font-body text-sm text-moss mb-6">
        First, tell us what kind of skill this is — it decides how you'll prove you know it.
      </p>
      {error && <Banner type="error">{error}</Banner>}
      <div className="grid sm:grid-cols-2 gap-5">
        <button
          disabled={submitting}
          onClick={() => choose("technical")}
          className="text-left bg-white border-2 border-paper-dim hover:border-coral rounded-2xl p-6 transition-colors disabled:opacity-50"
        >
          <p className="text-2xl mb-2">💻</p>
          <p className="font-display text-lg text-ink mb-1">Technical</p>
          <p className="font-body text-sm text-moss">
            Coding, data analysis, tools like Excel/Figma. You'll take a short, timed, auto-graded coding
            test matched to your claimed level.
          </p>
        </button>
        <button
          disabled={submitting}
          onClick={() => choose("non-technical")}
          className="text-left bg-white border-2 border-paper-dim hover:border-coral rounded-2xl p-6 transition-colors disabled:opacity-50"
        >
          <p className="text-2xl mb-2">🎨</p>
          <p className="font-display text-lg text-ink mb-1">Non-Technical</p>
          <p className="font-body text-sm text-moss">
            Music, language, cooking, fitness, design, public speaking, etc. You'll submit proof-of-work
            and pass a short AI-generated knowledge check.
          </p>
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// TECHNICAL PATH
// ---------------------------------------------------------------------------
const TechnicalFlow = ({ skillId, meta, onUpdated }) => {
  const [testSession, setTestSession] = useState(null) // { problems, timeLimitMinutes } once started
  const [error, setError] = useState("")
  const [starting, setStarting] = useState(false)
  const [cooldownLeft, setCooldownLeft] = useState(meta.cooldownRemainingMs)

  useEffect(() => {
    setCooldownLeft(meta.cooldownRemainingMs)
    if (meta.cooldownRemainingMs <= 0) return
    const t = setInterval(() => setCooldownLeft((v) => Math.max(0, v - 1000)), 1000)
    return () => clearInterval(t)
  }, [meta.cooldownRemainingMs])

  const handleStart = async () => {
    setStarting(true)
    setError("")
    try {
      const { data } = await api.get(`/skills/${skillId}/coding-test`)
      setTestSession(data)
    } catch (err) {
      setError(err.response?.data?.message || "Could not start the test")
    } finally {
      setStarting(false)
    }
  }

  if (testSession) {
    return (
      <CodingTestRunner
        skillId={skillId}
        session={testSession}
        onFinished={() => {
          setTestSession(null)
          onUpdated()
        }}
      />
    )
  }

  const onCooldown = cooldownLeft > 0

  return (
    <div className="max-w-2xl">
      <div className="bg-deep/5 border border-deep/20 rounded-xl px-5 py-4 mb-6">
        <p className="font-body text-sm text-deep">
          Claimed level: <span className="font-semibold">{levelLabel[meta.skill.level]}</span>. Current
          status: <span className="font-semibold">{statusLabel[meta.verificationStatus]}</span>
          {meta.verifiedLevel && ` — verified at ${levelLabel[meta.verifiedLevel]}`}
          {meta.codeTest?.lastScore !== null && meta.codeTest?.lastScore !== undefined && (
            <> (last score: {meta.codeTest.lastScore}%)</>
          )}
        </p>
      </div>

      {error && <Banner type="error">{error}</Banner>}

      {onCooldown ? (
        <Banner type="error">
          You're on a cooldown after your last attempt. You can try again in{" "}
          <span className="font-semibold">{formatDuration(cooldownLeft)}</span>.
        </Banner>
      ) : meta.verificationStatus === "verified" ? (
        <Banner type="success">
          You're verified at {levelLabel[meta.verifiedLevel]}
          {meta.verifiedLevel !== meta.skill.level && ` (you claimed ${levelLabel[meta.skill.level]})`}. You
          can retake the test any time to try again.
        </Banner>
      ) : null}

      <div className="bg-white border border-paper-dim rounded-2xl p-8">
        <p className="font-body font-semibold text-ink mb-2">What to expect</p>
        <ul className="font-body text-sm text-moss space-y-1.5 mb-6 list-disc list-inside">
          <li>A short, auto-graded coding test appropriate to {levelLabel[meta.skill.level]}</li>
          <li>Runs right here in an in-browser code editor, executed in an isolated sandbox</li>
          <li>Timed — the clock starts the moment you click Start</li>
          <li>Score 70%+ verifies you at {levelLabel[meta.skill.level]}; 50-69% verifies you one level lower; below 50% requires a retry after a cooldown</li>
        </ul>
        <Button variant="primary" className="w-auto px-8" disabled={starting || onCooldown} onClick={handleStart}>
          {starting ? "Starting…" : "Start Coding Test"}
        </Button>
      </div>
    </div>
  )
}

// Runs the actual timed test: tabs across problems, Monaco editor, run-sample,
// countdown, and final submit.
const CodingTestRunner = ({ skillId, session, onFinished }) => {
  const { problems, timeLimitMinutes } = session
  const [activeIdx, setActiveIdx] = useState(0)
  const [codeByProblem, setCodeByProblem] = useState(
    Object.fromEntries(problems.map((p) => [p.id, p.starterCode]))
  )
  const [sampleResults, setSampleResults] = useState({}) // problemId -> outcome
  const [running, setRunning] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState(null)
  const [secondsLeft, setSecondsLeft] = useState(timeLimitMinutes * 60)
  const submittingRef = useRef(false)

  const active = problems[activeIdx]

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    setError("")
    try {
      const submissions = problems.map((p) => ({ problemId: p.id, code: codeByProblem[p.id] }))
      const { data } = await api.post(`/skills/${skillId}/coding-test/submit`, { submissions })
      setResult(data)
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit the test")
      submittingRef.current = false
    } finally {
      setSubmitting(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problems, codeByProblem, skillId])

  useEffect(() => {
    if (result) return
    if (secondsLeft <= 0) {
      handleSubmit()
      return
    }
    const t = setInterval(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [secondsLeft, result, handleSubmit])

  const handleRunSample = async () => {
    setRunning(true)
    try {
      const { data } = await api.post(`/skills/${skillId}/coding-test/run-sample`, {
        problemId: active.id,
        code: codeByProblem[active.id],
      })
      setSampleResults((r) => ({ ...r, [active.id]: data }))
    } catch (err) {
      setSampleResults((r) => ({
        ...r,
        [active.id]: { fatalError: err.response?.data?.message || "Could not run your code" },
      }))
    } finally {
      setRunning(false)
    }
  }

  if (result) {
    return (
      <div className="max-w-2xl">
        <Banner type={result.verificationStatus === "verified" ? "success" : "error"}>{result.message}</Banner>
        <div className="bg-white border border-paper-dim rounded-2xl p-8 mb-6">
          <p className="font-display text-4xl text-ink mb-4">{result.score}%</p>
          <div className="space-y-3">
            {result.problemBreakdown.map((p, i) => (
              <div key={p.problemId} className="border border-paper-dim rounded-lg p-4">
                <p className="font-body text-sm font-semibold text-ink mb-1">
                  {problems[i]?.title || p.problemId}: {p.fatalError ? "Error" : `${p.passedCount}/${p.totalCount} test cases passed`}
                </p>
                {p.fatalError && <p className="font-body text-xs text-coral-dim">{p.fatalError}</p>}
                {p.sampleResults?.some((r) => !r.passed) && (
                  <p className="font-body text-xs text-moss mt-1">
                    One or more visible sample cases failed — review your logic against the examples.
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="dark" className="w-auto px-6" onClick={onFinished}>
            Continue
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="flex gap-2 overflow-x-auto">
          {problems.map((p, i) => (
            <button
              key={p.id}
              onClick={() => setActiveIdx(i)}
              className={`font-body text-sm px-4 py-2 rounded-lg border whitespace-nowrap transition-colors ${
                i === activeIdx
                  ? "border-coral bg-coral/5 text-ink"
                  : "border-paper-dim text-moss hover:bg-paper"
              }`}
            >
              {p.title}
            </button>
          ))}
        </div>
        <div
          className={`font-mono text-sm px-3 py-1.5 rounded-full ${
            secondsLeft < 60 ? "bg-coral/10 text-coral-dim" : "bg-deep/5 text-deep"
          }`}
        >
          ⏱ {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:{String(secondsLeft % 60).padStart(2, "0")}
        </div>
      </div>

      {error && <Banner type="error">{error}</Banner>}

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-white border border-paper-dim rounded-2xl p-6">
          <p className="font-display text-lg text-ink mb-2">{active.title}</p>
          <p className="font-body text-sm text-moss mb-4 whitespace-pre-wrap">{active.prompt}</p>
          <p className="font-mono text-xs uppercase text-moss/70 mb-2">Sample cases</p>
          <div className="space-y-1.5">
            {active.samples.map((s, i) => (
              <div key={i} className="font-mono text-xs bg-paper rounded-lg px-3 py-2">
                solve({s.input}) → {s.output}
              </div>
            ))}
          </div>

          {sampleResults[active.id] && (
            <div className="mt-4">
              <p className="font-mono text-xs uppercase text-moss/70 mb-2">Run result</p>
              {sampleResults[active.id].fatalError ? (
                <p className="font-body text-sm text-coral-dim">{sampleResults[active.id].fatalError}</p>
              ) : (
                <div className="space-y-1.5">
                  {sampleResults[active.id].results.map((r, i) => (
                    <div
                      key={i}
                      className={`font-mono text-xs rounded-lg px-3 py-2 ${
                        r.passed ? "bg-emerald-50 text-emerald-700" : "bg-coral/10 text-coral-dim"
                      }`}
                    >
                      {r.passed ? "✓ passed" : `✗ got ${r.actual ?? "error: " + r.error}`}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <CodeEditor
            value={codeByProblem[active.id]}
            onChange={(v) => setCodeByProblem((c) => ({ ...c, [active.id]: v }))}
          />
          <div className="flex gap-3 mt-4">
            <Button variant="outline" className="w-auto px-6" disabled={running} onClick={handleRunSample}>
              {running ? "Running…" : "Run Sample"}
            </Button>
            <Button variant="primary" className="w-auto px-6" disabled={submitting} onClick={handleSubmit}>
              {submitting ? "Submitting…" : "Submit Test"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// NON-TECHNICAL PATH
// ---------------------------------------------------------------------------
const proofTypeOptions = [
  { value: "video", label: "Video", hint: "e.g. YouTube or a shared clip" },
  { value: "audio", label: "Audio", hint: "e.g. a recording link" },
  { value: "image", label: "Image", hint: "e.g. a photo of finished work" },
  { value: "document", label: "Document", hint: "e.g. a portfolio or write-up" },
]

const NonTechnicalFlow = ({ skillId, meta, onUpdated }) => {
  const [cooldownLeft, setCooldownLeft] = useState(meta.cooldownRemainingMs)

  useEffect(() => {
    setCooldownLeft(meta.cooldownRemainingMs)
    if (meta.cooldownRemainingMs <= 0) return
    const t = setInterval(() => setCooldownLeft((v) => Math.max(0, v - 1000)), 1000)
    return () => clearInterval(t)
  }, [meta.cooldownRemainingMs])

  const onCooldown = cooldownLeft > 0
  const hasProof = Boolean(meta.proof?.url)

  return (
    <div className="max-w-2xl space-y-6">
      <div className="bg-deep/5 border border-deep/20 rounded-xl px-5 py-4">
        <p className="font-body text-sm text-deep">
          Claimed level: <span className="font-semibold">{levelLabel[meta.skill.level]}</span>. Current
          status: <span className="font-semibold">{statusLabel[meta.verificationStatus]}</span>
          {meta.verifiedLevel && ` — verified at ${levelLabel[meta.verifiedLevel]}`}
        </p>
      </div>

      {onCooldown && (
        <Banner type="error">
          You're on a cooldown after your last submission was rejected. You can resubmit in{" "}
          <span className="font-semibold">{formatDuration(cooldownLeft)}</span>.
        </Banner>
      )}

      {meta.verificationStatus === "verified" && (
        <Banner type="success">
          You're verified at {levelLabel[meta.verifiedLevel]}! Your profile now shows the verified badge.
        </Banner>
      )}

      {!onCooldown && <ProofSection skillId={skillId} meta={meta} onUpdated={onUpdated} />}

      {hasProof && !onCooldown && meta.verificationStatus !== "rejected" && (
        <QuizSection skillId={skillId} meta={meta} onUpdated={onUpdated} />
      )}

      {/* Peer review disabled as of now - the AI knowledge check above is
          the verification gate. Uncomment to bring peer review back. */}
      {/* {meta.verificationStatus === "pending" && <PeerReviewStatus meta={meta} />} */}
    </div>
  )
}

const ProofSection = ({ skillId, meta, onUpdated }) => {
  const [proofType, setProofType] = useState(meta.proof?.type || "video")
  const [proofUrl, setProofUrl] = useState(meta.proof?.url || "")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [editing, setEditing] = useState(!meta.proof?.url)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!proofUrl.trim()) return
    setSubmitting(true)
    setError("")
    setSuccess("")
    try {
      const { data } = await api.post(`/skills/${skillId}/proof`, { proofType, proofUrl })
      setSuccess(data.message)
      setEditing(false)
      onUpdated()
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit proof")
    } finally {
      setSubmitting(false)
    }
  }

  if (!editing) {
    return (
      <div className="bg-white border border-paper-dim rounded-2xl p-6">
        <div className="flex items-center justify-between mb-2">
          <p className="font-body font-semibold text-ink">1. Proof of work</p>
          {meta.verificationStatus !== "verified" && (
            <button
              onClick={() => setEditing(true)}
              className="font-body text-xs text-coral hover:text-coral-dim"
            >
              Replace
            </button>
          )}
        </div>
        {success && <Banner type="success">{success}</Banner>}
        <p className="font-body text-sm text-moss capitalize">
          {meta.proof.type} —{" "}
          <a href={meta.proof.url} target="_blank" rel="noreferrer" className="text-coral hover:underline">
            view submission
          </a>
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white border border-paper-dim rounded-2xl p-6">
      <p className="font-body font-semibold text-ink mb-1">1. Submit proof of work</p>
      <p className="font-body text-sm text-moss mb-4">
        A short video/audio/image submission demonstrating the skill at your claimed level.
      </p>
      {error && <Banner type="error">{error}</Banner>}
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
          {proofTypeOptions.map((opt) => (
            <label
              key={opt.value}
              className={`text-center px-3 py-2.5 rounded-lg border cursor-pointer font-body text-sm transition-colors ${
                proofType === opt.value ? "border-coral bg-coral/5 text-ink" : "border-paper-dim text-moss hover:bg-paper"
              }`}
              title={opt.hint}
            >
              <input
                type="radio"
                name="proofType"
                value={opt.value}
                checked={proofType === opt.value}
                onChange={(e) => setProofType(e.target.value)}
                className="sr-only"
              />
              {opt.label}
            </label>
          ))}
        </div>
        <input
          type="url"
          value={proofUrl}
          onChange={(e) => setProofUrl(e.target.value)}
          placeholder="Link to your proof (YouTube, Drive, portfolio URL, etc.)"
          required
          className="w-full px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink placeholder:text-moss/50 focus:outline-none focus:ring-2 focus:ring-coral/40 focus:border-coral mb-4"
        />
        <Button type="submit" variant="primary" className="w-auto px-6" disabled={submitting}>
          {submitting ? "Submitting…" : "Submit Proof"}
        </Button>
      </form>
    </div>
  )
}

const QuizSection = ({ skillId, meta, onUpdated }) => {
  const [questions, setQuestions] = useState(null)
  const [answers, setAnswers] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState(null)
  const [open, setOpen] = useState(meta.quiz?.score === null)

  const handleRetake = () => {
    // A retake needs a genuinely fresh set of questions from the server
    // (the previous set's answer key was cleared server-side after
    // grading), so reset everything rather than reopening onto stale state.
    setQuestions(null)
    setAnswers({})
    setResult(null)
    setError("")
    setOpen(true)
  }

  const load = () => {
    setError("")
    api
      .get(`/skills/${skillId}/quiz`)
      .then(({ data }) => setQuestions(data.questions))
      .catch((err) => setError(err.response?.data?.message || "Could not load the knowledge check"))
  }

  useEffect(() => {
    if (open && !questions) load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const allAnswered = questions && questions.every((q) => answers[q.index] !== undefined)

  const handleSubmit = async () => {
    setSubmitting(true)
    setError("")
    try {
      const payload = { answers: Object.entries(answers).map(([index, selected]) => ({ index: Number(index), selected })) }
      const { data } = await api.post(`/skills/${skillId}/quiz`, payload)
      setResult(data)
      onUpdated()
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit the knowledge check")
    } finally {
      setSubmitting(false)
    }
  }

  if (!open) {
    return (
      <div className="bg-white border border-paper-dim rounded-2xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-body font-semibold text-ink">2. Knowledge check</p>
            <p className="font-body text-sm text-moss">
              Score: {meta.quiz.score}% {meta.quiz.passed ? "— verified!" : "— below the 60% bar"}
            </p>
          </div>
          {meta.verificationStatus !== "verified" && (
            <button onClick={handleRetake} className="font-body text-xs text-coral hover:text-coral-dim">
              Retake
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white border border-paper-dim rounded-2xl p-6">
      <p className="font-body font-semibold text-ink mb-1">2. Knowledge check</p>
      <p className="font-body text-sm text-moss mb-4">
        5 AI-generated questions specific to this skill — you need at least 60% to get verified at your
        claimed level. A fresh set of questions is generated each time you open this.
      </p>
      {error && <Banner type="error">{error}</Banner>}

      {result ? (
        <Banner type={result.passed ? "success" : "error"}>{result.message}</Banner>
      ) : !questions ? (
        <p className="font-body text-sm text-moss">Generating your questions…</p>
      ) : (
        <>
          <div className="space-y-4 mb-4">
            {questions.map((q) => (
              <div key={q.index}>
                <p className="font-body text-sm font-medium text-ink mb-2">
                  {q.index + 1}. {q.question}
                </p>
                <div className="space-y-1.5">
                  {q.options.map((opt, oi) => (
                    <label
                      key={oi}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer text-sm font-body transition-colors ${
                        answers[q.index] === oi ? "border-coral bg-coral/5" : "border-paper-dim hover:bg-paper"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${q.index}`}
                        checked={answers[q.index] === oi}
                        onChange={() => setAnswers((a) => ({ ...a, [q.index]: oi }))}
                        className="accent-coral"
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <Button variant="primary" className="w-auto px-6" disabled={!allAnswered || submitting} onClick={handleSubmit}>
            {submitting ? "Submitting…" : "Submit Knowledge Check"}
          </Button>
        </>
      )}
    </div>
  )
}

const PeerReviewStatus = ({ meta }) => (
  <div className="bg-white border border-paper-dim rounded-2xl p-6">
    <p className="font-body font-semibold text-ink mb-1">3. Peer review</p>
    <p className="font-body text-sm text-moss mb-4">
      {meta.peerReviews.length} of {meta.reviewsNeeded} reviews received. Already-verified teachers in your
      category (or an admin, early on) confirm or reject your claimed level.
    </p>
    {meta.peerReviews.length === 0 ? (
      <p className="font-body text-sm text-moss/70 italic">No reviews yet — check back soon.</p>
    ) : (
      <div className="space-y-2">
        {meta.peerReviews.map((r, i) => (
          <div key={i} className="border border-paper-dim rounded-lg px-4 py-3">
            <p className="font-body text-sm">
              <span className="font-semibold">{r.label}:</span>{" "}
              <span className={r.decision === "approve" ? "text-emerald-700" : "text-coral-dim"}>
                {r.decision === "approve" ? `Approved at ${levelLabel[r.level]}` : "Rejected"}
              </span>
            </p>
            {r.comment && <p className="font-body text-xs text-moss mt-1">"{r.comment}"</p>}
          </div>
        ))}
      </div>
    )}
  </div>
)

export default VerifySkill
