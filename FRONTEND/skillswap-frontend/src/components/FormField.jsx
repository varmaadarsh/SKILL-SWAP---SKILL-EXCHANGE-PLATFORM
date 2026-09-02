const FormField = ({ label, id, error, rightElement = null, ...inputProps }) => (
  <div className="mb-5">
    <label htmlFor={id} className="block font-body text-sm font-medium text-ink mb-1.5">
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        name={id}
        className={`w-full px-4 py-2.5 rounded-lg border bg-white font-body text-ink placeholder:text-moss/50
        focus:outline-none focus:ring-2 focus:ring-coral/40 focus:border-coral transition-colors
        ${error ? "border-coral-dim" : "border-paper-dim"} ${rightElement ? "pr-28" : ""}`}
        {...inputProps}
      />
      {rightElement && <div className="absolute right-2 top-1/2 -translate-y-1/2">{rightElement}</div>}
    </div>
    {error && <p className="text-coral-dim text-sm mt-1.5 font-body">{error}</p>}
  </div>
)

export const Button = ({ children, variant = "primary", className = "", ...props }) => {
  const base =
    "w-full py-2.5 rounded-lg font-body font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
  const variants = {
    primary: "bg-coral text-white hover:bg-coral-dim",
    dark: "bg-deep text-paper hover:bg-deep-light",
    outline: "border border-paper-dim text-ink hover:bg-paper-dim",
  }
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  )
}

export const Divider = ({ text }) => (
  <div className="flex items-center gap-3 my-6">
    <div className="h-px bg-paper-dim flex-1" />
    <span className="font-mono text-xs text-moss uppercase tracking-wide">{text}</span>
    <div className="h-px bg-paper-dim flex-1" />
  </div>
)

export const Banner = ({ type = "info", children }) => {
  const styles = {
    info: "bg-deep/5 border-deep/20 text-deep",
    success: "bg-emerald-50 border-emerald-200 text-emerald-800",
    error: "bg-coral/10 border-coral/30 text-coral-dim",
  }
  return (
    <div className={`border rounded-lg px-4 py-3 text-sm font-body mb-5 ${styles[type]}`}>
      {children}
    </div>
  )
}

export default FormField
