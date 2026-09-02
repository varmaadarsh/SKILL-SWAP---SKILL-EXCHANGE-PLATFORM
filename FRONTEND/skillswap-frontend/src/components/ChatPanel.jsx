import { useState, useEffect, useRef } from "react"
import { Button } from "./FormField.jsx"

const ChatPanel = ({ messages, onSend, currentUserId, readOnly = false }) => {
  const [text, setText] = useState("")
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    onSend(text.trim())
    setText("")
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto space-y-2 mb-3 pr-1" style={{ maxHeight: "360px" }}>
        {messages.length === 0 && (
          <p className="font-body text-xs text-moss/60 italic">No messages yet — say hello.</p>
        )}
        {messages.map((m, i) => {
          const mine = m.senderId === currentUserId || m.senderId?.toString?.() === currentUserId
          return (
            <div key={i} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-xl px-3 py-2 ${
                  mine ? "bg-deep text-paper" : "bg-paper text-ink border border-paper-dim"
                }`}
              >
                {!mine && <p className="font-mono text-[10px] text-moss mb-0.5">{m.senderUsername}</p>}
                <p className="font-body text-sm whitespace-pre-wrap break-words">{m.text}</p>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>
      {!readOnly && (
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a message…"
            className="flex-1 px-3 py-2 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink placeholder:text-moss/50 focus:outline-none focus:ring-2 focus:ring-coral/40 focus:border-coral"
          />
          <Button type="submit" variant="primary" className="w-auto px-4">
            Send
          </Button>
        </form>
      )}
    </div>
  )
}

export default ChatPanel
