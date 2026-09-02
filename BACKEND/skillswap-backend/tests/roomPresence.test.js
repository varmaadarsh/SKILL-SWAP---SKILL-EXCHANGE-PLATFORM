import { test, describe } from "node:test"
import assert from "node:assert/strict"
import { initRoomPresence, addParticipant, removeParticipant, isUsingRedis } from "../utils/roomPresence.js"

// No REDIS_URL is set in this test environment, so this exercises the
// in-memory fallback path - the same path most local dev setups will use.

describe("roomPresence - in-memory mode", () => {
  test("initRoomPresence reports in-memory mode when REDIS_URL isn't set", async () => {
    const result = await initRoomPresence()
    assert.equal(result.usingRedis, false)
    assert.equal(isUsingRedis(), false)
  })

  test("the first participant to join is told no one else is there", async () => {
    const roomId = "room-a-" + Date.now()
    const otherPresent = await addParticipant(roomId, "user-1")
    assert.equal(otherPresent, false)
    await removeParticipant(roomId, "user-1") // cleanup
  })

  test("the second participant is told someone is already there", async () => {
    const roomId = "room-b-" + Date.now()
    await addParticipant(roomId, "user-1")
    const otherPresent = await addParticipant(roomId, "user-2")
    assert.equal(otherPresent, true)
    await removeParticipant(roomId, "user-1")
    await removeParticipant(roomId, "user-2")
  })

  test("removing a participant is idempotent and doesn't throw for an unknown room", async () => {
    await assert.doesNotReject(removeParticipant("room-that-never-existed", "user-x"))
  })

  test("rooms are independent of each other", async () => {
    const roomX = "room-x-" + Date.now()
    const roomY = "room-y-" + Date.now()
    await addParticipant(roomX, "user-1")
    const otherInY = await addParticipant(roomY, "user-2")
    assert.equal(otherInY, false, "a participant in a different room shouldn't affect this one")
    await removeParticipant(roomX, "user-1")
    await removeParticipant(roomY, "user-2")
  })

  test("after everyone leaves, a new joiner is treated as first again", async () => {
    const roomId = "room-c-" + Date.now()
    await addParticipant(roomId, "user-1")
    await removeParticipant(roomId, "user-1")
    const otherPresent = await addParticipant(roomId, "user-2")
    assert.equal(otherPresent, false)
    await removeParticipant(roomId, "user-2")
  })
})
