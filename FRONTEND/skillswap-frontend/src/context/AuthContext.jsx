import { createContext, useContext, useEffect, useState, useCallback } from "react"
import api from "../api/axios.js"

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem("skillswap_token")
    if (!token) {
      setLoading(false)
      return
    }
    try {
      const { data } = await api.get("/auth/me")
      setUser(data.user)
    } catch {
      localStorage.removeItem("skillswap_token")
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadUser()
  }, [loadUser])

  useEffect(() => {
    const onUnauthorized = () => setUser(null)
    window.addEventListener("skillswap:unauthorized", onUnauthorized)
    return () => window.removeEventListener("skillswap:unauthorized", onUnauthorized)
  }, [])

  // Store token + user after login / signup / google auth / reset password
  const login = (token, userData) => {
    localStorage.setItem("skillswap_token", token)
    setUser(userData)
  }

  const logout = () => {
    localStorage.removeItem("skillswap_token")
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside an AuthProvider")
  return ctx
}
