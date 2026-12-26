import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Eye, EyeOff } from "lucide-react"
import api from "../api/axios.js"
import { useAuth } from "../context/AuthContext.jsx"
import { getRoleHome } from "../utils/roleHome.js"
import AuthLayout from "../components/AuthLayout.jsx"
import FormField, { Button, Divider, Banner } from "../components/FormField.jsx"
import GoogleAuthButton from "../components/GoogleAuthButton.jsx"

const Login = () => {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ identifier: "", password: "", rememberMe: true })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [serverMsg, setServerMsg] = useState(null)
  const [unverifiedEmail, setUnverifiedEmail] = useState(null)
  const [resendLoading, setResendLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [e.target.name]: value }))
    setErrors((er) => ({ ...er, [e.target.name]: null }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setServerMsg(null)
    setUnverifiedEmail(null)

    const errs = {}
    const id = form.identifier?.trim()
    const looksLikeEmail = /^\S+@\S+\.\S+$/.test(id)
    if (!id || (!looksLikeEmail && id.length < 3)) errs.identifier = "Enter your email or username"
    if (!form.password) errs.password = "Password is required"
    setErrors(errs)
    if (Object.keys(errs).length) return

    setLoading(true)
    try {
      const { data } = await api.post("/auth/login", {
        identifier: id,
        password: form.password,
        rememberMe: form.rememberMe,
      })
      login(data.token, data.user)
      navigate(getRoleHome(data.user.role))
    } catch (err) {
      const resData = err.response?.data
      const status = err.response?.status
      if (resData?.code === "EMAIL_NOT_VERIFIED") {
        setUnverifiedEmail(resData.email)
        setServerMsg({ type: "error", text: "Please validate your email before logging in." })
      } else if (resData?.code === "ACCOUNT_SUSPENDED") {
        setServerMsg({ type: "error", text: resData.message || "Your account has been suspended." })
      } else if (resData?.code === "DB_NOT_READY" || status === 503) {
        setServerMsg({ type: "error", text: resData?.message || "Server database is still starting up. Please wait a few seconds and try again." })
      } else if (status === 429) {
        setServerMsg({ type: "error", text: resData?.message || "Too many login attempts. Please wait a few minutes and try again." })
      } else if (status === 401) {
        setServerMsg({ type: "error", text: resData?.message || "Invalid email/username or password." })
      } else if (!err.response) {
        setServerMsg({
          type: "error",
          text: "Cannot reach the Skill Swap backend server. Make sure the backend is running on port 5000 and CORS CLIENT_URL matches this URL.",
        })
      } else {
        setServerMsg({ type: "error", text: resData?.message || `Login failed (HTTP ${status}). Please try again.` })
      }
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setResendLoading(true)
    try {
      const { data } = await api.post("/auth/resend-verification", { email: unverifiedEmail })
      setServerMsg({ type: "success", text: data.message })
    } catch (err) {
      setServerMsg({ type: "error", text: err.response?.data?.message || "Could not resend the email." })
    } finally {
      setResendLoading(false)
    }
  }

  return (
    <AuthLayout eyebrow="Welcome back" title="Log in" subtitle="Pick up right where you left off.">
      {serverMsg && (
        <Banner type={serverMsg.type}>
          {serverMsg.text}
          {unverifiedEmail && (
            <>
              {" "}
              <button
                type="button"
                onClick={handleResend}
                disabled={resendLoading}
                className="underline font-semibold disabled:opacity-50"
              >
                {resendLoading ? "Resending…" : "Resend verification email"}
              </button>
            </>
          )}
        </Banner>
      )}

      <GoogleAuthButton label="Continue with Google" />
      <Divider text="or log in with email" />

      <form onSubmit={handleSubmit} noValidate>
        <FormField
          label="Email or username"
          id="identifier"
          name="identifier"
          type="text"
          placeholder="you@example.com"
          value={form.identifier}
          onChange={handleChange}
          error={errors.identifier}
          autoComplete="username"
        />
        <FormField
          label="Password"
          id="password"
          name="password"
          type={showPassword ? "text" : "password"}
          placeholder="Your password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          autoComplete="current-password"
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

        <div className="flex items-center justify-between -mt-2 mb-5">
          <label className="flex items-center gap-2 font-body text-xs text-moss cursor-pointer select-none">
            <input
              type="checkbox"
              name="rememberMe"
              checked={form.rememberMe}
              onChange={handleChange}
              className="accent-coral"
            />
            Remember me
          </label>
          <Link to="/forgot-password" className="font-body text-xs text-coral font-medium hover:text-coral-dim">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" disabled={loading}>
          {loading ? "Logging in…" : "Log In"}
        </Button>
      </form>

      <p className="text-center font-body text-sm text-moss mt-8">
        Don't have an account?{" "}
        <Link to="/signup" className="text-coral font-semibold hover:text-coral-dim">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}

export default Login
