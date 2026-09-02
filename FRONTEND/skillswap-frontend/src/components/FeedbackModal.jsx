import { useState } from "react"
import { Button, Banner } from "./FormField.jsx"

const FeedbackModal = ({ otherUsername, onSubmit, onSkip }) => {
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [comment, setComment] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)

  const handleSubmit = async () => {
    if (rating === 0) {
      setError("Pick a star rating first")
      return
    }
    setSubmitting(true)
    setError("")
    try {
      await onSubmit({ rating, comment })
      setDone(true)
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit feedback")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-ink/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full">
        {done ? (
          <>
            <p className="font-display text-xl text-ink mb-2">Thanks for the feedback!</p>
            <p className="font-body text-sm text-moss mb-6">It helps keep the trust layer honest for everyone.</p>
            <Button variant="dark" className="w-auto px-6" onClick={onSkip}>
              Done
            </Button>
          </>
        ) : (
          <>
            <p className="font-display text-xl text-ink mb-1">Session ended</p>
            <p className="font-body text-sm text-moss mb-6">How was your session with {otherUsername}?</p>

            {error && <Banner type="error">{error}</Banner>}

            <div className="flex gap-2 mb-5 justify-center">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="text-3xl transition-transform hover:scale-110"
                  aria-label={`${star} star`}
                >
                  {(hoverRating || rating) >= star ? "★" : "☆"}
                </button>
              ))}
            </div>

            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Anything you'd like to add? (optional)"
              rows={3}
              className="w-full px-4 py-2.5 rounded-lg border border-paper-dim bg-white font-body text-sm text-ink placeholder:text-moss/50 mb-5"
            />

            <div className="flex gap-3">
              <Button variant="primary" className="w-auto px-6" disabled={submitting} onClick={handleSubmit}>
                {submitting ? "Submitting…" : "Submit Feedback"}
              </Button>
              <Button variant="outline" className="w-auto px-6" onClick={onSkip}>
                Skip
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default FeedbackModal
