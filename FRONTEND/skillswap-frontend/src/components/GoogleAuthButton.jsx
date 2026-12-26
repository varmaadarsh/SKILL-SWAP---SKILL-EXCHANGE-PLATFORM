import { useState } from "react"
import api from "../api/axios.js"
import { useAuth } from "../context/AuthContext.jsx"
import { useNavigate } from "react-router-dom"

// NOTE: @react-oauth/google's useGoogleLogin (implicit flow) gives an access
// token, not an ID token. Our backend expects an ID token (credential) so it
// can verify identity without another round trip. GoogleLogin's built-in
// button issues an ID token directly via One Tap / button flow, so we use
// that component's callback here instead of useGoogleLogin.
import { GoogleLogin } from "@react-oauth/google"

import { getRoleHome } from "../utils/roleHome.js"

const GoogleAuthButton = ({ label = "Continue with Google", role }) => {
  const [error, setError] = useState("")
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSuccess = async (credentialResponse) => {
    setError("")
    try {
      const { data } = await api.post("/auth/google", {
        credential: credentialResponse.credential,
        role,
      })
      login(data.token, data.user)
      navigate(getRoleHome(data.user.role))
    } catch (err) {
      const resData = err.response?.data
      if (!err.response) {
        setError("Cannot reach the backend server for Google sign-in. Confirm the backend is running and CORS allows this origin.")
      } else {
        setError(resData?.message || "Google sign-in failed. Please try again.")
      }
    }
  }

  return (
    <div className="w-full">
      <div className="flex justify-center [&>div]:w-full">
        <GoogleLogin
        onSuccess={handleSuccess}
        onError={() => setError("Google sign-in failed. Please try again.")}
        text={label === "Continue with Google" ? "continue_with" : "signup_with"}
        shape="rectangular"
      />
      </div>
      {error && <p className="text-coral-dim text-sm mt-2 font-body">{error}</p>}
    </div>
  )
}

export default GoogleAuthButton
