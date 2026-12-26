import { StrictMode, useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import { GoogleOAuthProvider } from "@react-oauth/google"
import "./index.css"
import App from "./App.jsx"
import { AuthProvider } from "./context/AuthContext.jsx"
import { ToastProvider } from "./components/ui/ToastProvider.jsx"

const envClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim()
const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000/api"

export function RootApp() {
  const [clientId, setClientId] = useState(envClientId)

  // Always sync with the backend's active GOOGLE_CLIENT_ID so local and deployed
  // environments never hit "Wrong recipient, payload audience != requiredAudience".
  useEffect(() => {
    let active = true
    fetch(`${apiBase}/auth/config`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.googleClientId) {
          setClientId(data.googleClientId.trim())
        }
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const inner = (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )

  return (
    <StrictMode>
      {clientId ? (
        <GoogleOAuthProvider key={clientId} clientId={clientId}>
          {inner}
        </GoogleOAuthProvider>
      ) : (
        inner
      )}
    </StrictMode>
  )
}

createRoot(document.getElementById("root")).render(<RootApp />)
