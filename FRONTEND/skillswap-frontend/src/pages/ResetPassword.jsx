import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import api from "../api/axios.js"
import { useAuth } from "../context/AuthContext.jsx"
import AuthLayout from "../components/AuthLayout.jsx"
import FormField, { Button, Banner } from "../components/FormField.jsx"

const ResetPassword = () => {
  const { token } = useParams()
  const navigate = useNavigate()
  const { login } = useAuth()

  const [form, setForm] = useState({ password: "", confirmPassword: "" })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [serverMsg, setServerMsg] = useState(null)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: null })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.password || form.password.length < 8) errs.password = "Password must be at least 8 characters"
    if (form.password !== form.confirmPassword) errs.confirmPassword = "Passwords don't match"
    setErrors(errs)
    if (Object.keys(errs).length) return

    setLoading(true)
    setServerMsg(null)
    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, { password: form.password })
      login(data.token, data.user)
      setServerMsg({ type: "success", text: "Password reset! Taking you to your dashboard…" })
      setTimeout(() => navigate("/dashboard"), 1200)
    } catch (err) {
      setServerMsg({ type: "error", text: err.response?.data?.message || "That reset link is invalid or expired." })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout eyebrow="Reset password" title="Choose a new password">
      {serverMsg && <Banner type={serverMsg.type}>{serverMsg.text}</Banner>}

      <form onSubmit={handleSubmit} noValidate>
        <FormField
          label="New password"
          id="password"
          type="password"
          placeholder="At least 8 characters"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          autoComplete="new-password"
        />
        <FormField
          label="Confirm new password"
          id="confirmPassword"
          type="password"
          placeholder="Re-enter your password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          autoComplete="new-password"
        />
        <Button type="submit" disabled={loading}>
          {loading ? "Resetting…" : "Reset Password"}
        </Button>
      </form>
    </AuthLayout>
  )
}

export default ResetPassword
