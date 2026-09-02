import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import api from "../api/axios.js"
import { useAuth } from "../context/AuthContext.jsx"
import AuthLayout from "../components/AuthLayout.jsx"
import FormField, { Button, Divider, Banner } from "../components/FormField.jsx"
import GoogleAuthButton from "../components/GoogleAuthButton.jsx"

const Login = () => {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ identifier: "", password: "" })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [serverMsg, setServerMsg] = useState(null)
  const [unverifiedEmail, setUnverifiedEmail] = useState(null)
  const [resendLoading, setResendLoading] = useState(false)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: null })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setServerMsg(null)
    setUnverifiedEmail(null)

    const errs = {}
    const id = form.identifier?.trim()
    const looksLikeEmail = /^\S+@\S+\.\S+$/.test(id)
    if (!id || (!looksLikeEmail && id.length < 3)) errs.identifier = "Enter your username or email"
    if (!form.password) errs.password = "Password is required"
    setErrors(errs)
    if (Object.keys(errs).length) return

    setLoading(true)
    try {
      const { data } = await api.post("/auth/login", { identifier: form.identifier, password: form.password })
      login(data.token, data.user)
      navigate("/dashboard")
    } catch (err) {
      const resData = err.response?.data
      if (resData?.code === "EMAIL_NOT_VERIFIED") {
        setUnverifiedEmail(resData.email)
        setServerMsg({ type: "error", text: "Please validate your email before logging in." })
      } else {
        setServerMsg({ type: "error", text: resData?.message || "Login failed. Please try again." })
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
    <AuthLayout eyebrow="Welcome back" title="Log in" subtitle="Pick up where you left off.">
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
            label="Username or email"
            id="identifier"
            type="text"
            placeholder="username or you@example.com"
            value={form.identifier}
            onChange={handleChange}
            error={errors.identifier}
            autoComplete="username"
          />
        <FormField
          label="Password"
          id="password"
          type="password"
          placeholder="Your password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          autoComplete="current-password"
        />
        <div className="flex justify-end -mt-3 mb-5">
          <Link to="/forgot-password" className="font-body text-sm text-coral hover:text-coral-dim">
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
          Sign up
        </Link>
      </p>
    </AuthLayout>
  )
}

export default Login
