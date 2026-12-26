import { useEffect, useState, useRef, useCallback } from "react"
import { Send, Paperclip, Search, MessageSquare, FileText, Plus } from "lucide-react"
import { io } from "socket.io-client"
import api, { getServerOrigin } from "../../api/axios.js"
import { useAuth } from "../../context/AuthContext.jsx"
import { useToast } from "../ui/ToastProvider.jsx"

const ChatPage = () => {
  const { user } = useAuth()
  const toast = useToast()
  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState("")
  const [files, setFiles] = useState([])
  const [sending, setSending] = useState(false)
  const [search, setSearch] = useState("")
  const [showNew, setShowNew] = useState(false)
  const [userResults, setUserResults] = useState([])
  const [userQuery, setUserQuery] = useState("")
  const endRef = useRef(null)
  const fileRef = useRef(null)

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await api.get("/chat/conversations")
      setConversations(data.conversations || [])
    } catch {
      // silent
    }
  }, [])

  const loadMessages = useCallback(async (convId) => {
    if (!convId) return
    try {
      const { data } = await api.get(`/chat/conversations/${convId}/messages`)
      setMessages(data.messages || [])
      setConversations((prev) =>
        prev.map((c) => (c._id === convId ? { ...c, unreadCount: 0 } : c))
      )
    } catch {
      toast.error("Could not load messages")
    }
  }, [toast])

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  useEffect(() => {
    if (activeId) loadMessages(activeId)
  }, [activeId, loadMessages])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Real-time Socket.IO listener for incoming chat messages
  useEffect(() => {
    const token = localStorage.getItem("skillswap_token")
    if (!token) return
    const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000/api"
    const socket = io(apiBase.replace(/\/api\/?$/, ""), {
      auth: { token },
      transports: ["websocket", "polling"],
    })

    socket.on("chat:message", ({ conversationId, message }) => {
      if (String(conversationId) === String(activeId)) {
        setMessages((prev) => (prev.some((m) => m._id === message._id) ? prev : [...prev, message]))
      }
      loadConversations()
    })

    return () => {
      socket.disconnect()
    }
  }, [activeId, loadConversations])

  const searchPeople = async (q) => {
    setUserQuery(q)
    try {
      const { data } = await api.get("/chat/users", { params: { q } })
      setUserResults(data.users || [])
    } catch {
      setUserResults([])
    }
  }

  const startConversation = async (recipientId) => {
    try {
      const { data } = await api.post("/chat/conversations", { recipientId })
      setShowNew(false)
      await loadConversations()
      setActiveId(data.conversation._id)
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not start conversation")
    }
  }

  const handleSend = async (e) => {
    e.preventDefault()
    if (!activeId || (!text.trim() && files.length === 0)) return
    setSending(true)
    try {
      const formData = new FormData()
      formData.append("text", text.trim())
      files.forEach((f) => formData.append("files", f))
      const { data } = await api.post(`/chat/conversations/${activeId}/messages`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      setMessages((prev) => [...prev, data.message])
      setText("")
      setFiles([])
      loadConversations()
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not send message")
    } finally {
      setSending(false)
    }
  }

  const getOther = (conv) =>
    (conv?.participants || []).find((p) => (p._id || p.id) !== user?.id) || conv?.participants?.[0]

  const filtered = conversations.filter((c) => {
    const other = getOther(c)
    const name = (other?.fullName || other?.username || "").toLowerCase()
    return !search.trim() || name.includes(search.toLowerCase())
  })

  const activeConv = conversations.find((c) => c._id === activeId)
  const activeOther = activeConv ? getOther(activeConv) : null

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-ink">Messages</h1>
          <p className="font-body text-sm text-moss">Real-time 1:1 chat with mentors and learners.</p>
        </div>
        <button
          type="button"
          onClick={() => { setShowNew((s) => !s); if (!showNew) searchPeople("") }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-deep text-paper text-sm font-semibold hover:bg-deep-light"
        >
          <Plus className="w-4 h-4" /> New Chat
        </button>
      </div>

      {showNew && (
        <div className="bg-white border border-paper-dim rounded-2xl p-4">
          <input
            value={userQuery}
            onChange={(e) => searchPeople(e.target.value)}
            placeholder="Search people by name or username…"
            className="w-full px-4 py-2 rounded-xl border border-paper-dim text-sm mb-3 focus:outline-none focus:border-coral"
          />
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
            {userResults.map((u) => (
              <button
                key={u._id}
                type="button"
                onClick={() => startConversation(u._id)}
                className="flex items-center gap-2.5 p-2.5 rounded-xl border border-paper-dim hover:border-coral hover:bg-coral/5 text-left"
              >
                <div className="w-8 h-8 rounded-full bg-deep text-paper flex items-center justify-center text-xs font-semibold shrink-0">
                  {(u.fullName || u.username || "?")[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-body text-sm font-medium text-ink truncate">{u.fullName || u.username}</p>
                  <p className="font-mono text-[10px] uppercase text-moss">{u.role}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border border-paper-dim rounded-2xl overflow-hidden grid md:grid-cols-3 min-h-[540px]">
        {/* Conversation list */}
        <div className="border-r border-paper-dim flex flex-col">
          <div className="p-3 border-b border-paper-dim">
            <div className="relative">
              <Search className="w-4 h-4 text-moss/60 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations…"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-paper text-sm focus:outline-none"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-paper-dim/60">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-moss">
                <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm font-body">No conversations yet</p>
              </div>
            ) : (
              filtered.map((conv) => {
                const other = getOther(conv)
                const active = conv._id === activeId
                return (
                  <button
                    key={conv._id}
                    type="button"
                    onClick={() => setActiveId(conv._id)}
                    className={`w-full text-left p-3.5 flex items-center gap-3 hover:bg-paper transition-colors ${
                      active ? "bg-coral/5 border-l-2 border-coral" : ""
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-deep text-paper flex items-center justify-center font-semibold text-sm shrink-0">
                      {(other?.fullName || other?.username || "?")[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-body text-sm font-semibold text-ink truncate">
                          {other?.fullName || other?.username}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-coral text-white font-mono text-[10px] font-bold">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="font-body text-xs text-moss truncate">
                        {conv.lastMessageText || "Start chatting…"}
                      </p>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Message Thread */}
        <div className="md:col-span-2 flex flex-col">
          {!activeId ? (
            <div className="flex-1 flex flex-col items-center justify-center text-moss p-8">
              <MessageSquare className="w-10 h-10 opacity-30 mb-3" />
              <p className="font-body text-sm">Select a conversation or start a new chat.</p>
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-paper-dim flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-deep text-paper flex items-center justify-center text-sm font-semibold">
                  {(activeOther?.fullName || activeOther?.username || "?")[0].toUpperCase()}
                </div>
                <div>
                  <p className="font-body text-sm font-semibold text-ink">{activeOther?.fullName || activeOther?.username}</p>
                  <p className="font-mono text-[10px] uppercase text-moss">{activeOther?.role || "member"}</p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-paper/30 max-h-[380px]">
                {messages.map((m) => {
                  const mine = (m.sender?._id || m.sender) === user?.id
                  return (
                    <div key={m._id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm font-body ${
                          mine ? "bg-deep text-paper rounded-br-sm" : "bg-white border border-paper-dim text-ink rounded-bl-sm"
                        }`}
                      >
                        {m.text && <p className="whitespace-pre-wrap">{m.text}</p>}
                        {m.attachments?.length > 0 && (
                          <div className="mt-2 space-y-1.5">
                            {m.attachments.map((att, i) => {
                              const href = att.url.startsWith("/uploads") ? getServerOrigin() + att.url : att.url
                              return att.mimeType?.startsWith("image/") ? (
                                <img key={i} src={href} alt={att.originalName} className="max-h-48 rounded-lg" />
                              ) : (
                                <a
                                  key={i}
                                  href={href}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`flex items-center gap-1.5 text-xs underline ${mine ? "text-coral" : "text-deep"}`}
                                >
                                  <FileText className="w-3.5 h-3.5" /> {att.originalName || "Attachment"}
                                </a>
                              )
                            })}
                          </div>
                        )}
                      </div>
                      <span className="font-mono text-[10px] text-moss/70 mt-1 px-1">
                        {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        {mine && m.readBy?.length > 1 ? " · Read" : ""}
                      </span>
                    </div>
                  )
                })}
                <div ref={endRef} />
              </div>

              <form onSubmit={handleSend} className="p-3 border-t border-paper-dim bg-white">
                {files.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {files.map((f, i) => (
                      <span key={i} className="text-[11px] font-mono bg-paper px-2 py-0.5 rounded-full text-deep">
                        {f.name}
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => setFiles(Array.from(e.target.files || []))}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="p-2.5 rounded-xl border border-paper-dim text-moss hover:text-coral hover:border-coral"
                    aria-label="Attach files"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>
                  <input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Type a message…"
                    className="flex-1 px-4 py-2.5 rounded-xl border border-paper-dim bg-paper/40 text-sm focus:outline-none focus:border-coral"
                  />
                  <button
                    type="submit"
                    disabled={sending || (!text.trim() && files.length === 0)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" /> Send
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default ChatPage
