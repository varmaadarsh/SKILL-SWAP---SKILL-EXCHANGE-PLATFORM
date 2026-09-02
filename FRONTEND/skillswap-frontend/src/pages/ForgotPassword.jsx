import { useState } from "react"
import { Link } from "react-router-dom"
import api from "../api/axios.js"
import AuthLayout from "../components/AuthLayout.jsx"
import FormField, { Button, Banner } from "../components/FormField.jsx"

const ForgotPassword = () => {
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [serverMsg, setServerMsg] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter a valid email address")
      return
    }
    setError("")
    setLoading(true)
    try {
      const { data } = await api.post("/auth/forgot-password", { email })
      setSent(true)
      setServerMsg({ type: "success", text: data.message })
    } catch (err) {
      setServerMsg({ type: "error", text: err.response?.data?.message || "Something went wrong." })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="Reset password"
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a reset link."
    >
      {serverMsg && <Banner type={serverMsg.type}>{serverMsg.text}</Banner>}

      {!sent && (
        <form onSubmit={handleSubmit} noValidate>
          <FormField
            label="Email address"
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error}
            autoComplete="email"
          />
          <Button type="submit" disabled={loading}>
            {loading ? "Sending…" : "Send Reset Link"}
          </Button>
        </form>
      )}

      <p className="text-center font-body text-sm text-moss mt-8">
        Remembered it?{" "}
        <Link to="/login" className="text-coral font-semibold hover:text-coral-dim">
          Back to login
        </Link>
      </p>
    </AuthLayout>
  )
}

export default ForgotPassword
