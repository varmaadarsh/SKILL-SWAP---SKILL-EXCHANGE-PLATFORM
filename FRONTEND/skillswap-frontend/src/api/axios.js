import axios from "axios"

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
})

// Attach the JWT (if we have one) to every outgoing request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("skillswap_token")
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Clear token and notify AuthContext on 401 Unauthorized responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("skillswap_token")
      window.dispatchEvent(new Event("skillswap:unauthorized"))
    }
    return Promise.reject(error)
  }
)

// Uploaded practice-proof files come back from the backend as relative paths
// (e.g. "/uploads/practice/xyz.webm"), same idea as socket.js stripping "/api"
// to get the plain server origin for static file URLs.
export const getServerOrigin = () => {
  const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000/api"
  return apiBase.replace(/\/api\/?$/, "")
}

export default api
