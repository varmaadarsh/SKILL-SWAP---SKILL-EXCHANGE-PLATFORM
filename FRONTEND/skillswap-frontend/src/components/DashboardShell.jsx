import Navbar from "./Navbar.jsx"

// Wraps any logged-in page with the shared Navbar + consistent page padding.
// Usage: <DashboardShell><YourPageContent /></DashboardShell>
const DashboardShell = ({ children }) => {
  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="max-w-5xl mx-auto px-6 py-10">{children}</main>
    </div>
  )
}

export default DashboardShell
