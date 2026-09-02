import { useState, useEffect, useRef } from "react"

// Both participants can type here - it's a single shared blob (last-write-
// wins), synced live via socket "notes-update" events. Debounced so we're not
// emitting on every keystroke.
const NotesPanel = ({ notes, onChange, readOnly = false }) => {
  const [value, setValue] = useState(notes)
  const debounceRef = useRef(null)
  const lastExternalRef = useRef(notes)

  // Apply incoming remote updates without clobbering what the user is mid-typing
  useEffect(() => {
    if (notes !== lastExternalRef.current) {
      lastExternalRef.current = notes
      setValue(notes)
    }
  }, [notes])

  const handleInput = (e) => {
    const v = e.target.value
    setValue(v)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      lastExternalRef.current = v
      onChange(v)
    }, 400)
  }

  return (
    <div>
      <p className="font-body text-xs text-moss mb-2">
        {readOnly ? "Shared notes from this session." : "Shared notes — both of you can edit this, synced live."}
      </p>
      <textarea
        value={value}
        onChange={handleInput}
        readOnly={readOnly}
        placeholder={readOnly ? "No notes were taken during this session." : "Jot down key points, links, homework…"}
        rows={14}
        className={`w-full px-4 py-3 rounded-xl border border-paper-dim font-body text-sm text-ink placeholder:text-moss/50 focus:outline-none focus:ring-2 focus:ring-coral/40 focus:border-coral resize-none ${
          readOnly ? "bg-paper" : "bg-white"
        }`}
      />
    </div>
  )
}

export default NotesPanel
