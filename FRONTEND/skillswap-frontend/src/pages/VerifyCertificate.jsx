import { useEffect, useState } from "react"
import { useParams, Link } from "react-router-dom"
import { Award, CheckCircle2, AlertCircle, Download } from "lucide-react"
import api, { getServerOrigin } from "../api/axios.js"

const VerifyCertificate = () => {
  const { code } = useParams()
  const [cert, setCert] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    api
      .get(`/certificates/verify/${code}`)
      .then(({ data }) => setCert(data.certificate))
      .catch((err) => setError(err.response?.data?.message || "Invalid certificate code"))
      .finally(() => setLoading(false))
  }, [code])

  return (
    <div className="min-h-screen bg-paper flex flex-col items-center justify-center p-6">
      <Link to="/" className="font-display text-2xl text-deep mb-8">
        Skill<span className="text-coral">Swap</span>
      </Link>

      <div className="max-w-lg w-full bg-white border border-paper-dim rounded-2xl p-8 text-center shadow-sm">
        {loading ? (
          <p className="font-body text-moss">Verifying certificate…</p>
        ) : error || !cert ? (
          <>
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h1 className="font-display text-2xl text-ink mb-2">Verification Failed</h1>
            <p className="font-body text-sm text-moss mb-6">{error || "Certificate not found."}</p>
            <Link to="/" className="text-sm font-semibold text-coral hover:underline">Back to Home</Link>
          </>
        ) : (
          <>
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <p className="font-mono text-xs uppercase tracking-widest text-emerald-700 mb-2">Valid Skill Swap Certificate</p>
            <h1 className="font-display text-3xl text-ink mb-1">{cert.learnerName}</h1>
            <p className="font-body text-sm text-moss mb-4">successfully completed</p>
            <div className="bg-paper rounded-xl p-4 mb-6">
              <Award className="w-6 h-6 text-coral mx-auto mb-1" />
              <p className="font-display text-xl text-deep">{cert.courseTitle}</p>
              <p className="font-body text-xs text-moss mt-1">Mentored by {cert.mentorName}</p>
              <p className="font-mono text-[11px] text-moss/80 mt-2">
                ID: {cert.certificateCode} · Issued {new Date(cert.issuedAt).toLocaleDateString()}
              </p>
            </div>
            <a
              href={`${getServerOrigin()}/api/certificates/${cert.certificateCode}/pdf`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-deep text-paper text-sm font-semibold hover:bg-deep-light"
            >
              <Download className="w-4 h-4" /> Download PDF
            </a>
          </>
        )}
      </div>
    </div>
  )
}

export default VerifyCertificate
