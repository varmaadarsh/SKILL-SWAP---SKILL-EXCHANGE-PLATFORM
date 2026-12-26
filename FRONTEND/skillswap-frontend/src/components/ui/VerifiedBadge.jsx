import { BadgeCheck } from "lucide-react"

const VerifiedBadge = ({ label = "Verified Mentor", compact = false, className = "" }) => (
  <span
    title={label}
    className={`inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 font-mono text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap ${
      compact ? "px-1.5 py-0.5" : "px-2 py-0.5"
    } ${className}`}
  >
    <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
    {!compact && <span>{label}</span>}
  </span>
)

export default VerifiedBadge
