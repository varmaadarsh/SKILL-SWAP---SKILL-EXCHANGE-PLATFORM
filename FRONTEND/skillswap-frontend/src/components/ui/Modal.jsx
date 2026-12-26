import { useEffect } from "react"
import { X } from "lucide-react"

export const Modal = ({ open, onClose, title, subtitle, size = "md", children }) => {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === "Escape") onClose?.() }
    window.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
    }
  }, [open, onClose])

  if (!open) return null

  const sizeMap = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-[2px]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.() }}
      role="dialog"
      aria-modal="true"
    >
      <div className={`w-full ${sizeMap[size] || sizeMap.md} bg-white border border-paper-dim rounded-3xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-scale-in`}>
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-paper-dim shrink-0">
          <div>
            {title && <h2 className="font-display text-xl text-ink">{title}</h2>}
            {subtitle && <p className="font-body text-xs text-moss mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-moss hover:text-ink hover:bg-paper transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  )
}

export const Drawer = ({ open, onClose, title, subtitle, children }) => {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === "Escape") onClose?.() }
    window.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/40 backdrop-blur-[2px]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.() }}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col overflow-hidden border-l border-paper-dim">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-paper-dim shrink-0">
          <div>
            {title && <h2 className="font-display text-xl text-ink">{title}</h2>}
            {subtitle && <p className="font-body text-xs text-moss mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-1.5 rounded-lg text-moss hover:text-ink hover:bg-paper transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  )
}

export default Modal
