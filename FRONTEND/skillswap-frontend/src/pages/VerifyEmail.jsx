import { useEffect, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import api from "../api/axios.js"
import AuthLayout from "../components/AuthLayout.jsx"
import { Banner, Button } from "../components/FormField.jsx"

// This is the page the "Validate Email" link in the user's inbox opens:
// /verify-email/:token. It calls the backend once, then sends them back to
// the signup page (with the email in the URL) to finish setting a password.
const VerifyEmail = () => {
  const { token } = useParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState("verifying") // verifying | success | error
  const [message, setMessage] = useState("")
  const calledRef = useRef(false)

  useEffect(() => {
    if (calledRef.current) return
    calledRef.current = true

    const verify = async () => {
      try {
        const { data } = await api.get(`/auth/verify-email/${token}`)
        setStatus("success")
        setMessage(data.message)
        setTimeout(() => {
          navigate(
            `/signup?verified=1&email=${encodeURIComponent(data.email)}&token=${encodeURIComponent(data.completionToken || "")}`
          )
        }, 1500)
      } catch (err) {
        setStatus("error")
        setMessage(err.response?.data?.message || "Verification link is invalid or has expired.")
      }
    }
    verify()
  }, [token, navigate])

  return (
    <AuthLayout eyebrow="Email verification" title="Verifying your email">
      {status === "verifying" && <p className="font-body text-moss">One moment…</p>}
      {status === "success" && (
        <>
          <Banner type="success">{message}</Banner>
          <p className="font-body text-sm text-moss">Redirecting you to finish signing up…</p>
        </>
      )}
      {status === "error" && (
        <>
          <Banner type="error">{message}</Banner>
          <Button onClick={() => navigate("/signup")}>Back to Signup</Button>
        </>
      )}
    </AuthLayout>
  )
}

export default VerifyEmail
