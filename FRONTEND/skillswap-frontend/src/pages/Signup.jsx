import { useEffect, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { BookOpen, GraduationCap, Eye, EyeOff, ArrowLeft, Check } from "lucide-react"
import api from "../api/axios.js"
import { useAuth } from "../context/AuthContext.jsx"
import { getRoleHome } from "../utils/roleHome.js"
import AuthLayout from "../components/AuthLayout.jsx"
import FormField, { Button, Divider, Banner } from "../components/FormField.jsx"
import GoogleAuthButton from "../components/GoogleAuthButton.jsx"

const getPasswordStrength = (pw) => {
  if (!pw) return { score: 0, label: "", color: "bg-paper-dim" }
  let score = 0
  if (pw.length >= 8) score += 1
  if (pw.length >= 12) score += 1
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1
  if (/\d/.test(pw)) score += 1
  if (/[^A-Za-z0-9]/.test(pw)) score += 1
  if (score <= 2) return { score, label: "Weak", color: "bg-red-500" }
  if (score <= 3) return { score, label: "Fair", color: "bg-amber-500" }
  return { score, label: "Strong", color: "bg-emerald-500" }
}

const Signup = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { login } = useAuth()

  const initialRole = searchParams.get("role")
  const [selectedRole, setSelectedRole] = useState(
    initialRole === "mentor" || initialRole === "learner" ? initialRole : null
  )
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    acceptedTerms: false,
  })
  const [completionToken, setCompletionToken] = useState("")
  const [errors, setErrors] = useState({})
  const [isVerified, setIsVerified] = useState(false)
  const [verificationSent, setVerificationSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [serverMsg, setServerMsg] = useState(null)
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    const verified = searchParams.get("verified")
    const email = searchParams.get("email")
    const token = searchParams.get("token")
    if (verified === "1" && email) {
      setForm((f) => ({ ...f, email }))
      setCompletionToken(token || "")
      if (token) {
        setIsVerified(true)
        setSelectedRole((r) => r || "learner")
        setServerMsg({
          type: "success",
          text: "Email verified! Create your password below to finish setting up your account.",
        })
      } else {
        setIsVerified(false)
        setServerMsg({
          type: "error",
          text: "Verification token missing or expired. Please verify your email again.",
        })
      }
    }
  }, [searchParams])

  const handleChange = (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [e.target.name]: value }))
    setErrors((er) => ({ ...er, [e.target.name]: null }))
  }

  const validateStep1 = () => {
    const errs = {}
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      errs.fullName = "Enter your full name"
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      errs.email = "Enter a valid email address"
    }
    if (!form.acceptedTerms) {
      errs.acceptedTerms = "Please accept the Terms and Conditions"
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleValidateEmail = async (e) => {
    if (e?.preventDefault) e.preventDefault()
    if (!validateStep1()) return
    setLoading(true)
    setServerMsg(null)
    try {
      const { data } = await api.post("/auth/send-verification", {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        role: selectedRole || "learner",
        acceptedTerms: form.acceptedTerms,
      })
      setVerificationSent(true)
      setServerMsg({ type: "success", text: data.message })
    } catch (err) {
      setServerMsg({ type: "error", text: err.response?.data?.message || "Something went wrong. Please try again." })
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setLoading(true)
    setServerMsg(null)
    try {
      const { data } = await api.post("/auth/resend-verification", { email: form.email.trim() })
      setServerMsg({ type: "success", text: data.message })
    } catch (err) {
      setServerMsg({ type: "error", text: err.response?.data?.message || "Could not resend the email." })
    } finally {
      setLoading(false)
    }
  }

  const handleCompleteSignup = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!isVerified || !completionToken) {
      setServerMsg({ type: "error", text: "Please verify your email before finishing signup." })
      return
    }
    if (!form.password || form.password.length < 8) {
      errs.password = "Password must be at least 8 characters"
    }
    if (form.password !== form.confirmPassword) {
      errs.confirmPassword = "Passwords do not match"
    }
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    setLoading(true)
    setServerMsg(null)
    try {
      const { data } = await api.post("/auth/complete-signup", {
        email: form.email,
        password: form.password,
        completionToken,
      })
      login(data.token, data.user)
      navigate(getRoleHome(data.user.role))
    } catch (err) {
      setServerMsg({ type: "error", text: err.response?.data?.message || "Signup failed. Please try again." })
    } finally {
      setLoading(false)
    }
  }

  const strength = getPasswordStrength(form.password)

  // Step 0: Role Selection Screen
  if (!selectedRole && !isVerified) {
    return (
      <AuthLayout
        eyebrow="Join SkillSwap"
        title="What would you like to do on Skill Swap?"
        subtitle="Choose how you'd like to get started. You can always exchange skills both ways later."
      >
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSelectedRole("learner")}
            className="w-full text-left bg-white border-2 border-paper-dim hover:border-coral rounded-2xl p-5 transition-all group"
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-deep/10 text-deep group-hover:bg-coral/10 group-hover:text-coral flex items-center justify-center shrink-0 transition-colors">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <p className="font-display text-lg text-ink mb-1">Continue as Learner</p>
                <p className="font-body text-sm text-moss mb-3">
                  I want to discover new skills, learn from mentors and improve my knowledge.
                </p>
                <span className="inline-flex items-center font-body text-xs font-semibold text-coral">
                  Continue as Learner →
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedRole("mentor")}
            className="w-full text-left bg-white border-2 border-paper-dim hover:border-coral rounded-2xl p-5 transition-all group"
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-coral/10 text-coral flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <p className="font-display text-lg text-ink mb-1">Continue as Mentor</p>
                <p className="font-body text-sm text-moss mb-3">
                  I want to share my knowledge, teach others and help people learn new skills.
                </p>
                <span className="inline-flex items-center font-body text-xs font-semibold text-coral">
                  Continue as Mentor →
                </span>
              </div>
            </div>
          </button>
        </div>

        <p className="text-center font-body text-sm text-moss mt-8">
          Already have an account?{" "}
          <Link to="/login" className="text-coral font-semibold hover:text-coral-dim">
            Log in
          </Link>
        </p>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      eyebrow={isVerified ? "Almost done" : `Sign up as ${selectedRole}`}
      title={isVerified ? "Set your password" : "Create your account"}
      subtitle="Swap skills with verified mentors — peer learning and mentorship, not a paid marketplace."
    >
      {!isVerified && (
        <button
          type="button"
          onClick={() => { setSelectedRole(null); setVerificationSent(false); setServerMsg(null) }}
          className="inline-flex items-center gap-1.5 text-xs font-body text-moss hover:text-coral mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Change role
        </button>
      )}

      {serverMsg && <Banner type={serverMsg.type}>{serverMsg.text}</Banner>}

      {!isVerified ? (
        <>
          <GoogleAuthButton label={`Continue as ${selectedRole} with Google`} role={selectedRole} />
          <Divider text="or sign up with email" />

          <form onSubmit={handleValidateEmail} noValidate>
            <FormField
              label="Full name"
              id="fullName"
              name="fullName"
              type="text"
              placeholder="e.g. Priya Sharma"
              value={form.fullName}
              onChange={handleChange}
              error={errors.fullName}
              disabled={verificationSent}
              autoComplete="name"
            />
            <FormField
              label="Email address"
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              error={errors.email}
              disabled={verificationSent}
              autoComplete="email"
              rightElement={
                verificationSent ? (
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={loading}
                    className="text-xs font-semibold text-coral hover:text-coral-dim disabled:opacity-50"
                  >
                    {loading ? "…" : "Resend"}
                  </button>
                ) : null
              }
            />

            <label className="flex items-start gap-2.5 mb-5 cursor-pointer select-none">
              <input
                type="checkbox"
                name="acceptedTerms"
                checked={form.acceptedTerms}
                onChange={handleChange}
                disabled={verificationSent}
                className="mt-1 accent-coral"
              />
              <span className="font-body text-xs text-moss">
                I agree to SkillSwap's{" "}
                <Link to="/#footer" className="text-coral hover:underline">Terms and Conditions</Link>{" "}
                and{" "}
                <Link to="/#footer" className="text-coral hover:underline">Privacy Policy</Link>.
              </span>
            </label>
            {errors.acceptedTerms && (
              <p className="text-xs text-red-600 -mt-3 mb-4">{errors.acceptedTerms}</p>
            )}

            {!verificationSent ? (
              <Button type="submit" disabled={loading}>
                {loading ? "Sending verification link…" : "Send Verification Email"}
              </Button>
            ) : (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-xs font-body text-emerald-800 flex items-start gap-2">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Check your inbox and click the verification link to set your password.</span>
              </div>
            )}
          </form>
        </>
      ) : (
        <form onSubmit={handleCompleteSignup} noValidate>
          <FormField label="Email address" id="email" type="email" value={form.email} disabled />
          <div className="mb-4">
            <FormField
              label="Create password"
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="At least 8 characters"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
              autoComplete="new-password"
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="text-moss hover:text-ink p-1"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />
            {form.password && (
              <div className="-mt-3 flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-paper-dim overflow-hidden">
                  <div
                    className={`h-full transition-all ${strength.color}`}
                    style={{ width: `${(strength.score / 5) * 100}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] text-moss w-12 text-right">{strength.label}</span>
              </div>
            )}
          </div>
          <FormField
            label="Confirm password"
            id="confirmPassword"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            placeholder="Re-enter your password"
            value={form.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
            autoComplete="new-password"
          />
          <Button type="submit" disabled={loading}>
            {loading ? "Creating account…" : "Complete Sign Up"}
          </Button>
        </form>
      )}

      <p className="text-center font-body text-sm text-moss mt-8">
        Already have an account?{" "}
        <Link to="/login" className="text-coral font-semibold hover:text-coral-dim">
          Log in
        </Link>
      </p>
    </AuthLayout>
  )
}

export default Signup
