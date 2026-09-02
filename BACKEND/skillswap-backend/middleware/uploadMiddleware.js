import multer from "multer"

// ---------------------------------------------------------------------------
// Practice submission uploads (recorded video/audio, or an uploaded file).
// Uses memory storage (buffer, not written to disk here) so the actual
// persistence decision - local disk vs. Cloudinary - is
// entirely up to config/storage.js. This middleware only validates the file
// (type + size) and hands the raw bytes onward; it doesn't know or care
// where they end up.
// ---------------------------------------------------------------------------

const ALLOWED_MIME_PREFIXES = ["video/", "audio/", "image/", "application/pdf"]
const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024 // 100MB - generous enough for a short screen/webcam recording

const fileFilter = (req, file, cb) => {
  const allowed = ALLOWED_MIME_PREFIXES.some((prefix) => file.mimetype.startsWith(prefix))
  if (!allowed) {
    return cb(new Error("Only video, audio, image, or PDF files are allowed"))
  }
  cb(null, true)
}

export const uploadPracticeProof = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
})
