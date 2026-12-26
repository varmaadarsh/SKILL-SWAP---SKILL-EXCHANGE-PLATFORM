const TONE_MAP = {
  // Green: approved / completed / verified / active success
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  verified: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  published: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  accepted: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  confirmed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  present: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200",

  // Amber: pending / under review / needs info / late
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  under_review: "bg-amber-50 text-amber-700 ring-amber-200",
  needs_info: "bg-amber-50 text-amber-700 ring-amber-200",
  manual_review: "bg-amber-50 text-amber-700 ring-amber-200",
  processing: "bg-amber-50 text-amber-700 ring-amber-200",
  resubmission_required: "bg-amber-50 text-amber-700 ring-amber-200",
  changes_requested: "bg-amber-50 text-amber-700 ring-amber-200",
  late: "bg-amber-50 text-amber-700 ring-amber-200",
  investigating: "bg-amber-50 text-amber-700 ring-amber-200",

  // Red: rejected / failed / overdue / suspended / missed / absent
  rejected: "bg-red-50 text-red-700 ring-red-200",
  failed: "bg-red-50 text-red-700 ring-red-200",
  declined: "bg-red-50 text-red-700 ring-red-200",
  cancelled: "bg-red-50 text-red-700 ring-red-200",
  overdue: "bg-red-50 text-red-700 ring-red-200",
  suspended: "bg-red-50 text-red-700 ring-red-200",
  missed: "bg-red-50 text-red-700 ring-red-200",
  absent: "bg-red-50 text-red-700 ring-red-200",
  dismissed: "bg-red-50 text-red-700 ring-red-200",

  // Blue: active / in progress / ongoing / upcoming / submitted
  ongoing: "bg-sky-50 text-sky-700 ring-sky-200",
  upcoming: "bg-sky-50 text-sky-700 ring-sky-200",
  submitted: "bg-sky-50 text-sky-700 ring-sky-200",
  in_progress: "bg-sky-50 text-sky-700 ring-sky-200",
  open: "bg-sky-50 text-sky-700 ring-sky-200",
  uploaded: "bg-sky-50 text-sky-700 ring-sky-200",
  excused: "bg-sky-50 text-sky-700 ring-sky-200",

  // Grey: inactive / draft / not started / unverified
  draft: "bg-slate-100 text-slate-600 ring-slate-200",
  unpublished: "bg-slate-100 text-slate-600 ring-slate-200",
  unverified: "bg-slate-100 text-slate-600 ring-slate-200",
  not_started: "bg-slate-100 text-slate-600 ring-slate-200",
  assigned: "bg-slate-100 text-slate-600 ring-slate-200",
  inactive: "bg-slate-100 text-slate-600 ring-slate-200",
  archived: "bg-slate-100 text-slate-600 ring-slate-200",
}

const formatLabel = (val) =>
  String(val || "unknown")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())

const StatusBadge = ({ status, label, className = "" }) => {
  const key = String(status || "").toLowerCase()
  const cls = TONE_MAP[key] || "bg-slate-100 text-slate-600 ring-slate-200"
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium ring-1 ring-inset whitespace-nowrap ${cls} ${className}`}
    >
      {label || formatLabel(status)}
    </span>
  )
}

export default StatusBadge
