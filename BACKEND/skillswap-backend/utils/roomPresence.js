// ---------------------------------------------------------------------------
// Room presence tracking (horizontal-scaling readiness for Live Session Core)
// ---------------------------------------------------------------------------
// Used to answer one question: "is anyone else already in this room?" - that
// decides whether a newly-joined peer initiates the WebRTC offer or waits.
//
// Default: an in-memory Map, which is exactly correct for a single backend
// process (the common case for a project this size).
//
// If REDIS_URL is set, this transparently switches to Redis SETs instead, so
// multiple backend instances behind a load balancer all agree on room
// membership - a learner on instance A and a mentor on instance B still see
// each other correctly. The `redis` package is only imported when REDIS_URL
// is actually set, so nothing here requires Redis to be installed for the
// default single-instance setup.
// ---------------------------------------------------------------------------

const memoryRooms = new Map() // roomId -> Set<userId>
let redisClient = null
let usingRedis = false

export async function initRoomPresence() {
  if (!process.env.REDIS_URL) {
    console.log("Room presence: using in-memory tracking (set REDIS_URL to enable multi-instance scaling)")
    return { usingRedis: false }
  }
  try {
    const { createClient } = await import("redis")
    redisClient = createClient({ url: process.env.REDIS_URL })
    redisClient.on("error", (err) => console.error("Redis (room presence) error:", err.message))
    await redisClient.connect()
    usingRedis = true
    console.log("Room presence: connected to Redis, safe for multi-instance deployments")
    return { usingRedis: true }
  } catch (err) {
    console.error(`Room presence: couldn't connect to Redis (${err.message}) - falling back to in-memory tracking`)
    usingRedis = false
    return { usingRedis: false }
  }
}

// Adds a participant to a room, returns whether someone else was already in it.
export async function addParticipant(roomId, userId) {
  if (usingRedis) {
    const key = `room:${roomId}:participants`
    const sizeBefore = await redisClient.sCard(key)
    await redisClient.sAdd(key, userId)
    await redisClient.expire(key, 60 * 60 * 6) // 6h safety TTL in case cleanup is ever missed
    return sizeBefore > 0
  }
  if (!memoryRooms.has(roomId)) memoryRooms.set(roomId, new Set())
  const set = memoryRooms.get(roomId)
  const otherAlreadyPresent = set.size > 0
  set.add(userId)
  return otherAlreadyPresent
}

export async function removeParticipant(roomId, userId) {
  if (usingRedis) {
    const key = `room:${roomId}:participants`
    await redisClient.sRem(key, userId)
    const remaining = await redisClient.sCard(key)
    if (remaining === 0) await redisClient.del(key)
    return
  }
  const set = memoryRooms.get(roomId)
  if (set) {
    set.delete(userId)
    if (set.size === 0) memoryRooms.delete(roomId)
  }
}

export function isUsingRedis() {
  return usingRedis
}
