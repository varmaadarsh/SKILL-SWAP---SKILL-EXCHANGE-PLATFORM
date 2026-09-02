import { useEffect, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import api from "../api/axios.js"
import { useAuth } from "../context/AuthContext.jsx"
import AuthLayout from "../components/AuthLayout.jsx"
import FormField, { Button, Divider, Banner } from "../components/FormField.jsx"
import GoogleAuthButton from "../components/GoogleAuthButton.jsx"

// Signup is a 3-step flow on one page:
//  1. username + email -> "Validate Email" sends a verification link
//  2. user clicks the link in their inbox (opens /verify-email/:token in a
//     new tab, which redirects back here with ?verified=1&email=...)
//  3. this page detects the verified email and reveals the password field
const Signup = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { login } = useAuth()

  const [form, setForm] = useState({ username: "", email: "", password: "" })
  const [errors, setErrors] = useState({})
  const [isVerified, setIsVerified] = useState(false)
  const [verificationSent, setVerificationSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [serverMsg, setServerMsg] = useState(null) // { type, text }
  const [showPassword, setShowPassword] = useState(false)

  // Landed here from the verification link
  useEffect(() => {
    const verified = searchParams.get("verified")
    const email = searchParams.get("email")
    if (verified === "1" && email) {
      setForm((f) => ({ ...f, email }))
      setIsVerified(true)
      setServerMsg({ type: "success", text: "Email verified! Choose a password to finish creating your account." })
    }
  }, [searchParams])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: null })
  }

  const validateStep1 = () => {
    const errs = {}
    if (!form.username || form.username.trim().length < 3) {
      errs.username = "Username must be at least 3 characters"
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      errs.email = "Enter a valid email address"
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  // Step 1: send the verification email
  const handleValidateEmail = async (e) => {
    if (e?.preventDefault) e.preventDefault()
    if (!validateStep1()) return
    setLoading(true)
    setServerMsg(null)
    try {
      const { data } = await api.post("/auth/send-verification", {
        username: form.username.trim(),
        email: form.email.trim(),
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

  // Step 3: finalize the account with a password
  const handleSignup = async (e) => {
    e.preventDefault()

    if (!isVerified) {
      setServerMsg({ type: "error", text: "Please validate your email before signing up." })
      return
    }
    if (!form.password || form.password.length < 8) {
      setErrors({ ...errors, password: "Password must be at least 8 characters" })
      return
    }

    setLoading(true)
    setServerMsg(null)
    try {
      const { data } = await api.post("/auth/complete-signup", {
        email: form.email,
        password: form.password,
      })
      login(data.token, data.user)
      navigate("/dashboard")
    } catch (err) {
      setServerMsg({ type: "error", text: err.response?.data?.message || "Signup failed. Please try again." })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="Get started"
      title="Create your account"
      subtitle="Swap skills with people nearby — free, and money never enters the picture."
    >
      {serverMsg && <Banner type={serverMsg.type}>{serverMsg.text}</Banner>}

      {!isVerified && (
        <>
          <GoogleAuthButton label="Sign up with Google" />
          <Divider text="or sign up with email" />

          <form onSubmit={handleValidateEmail} noValidate>
            <FormField
              label="Username"
              id="username"
              type="text"
              placeholder="e.g. priya_codes"
              value={form.username}
              onChange={handleChange}
              error={errors.username}
              disabled={verificationSent}
              autoComplete="username"
            />
            <FormField
              label="Email address"
              id="email"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              error={errors.email}
              disabled={verificationSent}
              autoComplete="email"
              rightElement={
                !verificationSent ? (
                  <button
                    type="button"
                    onClick={handleValidateEmail}
                    disabled={loading}
                    className="bg-coral text-white px-3 py-1.5 rounded-md text-sm font-semibold hover:opacity-95 disabled:opacity-50"
                  >
                    {loading ? "…" : "Validate"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={loading}
                    className="text-sm font-semibold text-coral hover:text-coral-dim disabled:opacity-50"
                  >
                    {loading ? "…" : "Resend"}
                  </button>
                )
              }
            />

            {!verificationSent && <p className="text-xs text-moss mb-4">Click the inline "Validate" button to receive a verification link.</p>}
          </form>
        </>
      )}

      {isVerified && (
        <form onSubmit={handleSignup} noValidate>
          <FormField label="Email address" id="email" type="email" value={form.email} disabled />
          <FormField
            label="Create password"
            id="password"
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
                className="text-sm text-moss px-2 py-1 rounded"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            }
          />
          <Button type="submit" disabled={loading}>
            {loading ? "Creating account…" : "Sign Up"}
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
