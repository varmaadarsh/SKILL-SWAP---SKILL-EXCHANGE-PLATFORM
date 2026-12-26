export function isSafeHttpUrl(value, { allowRelativeUploads = false } = {}) {
  if (typeof value !== "string") return false
  const trimmed = value.trim()
  if (!trimmed) return false
  if (allowRelativeUploads && trimmed.startsWith("/uploads/")) {
    return !trimmed.includes("..")
  }
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === "http:" || parsed.protocol === "https:"
  } catch {
    return false
  }
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}
