import multer from "multer"

const PRACTICE_MIME_PREFIXES = ["video/", "audio/", "image/", "application/pdf"]
const DOC_MIMES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/javascript",
  "application/javascript",
  "text/x-python",
  "text/x-java-source",
  "text/x-c++src",
  "text/x-c",
  "application/json",
  "application/zip",
])
const CERT_MIMES = new Set(["application/pdf", "image/jpeg", "image/jpg", "image/png", "image/webp"])

const makeUpload = (validator, maxBytes, errMsg) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxBytes },
    fileFilter: (req, file, cb) => {
      if (!validator(file.mimetype || "", file.originalname || "")) {
        return cb(new Error(errMsg))
      }
      cb(null, true)
    },
  })

export const uploadPracticeProof = makeUpload(
  (mime) => PRACTICE_MIME_PREFIXES.some((p) => mime.startsWith(p)),
  100 * 1024 * 1024,
  "Only video, audio, image, or PDF files are allowed"
)

export const uploadCertificate = makeUpload(
  (mime) => CERT_MIMES.has(mime.toLowerCase()),
  15 * 1024 * 1024,
  "Only PDF, JPG, PNG, or WEBP certificate files are allowed (max 15MB)"
)

export const uploadDemoVideo = makeUpload(
  (mime) => mime.startsWith("video/"),
  150 * 1024 * 1024,
  "Only video files are allowed for teaching demonstrations (max 150MB)"
)

export const uploadCourseFile = makeUpload(
  (mime) =>
    mime.startsWith("video/") ||
    mime.startsWith("audio/") ||
    mime.startsWith("image/") ||
    DOC_MIMES.has(mime.toLowerCase()),
  100 * 1024 * 1024,
  "Unsupported file type. Upload PDF, DOCX, PPT/PPTX, image, video, audio, text, or code files."
)

export const uploadChatAttachment = makeUpload(
  (mime) => mime.startsWith("image/") || DOC_MIMES.has(mime.toLowerCase()),
  25 * 1024 * 1024,
  "Only images, PDFs, documents, or code files are allowed in chat (max 25MB)"
)
