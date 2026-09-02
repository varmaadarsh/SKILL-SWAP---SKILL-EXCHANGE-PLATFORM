import path from "path"
import fs from "fs"
import crypto from "crypto"
import { Readable } from "stream"

// ---------------------------------------------------------------------------
// Storage abstraction for uploaded practice-proof files
// ---------------------------------------------------------------------------
// Two backends behind one function, `saveUploadedFile`:
//
//   1. LOCAL DISK (default) - writes into backend/uploads/practice and
//      returns a relative "/uploads/practice/<file>" URL, served by
//      express.static in server.js. Zero config, zero extra dependencies -
//      exactly right for local dev and a single-server deployment.
//
//   2. CLOUDINARY - activated automatically the moment CLOUDINARY_CLOUD_NAME,
//      CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are all set in the
//      environment. Cloudinary auto-detects video/audio/image/raw (PDF)
//      resource types, serves everything over its own CDN, and handles
//      things like video transcoding and thumbnails for free - a better fit
//      for this app's recorded-video/audio practice submissions than raw S3.
//
// The `cloudinary` package is only ever imported when it's actually
// configured (a dynamic import inside the function, not a top-level one) -
// so the app runs perfectly fine on local disk storage even if that package
// were never installed. If Cloudinary env vars are set but the package
// genuinely isn't installed, the error message says exactly what to run.
// ---------------------------------------------------------------------------

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "practice")
fs.mkdirSync(UPLOAD_DIR, { recursive: true })

function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET
  )
}

let cloudinaryPromise = null
async function getCloudinaryClient() {
  if (!cloudinaryPromise) {
    cloudinaryPromise = (async () => {
      let cloudinaryModule
      try {
        cloudinaryModule = await import("cloudinary")
      } catch {
        throw new Error(
          "CLOUDINARY_CLOUD_NAME is set but the `cloudinary` package isn't installed. Run `npm install cloudinary` in the backend."
        )
      }
      const cloudinary = cloudinaryModule.v2
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true,
      })
      return cloudinary
    })()
  }
  return cloudinaryPromise
}

// Cloudinary needs to be told what kind of asset this is - "video" also
// covers audio-only files (Cloudinary's own convention), "image" covers
// images, and everything else (PDFs, etc.) goes under "raw".
function resourceTypeFor(mimeType) {
  if (mimeType.startsWith("video/") || mimeType.startsWith("audio/")) return "video"
  if (mimeType.startsWith("image/")) return "image"
  return "raw"
}

function buildPublicId(originalName, ownerId) {
  const base = path
    .basename(originalName, path.extname(originalName))
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 40)
  const uniqueSuffix = crypto.randomBytes(6).toString("hex")
  const owner = ownerId || "anon"
  return `practice/${owner}-${Date.now()}-${uniqueSuffix}${base ? `-${base}` : ""}`
}

function uploadBufferToCloudinary(cloudinary, buffer, options) {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error)
      resolve(result)
    })
    Readable.from(buffer).pipe(uploadStream)
  })
}

// saveUploadedFile(buffer, originalName, mimeType, ownerId?) ->
//   { url, storage: "cloudinary" | "local" }
export async function saveUploadedFile(buffer, originalName, mimeType, ownerId) {
  if (isCloudinaryConfigured()) {
    const cloudinary = await getCloudinaryClient()
    const result = await uploadBufferToCloudinary(cloudinary, buffer, {
      resource_type: resourceTypeFor(mimeType),
      public_id: buildPublicId(originalName, ownerId),
      overwrite: false,
    })
    return { url: result.secure_url, storage: "cloudinary" }
  }

  // Local disk fallback
  const ext = path.extname(originalName) || ""
  const uniqueSuffix = crypto.randomBytes(8).toString("hex")
  const filename = `${Date.now()}-${uniqueSuffix}${ext}`
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer)
  return { url: `/uploads/practice/${filename}`, storage: "local" }
}

export function isUsingCloudinary() {
  return isCloudinaryConfigured()
}
