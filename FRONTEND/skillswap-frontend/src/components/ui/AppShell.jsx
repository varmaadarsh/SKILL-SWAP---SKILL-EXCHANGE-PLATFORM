import { useState, useRef, useEffect } from "react"
import { Link, NavLink, useNavigate } from "react-router-dom"
import { io } from "socket.io-client"
import {
  Menu, X, Search, MessageSquare, LogOut, User as UserIcon,
  ChevronDown, PanelLeftClose, PanelLeftOpen, Shield, ArrowLeftRight,
} from "lucide-react"
import api from "../../api/axios.js"
import { useAuth } from "../../context/AuthContext.jsx"
import NotificationBell from "../NotificationBell.jsx"
import VerifiedBadge from "./VerifiedBadge.jsx"

const AppShell = ({
  navItems = [],
  portalLabel = "Portal",
  searchPlaceholder = "Search…",
  onSearchSubmit,
  chatLink,
  profileLink,
  children,
}) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [unreadChatCount, setUnreadChatCount] = useState(0)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!chatLink) return
    const loadUnread = () => {
      api.get("/chat/conversations")
        .then(({ data }) => setUnreadChatCount(data.totalUnread || 0))
        .catch(() => {})
    }
    loadUnread()
    const token = localStorage.getItem("skillswap_token")
    if (!token) return
    const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000/api"
    const s = io(apiBase.replace(/\/api\/?$/, ""), {
      auth: { token },
      transports: ["websocket", "polling"],
    })
    s.on("chat:unread", loadUnread)
    s.on("chat:message", loadUnread)
    return () => {
      s.removeAllListeners()
      s.disconnect()
    }
  }, [chatLink])

  useEffect(() => {
    const onOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener("mousedown", onOutside)
    return () => document.removeEventListener("mousedown", onOutside)
  }, [])

  const handleLogout = () => {
    logout()
    navigate("/login")
  }

  const handleSearch = (e) => {
    e.preventDefault()
    if (onSearchSubmit) onSearchSubmit(searchQuery)
  }

  const displayName = user?.fullName || user?.username || "User"
  // Active mode label tracks the currently open hub immediately and persists on refresh
  const activeModeLabel =
    portalLabel === "Mentor Hub"
      ? "Mentor"
      : portalLabel === "Admin Console"
      ? "Admin"
      : "Learner"

  const renderLinks = (onNavigate) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon
        const badgeCount = item.label === "Chat" ? unreadChatCount : (item.badge || 0)
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl font-body text-sm transition-all duration-150 ${
                isActive
                  ? "bg-coral text-white font-semibold shadow-sm"
                  : "text-paper/80 hover:bg-white/[0.08] hover:text-white"
              }`
            }
            title={collapsed ? item.label : undefined}
          >
            {Icon && <Icon className="w-4.5 h-4.5 shrink-0" />}
            {!collapsed && <span className="truncate flex-1">{item.label}</span>}
            {!collapsed && badgeCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-full bg-coral text-white">
                {badgeCount > 99 ? "99+" : badgeCount}
              </span>
            )}
          </NavLink>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-screen bg-paper flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col deep-mesh text-paper sticky top-0 h-screen transition-all duration-200 shrink-0 shadow-xl ${
          collapsed ? "w-[74px]" : "w-64"
        }`}
      >
        <div className="flex items-center justify-between h-16 px-4 border-b border-white/10">
          <Link to="/" className="font-display text-xl tracking-tight text-white truncate flex items-center gap-2 font-semibold">
            {collapsed ? (
              <span>S<span className="text-coral">S</span></span>
            ) : (
              <>
                <span className="w-7 h-7 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <ArrowLeftRight className="w-3.5 h-3.5 text-coral" />
                </span>
                <span>Skill<span className="text-coral">Swap</span></span>
              </>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-paper/60 hover:text-white hover:bg-deep-light transition-colors"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {!collapsed && (
          <div className="px-4 pt-3 pb-1">
            <span className="font-mono text-[10px] uppercase tracking-widest text-paper/50">
              {portalLabel}
            </span>
          </div>
        )}

        {renderLinks()}

        {/* Quick cross-portal links for dual-role support */}
        {!collapsed && user?.role !== "admin" && (
          <div className="p-3 border-t border-white/10 space-y-1">
            {portalLabel !== "Learner Hub" && (
              <Link
                to="/learner"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-body text-paper/75 hover:bg-deep-light hover:text-white transition-colors"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" /> Switch to Learner Hub
              </Link>
            )}
            {portalLabel !== "Mentor Hub" && (
              <Link
                to="/mentor"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-body text-paper/75 hover:bg-deep-light hover:text-white transition-colors"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" /> Switch to Mentor Hub
              </Link>
            )}
          </div>
        )}
        {!collapsed && user?.role === "admin" && portalLabel !== "Admin Console" && (
          <div className="p-3 border-t border-white/10">
            <Link
              to="/admin"
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-body text-paper/75 hover:bg-deep-light hover:text-white transition-colors"
            >
              <Shield className="w-3.5 h-3.5" /> Admin Console
            </Link>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-deep text-paper h-full flex flex-col z-10 shadow-2xl">
            <div className="flex items-center justify-between h-16 px-4 border-b border-white/10">
              <span className="font-display text-xl text-white">
                Skill<span className="text-coral">Swap</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-paper/70 hover:text-white"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-4 pt-3 pb-1">
              <span className="font-mono text-[10px] uppercase tracking-widest text-paper/50">
                {portalLabel}
              </span>
            </div>
            {renderLinks(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 glass-bar border-b border-deep/8 px-4 sm:px-6 flex items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-ink hover:bg-paper transition-colors"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            {onSearchSubmit && (
              <form onSubmit={handleSearch} className="relative flex-1 hidden sm:block">
                <Search className="w-4 h-4 text-moss/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-paper border border-transparent focus:border-coral/40 focus:bg-white font-body text-sm text-ink placeholder:text-moss/50 focus:outline-none transition-colors"
                />
              </form>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {chatLink && (
              <Link
                to={chatLink}
                className="relative p-2 rounded-xl text-ink hover:bg-paper hover:text-coral transition-colors"
                aria-label="Messages"
              >
                <MessageSquare className="w-5 h-5" />
                {unreadChatCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 bg-coral text-white text-[10px] font-mono font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">
                    {unreadChatCount > 9 ? "9+" : unreadChatCount}
                  </span>
                )}
              </Link>
            )}

            <div className="p-1.5 rounded-xl hover:bg-paper transition-colors flex items-center">
              <NotificationBell />
            </div>

            <div className="relative pl-2 border-l border-paper-dim" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2.5 py-1 px-1.5 rounded-xl hover:bg-paper transition-colors"
              >
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-paper-dim"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-deep text-paper flex items-center justify-center font-body text-xs font-semibold">
                    {displayName[0]?.toUpperCase() || "?"}
                  </div>
                )}
                <div className="hidden md:block text-left leading-tight">
                  <div className="flex items-center gap-1.5">
                    <p className="font-body text-sm font-medium text-ink max-w-[140px] truncate">{displayName}</p>
                    {activeModeLabel === "Mentor" && user?.isVerified && <VerifiedBadge compact label="Verified Mentor" />}
                  </div>
                  <p className="font-mono text-[10px] uppercase text-coral font-bold tracking-wider">{activeModeLabel}</p>
                </div>
                <ChevronDown className="w-4 h-4 text-moss hidden sm:block" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-paper-dim rounded-2xl shadow-xl py-1.5 z-40 animate-scale-in">
                  <div className="px-4 py-2 border-b border-paper-dim">
                    <p className="font-body text-sm font-semibold text-ink truncate">{displayName}</p>
                    <p className="font-body text-xs text-moss truncate">{user?.email}</p>
                  </div>
                  {profileLink && (
                    <Link
                      to={profileLink}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm font-body text-ink hover:bg-paper"
                    >
                      <UserIcon className="w-4 h-4 text-moss" /> Profile & Settings
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-sm font-body text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="w-4 h-4" /> Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}

export default AppShell
