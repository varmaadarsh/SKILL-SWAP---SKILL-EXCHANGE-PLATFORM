import { test, describe, after } from "node:test"
import assert from "node:assert/strict"
import fs from "fs"
import path from "path"
import { saveUploadedFile, isUsingCloudinary } from "../config/storage.js"

const writtenFiles = []
after(() => {
  // Clean up anything this test suite wrote to disk
  for (const f of writtenFiles) {
    try {
      fs.unlinkSync(f)
    } catch {}
  }
})

describe("storage - local disk fallback (no Cloudinary env vars set)", () => {
  test("isUsingCloudinary is false without Cloudinary credentials configured", () => {
    assert.equal(isUsingCloudinary(), false)
  })

  test("saves a file and returns a usable relative URL", async () => {
    const buffer = Buffer.from("hello from the test suite")
    const result = await saveUploadedFile(buffer, "note.txt", "text/plain", "test-user-id")
    assert.equal(result.storage, "local")
    assert.match(result.url, /^\/uploads\/practice\/.+\.txt$/)

    const diskPath = path.join(process.cwd(), result.url.replace(/^\//, ""))
    writtenFiles.push(diskPath)
    assert.ok(fs.existsSync(diskPath), "the file should actually exist on disk")
    assert.equal(fs.readFileSync(diskPath, "utf8"), buffer.toString())
  })

  test("two uploads with the same original filename don't collide", async () => {
    const buffer1 = Buffer.from("first file")
    const buffer2 = Buffer.from("second file")
    const r1 = await saveUploadedFile(buffer1, "same-name.txt", "text/plain", "user-a")
    const r2 = await saveUploadedFile(buffer2, "same-name.txt", "text/plain", "user-b")
    writtenFiles.push(path.join(process.cwd(), r1.url.replace(/^\//, "")))
    writtenFiles.push(path.join(process.cwd(), r2.url.replace(/^\//, "")))
    assert.notEqual(r1.url, r2.url)
  })

  test("preserves the file extension", async () => {
    const buffer = Buffer.from("fake video bytes")
    const result = await saveUploadedFile(buffer, "recording.webm", "video/webm", "test-user")
    writtenFiles.push(path.join(process.cwd(), result.url.replace(/^\//, "")))
    assert.match(result.url, /\.webm$/)
  })
})
