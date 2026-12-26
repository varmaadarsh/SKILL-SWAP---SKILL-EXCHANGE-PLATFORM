import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  FolderOpen, Award, Download, Share2, Star, Eye, FileText,
} from "lucide-react"
import api from "../../api/axios.js"
import Modal from "../../components/ui/Modal.jsx"
import { useToast } from "../../components/ui/ToastProvider.jsx"

export const LearnerMaterials = () => {
  const toast = useToast()
  const [materials, setMaterials] = useState([])
  const [loading, setLoading] = useState(true)
  const [preview, setPreview] = useState(null) // { mat, blobUrl, mimeType }
  const [loadingPreview, setLoadingPreview] = useState(false)

  useEffect(() => {
    api.get("/learning/materials?role=learner")
      .then(({ data }) => setMaterials(data.materials || []))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    return () => { if (preview?.blobUrl) URL.revokeObjectURL(preview.blobUrl) }
  }, [preview])

  const handleOpen = async (m) => {
    if (m.storage === "link") {
      window.open(m.url, "_blank", "noopener,noreferrer")
      return
    }
    setLoadingPreview(true)
    setPreview({ mat: m, blobUrl: null, mimeType: m.mimeType || "" })
    try {
      const res = await api.get(`/learning/materials/${m._id}/view`, { responseType: "blob" })
      const mimeType = m.mimeType || res.headers["content-type"] || "application/octet-stream"
      const blobUrl = URL.createObjectURL(new Blob([res.data], { type: mimeType }))
      setPreview({ mat: m, blobUrl, mimeType })
    } catch {
      toast.error("Could not open this file. Try downloading instead.")
      setPreview(null)
    } finally {
      setLoadingPreview(false)
    }
  }

  const handleDownload = async (m) => {
    try {
      const res = await api.get(`/learning/materials/${m._id}/download`, { responseType: "blob" })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement("a")
      a.href = url
      a.download = m.originalName || `${m.title || "material"}`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {
      toast.error("Download failed")
    }
  }

  const mime = preview?.mimeType || ""
  const isPdf = mime.includes("pdf") || preview?.mat?.type === "pdf"
  const isImg = mime.startsWith("image/") || preview?.mat?.type === "image"
  const isVid = mime.startsWith("video/") || preview?.mat?.type === "video" || preview?.mat?.type === "recording"

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">Learning Materials</h1>
        <p className="font-body text-sm text-moss mt-1">Open previews or download notes, PDFs, slides, images, videos, and code from your enrolled courses.</p>
      </div>
      {loading ? (
        <div className="h-40 bg-white border border-paper-dim rounded-2xl animate-pulse" />
      ) : materials.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
          <FolderOpen className="w-10 h-10 text-moss/40 mx-auto mb-3" />
          <p className="font-body text-sm text-moss">No materials shared yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {materials.map((m) => (
            <div key={m._id} className="bg-white border border-paper-dim rounded-2xl p-5 flex flex-col gap-3">
              <div className="min-w-0">
                <span className="font-mono text-[10px] uppercase text-coral">
                  {m.course?.title} · {m.type}
                </span>
                <p className="font-display text-lg text-ink truncate mt-0.5">{m.title}</p>
                {(m.topic || m.subtopic) && (
                  <p className="font-mono text-[11px] text-deep mt-0.5">
                    {[m.topic, m.subtopic].filter(Boolean).join(" › ")}
                  </p>
                )}
                {m.description && <p className="font-body text-xs text-moss mt-1 line-clamp-2">{m.description}</p>}
                {m.originalName && (
                  <p className="font-mono text-[10px] text-moss/70 mt-1">
                    {m.originalName} {m.fileSize ? `(${Math.round(m.fileSize / 1024)} KB)` : ""}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2 mt-auto pt-2 border-t border-paper-dim">
                <button
                  type="button"
                  onClick={() => handleOpen(m)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-deep text-paper text-xs font-semibold hover:bg-deep-light"
                >
                  <Eye className="w-3.5 h-3.5" /> Open
                </button>
                {m.storage !== "link" && (
                  <button
                    type="button"
                    onClick={() => handleDownload(m)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-paper-dim text-ink text-xs font-semibold hover:border-coral"
                  >
                    <Download className="w-3.5 h-3.5" /> Download
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(preview)}
        onClose={() => { if (preview?.blobUrl) URL.revokeObjectURL(preview.blobUrl); setPreview(null) }}
        title={preview?.mat?.title}
        subtitle={[preview?.mat?.topic, preview?.mat?.subtopic].filter(Boolean).join(" › ") || preview?.mat?.originalName}
        size="xl"
      >
        {loadingPreview ? (
          <p className="font-body text-sm text-moss py-12 text-center">Loading file preview…</p>
        ) : preview?.blobUrl ? (
          <div className="space-y-4">
            {isPdf && <iframe src={preview.blobUrl} title={preview.mat.title} className="w-full h-[65vh] rounded-xl border border-paper-dim" />}
            {isImg && <img src={preview.blobUrl} alt={preview.mat.title} className="max-h-[65vh] mx-auto rounded-xl border border-paper-dim object-contain" />}
            {isVid && <video src={preview.blobUrl} controls className="w-full max-h-[65vh] rounded-xl bg-black" />}
            {!isPdf && !isImg && !isVid && (
              <div className="p-8 text-center space-y-3 bg-paper/50 rounded-2xl border border-paper-dim">
                <FileText className="w-10 h-10 text-deep mx-auto" />
                <p className="font-body text-sm text-ink">Inline preview isn&apos;t supported for <strong>{preview.mat.originalName || preview.mimeType}</strong>.</p>
                <p className="font-mono text-xs text-moss">Size: {preview.mat.fileSize ? `${Math.round(preview.mat.fileSize / 1024)} KB` : "Unknown"}</p>
              </div>
            )}
            <div className="flex justify-end">
              <button type="button" onClick={() => handleDownload(preview.mat)} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-coral text-white text-sm font-semibold hover:bg-coral-dim">
                <Download className="w-4 h-4" /> Download ({preview.mat.originalName || preview.mat.title})
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

export const LearnerCertificates = () => {
  const toast = useToast()
  const [certs, setCerts] = useState([])
  const [loading, setLoading] = useState(true)
  const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000/api"

  useEffect(() => {
    api.get("/certificates/mine")
      .then(({ data }) => setCerts(data.certificates || []))
      .finally(() => setLoading(false))
  }, [])

  const copyVerify = (code) => {
    navigator.clipboard?.writeText(`${window.location.origin}/verify-certificate/${code}`)
    toast.success("Verification link copied!")
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">My Certificates</h1>
        <p className="font-body text-sm text-moss mt-1">Earn verifiable QR-coded PDF certificates upon completing course requirements.</p>
      </div>
      {loading ? (
        <div className="h-40 bg-white border border-paper-dim rounded-2xl animate-pulse" />
      ) : certs.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
          <Award className="w-10 h-10 text-moss/40 mx-auto mb-3" />
          <p className="font-body text-sm text-moss">Complete an enrolled course and claim your certificate from its workspace.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {certs.map((c) => (
            <div key={c._id} className="bg-white border-2 border-deep/15 rounded-2xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-[10px] uppercase text-coral tracking-widest">Certificate of Completion</span>
                  <h3 className="font-display text-xl text-ink mt-1">{c.courseTitle}</h3>
                  <p className="font-body text-xs text-moss mt-1">Mentored by {c.mentorName} · {new Date(c.issuedAt).toLocaleDateString()}</p>
                </div>
                <Award className="w-8 h-8 text-coral shrink-0" />
              </div>
              <p className="font-mono text-xs bg-paper px-3 py-1.5 rounded-lg text-deep inline-block">ID: {c.certificateCode}</p>
              <div className="flex flex-wrap gap-2">
                <Link to={`/verify-certificate/${c.certificateCode}`} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-deep text-paper text-xs font-semibold hover:bg-deep-light">View</Link>
                <a href={`${apiBase}/certificates/${c.certificateCode}/pdf`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-coral text-white text-xs font-semibold hover:bg-coral-dim">
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </a>
                <button onClick={() => copyVerify(c.certificateCode)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-paper-dim text-ink text-xs font-medium hover:bg-paper">
                  <Share2 className="w-3.5 h-3.5" /> Share Link
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export const LearnerReviews = () => {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get("/reviews?role=learner")
      .then(({ data }) => setReviews(data.reviews || []))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-ink">Reviews &amp; Feedback</h1>
        <p className="font-body text-sm text-moss mt-1">Feedback you&apos;ve shared with your mentors.</p>
      </div>
      {loading ? (
        <div className="h-40 bg-white border border-paper-dim rounded-2xl animate-pulse" />
      ) : reviews.length === 0 ? (
        <div className="bg-white border border-paper-dim rounded-2xl p-12 text-center">
          <Star className="w-10 h-10 text-moss/40 mx-auto mb-3" />
          <p className="font-body text-sm text-moss">Rate a mentor from any enrolled course workspace.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div key={r._id} className="bg-white border border-paper-dim rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg text-ink">{r.course?.title}</h3>
                <span className="inline-flex items-center gap-1 text-amber-500 font-mono text-sm font-semibold">
                  <Star className="w-4 h-4 fill-amber-400" /> {r.rating}/5
                </span>
              </div>
              <p className="font-body text-xs text-moss">Mentor: {r.mentor?.fullName || r.mentor?.username} · {new Date(r.createdAt).toLocaleDateString()}</p>
              <p className="font-body text-sm text-ink">{r.comment}</p>
              {r.mentorReply && (
                <div className="mt-2 p-3 rounded-xl bg-paper border border-paper-dim text-xs font-body text-ink">
                  <strong className="text-deep">Mentor reply:</strong> {r.mentorReply}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
