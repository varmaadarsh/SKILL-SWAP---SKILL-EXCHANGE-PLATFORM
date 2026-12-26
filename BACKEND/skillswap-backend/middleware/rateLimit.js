// Lightweight in-memory fixed-window rate limiter (zero extra dependencies).
// For multi-instance deployments, swap the backing store for Redis.
export function createRateLimiter({ windowMs = 60_000, max = 30, message = "Too many requests. Please try again later." } = {}) {
  const hits = new Map()

  const timer = setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key)
    }
  }, Math.max(windowMs, 60_000))
  if (typeof timer.unref === "function") timer.unref()

  return (req, res, next) => {
    const key = req.user?._id?.toString() || req.ip || req.socket?.remoteAddress || "unknown"
    const now = Date.now()
    let entry = hits.get(key)
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs }
      hits.set(key, entry)
    }
    entry.count += 1
    if (entry.count > max) {
      res.setHeader("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)))
      return res.status(429).json({ success: false, message })
    }
    next()
  }
}
