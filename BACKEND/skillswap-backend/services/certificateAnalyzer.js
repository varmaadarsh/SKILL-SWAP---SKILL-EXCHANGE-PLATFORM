// ---------------------------------------------------------------------------
// Real AI-Assisted Certificate Analysis via Google Gemini Multimodal API
// IMPORTANT: AI analysis is NEVER treated as definitive proof of authenticity.
// It extracts structured fields and highlights potential inconsistencies so a
// human admin can review faster and make the final approval decision.
// ---------------------------------------------------------------------------

const GEMINI_MODEL = "gemini-2.5-flash"
const DISCLAIMER =
  "AI-assisted document analysis is NOT definitive proof that a certificate is genuine. Final skill approval requires human admin review."

export async function analyzeCertificateBuffer({ buffer, mimeType, expectedName, expectedSkill }) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return {
      status: "manual_review_required",
      holderName: "",
      certificateTitle: "",
      issuingOrganization: "",
      relevantSkill: expectedSkill || "",
      issueDate: "",
      expiryDate: "",
      readability: "Not analyzed (GEMINI_API_KEY is not configured)",
      inconsistencies: ["Automated analysis unavailable — queued for manual admin inspection."],
      confidence: null,
      summary: "Certificate uploaded successfully. GEMINI_API_KEY is not set, so a human admin must inspect this document manually.",
      disclaimer: DISCLAIMER,
      provider: "none",
      analyzedAt: new Date(),
    }
  }

  const supported = ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"]
  if (!supported.includes((mimeType || "").toLowerCase())) {
    return {
      status: "manual_review_required",
      holderName: "",
      certificateTitle: "",
      issuingOrganization: "",
      relevantSkill: expectedSkill || "",
      issueDate: "",
      expiryDate: "",
      readability: "Unsupported format for automated inspection",
      inconsistencies: [`MIME type "${mimeType}" requires manual review.`],
      confidence: null,
      summary: "Uploaded file format cannot be inspected automatically. Queued for manual admin review.",
      disclaimer: DISCLAIMER,
      provider: "gemini",
      analyzedAt: new Date(),
    }
  }

  const prompt = `You are assisting a human administrator reviewing a mentor's uploaded skill certificate on Skill Swap.
Expected mentor name: "${expectedName || "Unknown"}"
Claimed skill: "${expectedSkill || "Unknown"}"

Inspect the attached document/image carefully and return ONLY a raw JSON object (no markdown fences, no extra prose) with these exact keys:
{
  "holderName": "name written on the certificate or empty string",
  "certificateTitle": "course/certificate title or empty string",
  "issuingOrganization": "issuer/institution name or empty string",
  "relevantSkill": "main skill this certificate covers or empty string",
  "issueDate": "issue date as shown or empty string",
  "expiryDate": "expiry date if shown or empty string",
  "readability": "clear | partially_readable | unreadable",
  "inconsistencies": ["list any mismatches with expected name, claimed skill, missing issuer, blurry text, signs of editing, or expired dates"],
  "confidence": 0,
  "recommendedStatus": "verification_successful | manual_review_required | verification_failed",
  "summary": "2-sentence factual summary for the admin reviewer"
}
Rules:
- "confidence" must be an integer 0-100 reflecting how clearly the document matches the claimed skill & mentor name.
- If the image is NOT a certificate or is clearly unrelated to "${expectedSkill}", set recommendedStatus to "verification_failed".
- If there is any uncertainty, name mismatch, blurry text, or missing date/issuer, set recommendedStatus to "manual_review_required".`

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: mimeType === "image/jpg" ? "image/jpeg" : mimeType,
                  data: buffer.toString("base64"),
                },
              },
            ],
          },
        ],
        generationConfig: { maxOutputTokens: 1200 },
      }),
      signal: AbortSignal.timeout(25000),
    })

    if (!response.ok) {
      const text = await response.text().catch(() => "")
      throw new Error(`Gemini error ${response.status}: ${text.slice(0, 200)}`)
    }

    const data = await response.json()
    const raw = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("\n")
    const cleaned = raw.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "")
    const start = cleaned.indexOf("{")
    const end = cleaned.lastIndexOf("}")
    if (start === -1 || end === -1) throw new Error("AI response was not JSON")
    const parsed = JSON.parse(cleaned.slice(start, end + 1))

    const allowedStatuses = ["verification_successful", "verification_failed", "manual_review_required"]
    const status = allowedStatuses.includes(parsed.recommendedStatus)
      ? parsed.recommendedStatus
      : "manual_review_required"

    return {
      status,
      holderName: String(parsed.holderName || ""),
      certificateTitle: String(parsed.certificateTitle || ""),
      issuingOrganization: String(parsed.issuingOrganization || ""),
      relevantSkill: String(parsed.relevantSkill || expectedSkill || ""),
      issueDate: String(parsed.issueDate || ""),
      expiryDate: String(parsed.expiryDate || ""),
      readability: String(parsed.readability || "unknown"),
      inconsistencies: Array.isArray(parsed.inconsistencies) ? parsed.inconsistencies.map(String) : [],
      confidence: Number.isFinite(Number(parsed.confidence)) ? Math.max(0, Math.min(100, Number(parsed.confidence))) : null,
      summary: String(parsed.summary || ""),
      disclaimer: DISCLAIMER,
      provider: `gemini:${GEMINI_MODEL}`,
      analyzedAt: new Date(),
    }
  } catch (err) {
    console.warn("[certificateAnalyzer] Falling back to manual review:", err.message)
    return {
      status: "manual_review_required",
      holderName: "",
      certificateTitle: "",
      issuingOrganization: "",
      relevantSkill: expectedSkill || "",
      issueDate: "",
      expiryDate: "",
      readability: "automated_analysis_failed",
      inconsistencies: [`Automated inspection could not complete: ${err.message}`],
      confidence: null,
      summary: "Certificate uploaded safely. Automated inspection encountered an error, so it has been routed for human admin review.",
      disclaimer: DISCLAIMER,
      provider: `gemini:${GEMINI_MODEL}`,
      analyzedAt: new Date(),
    }
  }
}
