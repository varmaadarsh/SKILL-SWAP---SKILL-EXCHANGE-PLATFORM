import { useState, useRef, useEffect } from "react"
import { Button, Banner } from "./FormField.jsx"

const ALLOWED_TYPES = ["video/", "audio/", "image/", "application/pdf"]

// Lets a learner either record themselves live (webcam+mic, or mic-only)
// or pick an existing file from their device, as proof of practice for a
// non-technical task. Produces a single File/Blob that the parent submits.
const RecordUploadPanel = ({ onSubmitFile, onSubmitLink, submitting, existingProofUrl }) => {
  const [mode, setMode] = useState("record") // "record" | "upload" | "link"
  const [linkUrl, setLinkUrl] = useState("")
  const [recordMode, setRecordMode] = useState("video") // "video" | "audio"
  const [isRecording, setIsRecording] = useState(false)
  const [recordedBlob, setRecordedBlob] = useState(null)
  const [recordedUrl, setRecordedUrl] = useState(null)
  const [selectedFile, setSelectedFile] = useState(null)
  const [error, setError] = useState("")
  const [elapsedSec, setElapsedSec] = useState(0)

  const videoPreviewRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const chunksRef = useRef([])
  const streamRef = useRef(null)
  const timerRef = useRef(null)

  const recordedUrlRef = useRef(null)
  recordedUrlRef.current = recordedUrl

  // Clean up any live stream/timer/objectURL if the component unmounts
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop())
      clearInterval(timerRef.current)
      if (recordedUrlRef.current) URL.revokeObjectURL(recordedUrlRef.current)
    }
  }, [])

  const startRecording = async () => {
    setError("")
    setRecordedBlob(null)
    setRecordedUrl(null)
    try {
      const constraints =
        recordMode === "video" ? { video: true, audio: true } : { audio: true }
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      streamRef.current = stream

      if (recordMode === "video" && videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream
      }

      const recorder = new MediaRecorder(stream)
      chunksRef.current = []

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recordMode === "video" ? "video/webm" : "audio/webm",
        })
        setRecordedBlob(blob)
        setRecordedUrl(URL.createObjectURL(blob))
        streamRef.current?.getTracks().forEach((t) => t.stop())
      }

      recorder.start()
      mediaRecorderRef.current = recorder
      setIsRecording(true)
      setElapsedSec(0)
      timerRef.current = setInterval(() => setElapsedSec((s) => s + 1), 1000)
    } catch (err) {
      setError(
        "Could not access your camera/microphone. Check your browser permissions and try again."
      )
    }
  }

  const stopRecording = () => {
    mediaRecorderRef.current?.stop()
    setIsRecording(false)
    clearInterval(timerRef.current)
  }

  const discardRecording = () => {
    if (recordedUrl) URL.revokeObjectURL(recordedUrl)
    setRecordedBlob(null)
    setRecordedUrl(null)
    setElapsedSec(0)
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const isAllowed = ALLOWED_TYPES.some((prefix) => file.type.startsWith(prefix))
    if (!isAllowed) {
      setError("Please choose a video, audio, image, or PDF file")
      return
    }
    setError("")
    setSelectedFile(file)
  }

  const handleSubmit = () => {
    if (mode === "link") {
      if (!linkUrl.trim()) {
        setError("Paste a link first")
        return
      }
      onSubmitLink(linkUrl.trim())
      return
    }

    const fileToSend =
      mode === "record"
        ? recordedBlob && new File([recordedBlob], `recording.${recordMode === "video" ? "webm" : "webm"}`, {
            type: recordedBlob.type,
          })
        : selectedFile

    if (!fileToSend) {
      setError(mode === "record" ? "Record something first" : "Choose a file first")
      return
    }
    onSubmitFile(fileToSend)
  }

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m}:${s.toString().padStart(2, "0")}`
  }

  return (
    <div>
      {existingProofUrl && (
        <div className="mb-4">
          <p className="font-mono text-xs uppercase tracking-wide text-moss mb-1.5">
            Your last submission
          </p>
          {existingProofUrl.match(/\.(mp4|webm|mov)$/i) ? (
            <video src={existingProofUrl} controls className="w-full max-w-sm rounded-lg" />
          ) : existingProofUrl.match(/\.(mp3|wav|ogg)$/i) ? (
            <audio src={existingProofUrl} controls className="w-full max-w-sm" />
          ) : (
            <a
              href={existingProofUrl}
              target="_blank"
              rel="noreferrer"
              className="font-body text-sm text-coral hover:underline"
            >
              View submitted file →
            </a>
          )}
        </div>
      )}

      <div className="flex gap-1 border-b border-paper-dim mb-4">
        {[
          { id: "record", label: "Record" },
          { id: "upload", label: "Upload a file" },
          { id: "link", label: "Paste a link" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setMode(tab.id)}
            className={`font-body text-sm px-4 py-2 border-b-2 transition-colors -mb-px ${
              mode === tab.id
                ? "border-coral text-ink font-semibold"
                : "border-transparent text-moss hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <Banner type="error">{error}</Banner>}

      {mode === "link" && (
        <div>
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="e.g. a YouTube link, Google Drive link, or portfolio URL"
            className="w-full px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-ink
                       placeholder:text-moss/50 focus:outline-none focus:ring-2 focus:ring-coral/40
                       focus:border-coral transition-colors mb-4"
          />
          <Button
            variant="primary"
            className="w-auto px-6"
            disabled={!linkUrl.trim() || submitting}
            onClick={handleSubmit}
          >
            {submitting ? "Submitting…" : "Submit Link"}
          </Button>
        </div>
      )}

      {mode === "record" && (
        <div>
          <div className="flex gap-2 mb-3">
            {["video", "audio"].map((m) => (
              <button
                key={m}
                onClick={() => !isRecording && setRecordMode(m)}
                disabled={isRecording}
                className={`font-body text-xs px-3 py-1.5 rounded-full capitalize transition-colors ${
                  recordMode === m
                    ? "bg-deep text-paper"
                    : "bg-paper-dim/50 text-moss hover:text-ink"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {recordMode === "video" && (
            <div className="bg-ink/90 rounded-xl overflow-hidden mb-3 aspect-video max-w-md flex items-center justify-center">
              {recordedUrl ? (
                <video src={recordedUrl} controls className="w-full h-full" />
              ) : (
                <video ref={videoPreviewRef} autoPlay muted className="w-full h-full" />
              )}
            </div>
          )}

          {recordMode === "audio" && recordedUrl && (
            <audio src={recordedUrl} controls className="w-full max-w-sm mb-3" />
          )}

          {isRecording && (
            <p className="font-mono text-sm text-coral-dim mb-3">
              ● Recording — {formatTime(elapsedSec)}
            </p>
          )}

          <div className="flex gap-3">
            {!isRecording && !recordedBlob && (
              <Button variant="dark" className="w-auto px-6" onClick={startRecording}>
                Start Recording
              </Button>
            )}
            {isRecording && (
              <Button variant="primary" className="w-auto px-6" onClick={stopRecording}>
                Stop Recording
              </Button>
            )}
            {!isRecording && recordedBlob && (
              <>
                <Button variant="outline" className="w-auto px-6" onClick={discardRecording}>
                  Re-record
                </Button>
                <Button
                  variant="primary"
                  className="w-auto px-6"
                  disabled={submitting}
                  onClick={handleSubmit}
                >
                  {submitting ? "Submitting…" : "Submit Recording"}
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {mode === "upload" && (
        <div>
          <input
            type="file"
            accept="video/*,audio/*,image/*,application/pdf"
            onChange={handleFileChange}
            className="block w-full text-sm font-body text-ink mb-4
                       file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0
                       file:font-body file:text-sm file:font-semibold
                       file:bg-deep file:text-paper hover:file:bg-deep-light file:cursor-pointer"
          />
          {selectedFile && (
            <p className="font-body text-sm text-moss mb-4">Selected: {selectedFile.name}</p>
          )}
          <Button
            variant="primary"
            className="w-auto px-6"
            disabled={!selectedFile || submitting}
            onClick={handleSubmit}
          >
            {submitting ? "Uploading…" : "Submit File"}
          </Button>
        </div>
      )}
    </div>
  )
}

export default RecordUploadPanel
