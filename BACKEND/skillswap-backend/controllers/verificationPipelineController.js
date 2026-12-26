import Skill from "../models/Skill.js"
import { saveUploadedFile } from "../config/storage.js"
import { analyzeCertificateBuffer } from "../services/certificateAnalyzer.js"
import { resolveSkillTrack, getTrackPublicAssessment } from "../utils/skillAssessmentBank.js"
import { runTests } from "../utils/codeSandbox.js"
import notify from "../utils/notify.js"
import User from "../models/User.js"

const raise = (res, status, message) => {
  res.status(status)
  throw new Error(message)
}

const loadOwnedTeachSkill = async (req, res) => {
  const skill = await Skill.findById(req.params.id)
  if (!skill) raise(res, 404, "Skill not found")
  if (skill.user.toString() !== req.user._id.toString()) {
    raise(res, 403, "You can only manage verification for your own skills")
  }
  if (skill.type !== "teach") raise(res, 400, "Only teaching skills require verification")
  return skill
}

export const uploadSkillCertificate = async (req, res, next) => {
  try {
    const skill = await loadOwnedTeachSkill(req, res)
    if (!req.file) raise(res, 400, "Please upload a PDF, JPG, PNG, or WEBP certificate file")

    const stored = await saveUploadedFile(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      req.user._id
    )

    skill.certificate = {
      url: stored.url,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storage: stored.storage,
      uploadedAt: new Date(),
    }
    skill.aiAnalysis = {
      status: "processing",
      disclaimer: "AI-assisted document analysis is NOT definitive proof of authenticity. Human admin review is required.",
    }
    await skill.save()

    // Real Gemini multimodal analysis (falls back honestly to manual_review_required)
    const analysis = await analyzeCertificateBuffer({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      expectedName: req.user.fullName || req.user.username,
      expectedSkill: skill.title,
    })
    skill.aiAnalysis = analysis
    await skill.save()

    res.status(200).json({
      success: true,
      certificate: skill.certificate,
      aiAnalysis: skill.aiAnalysis,
      skill,
    })
  } catch (error) {
    next(error)
  }
}

export const getSkillSpecificAssessment = async (req, res, next) => {
  try {
    const skill = await loadOwnedTeachSkill(req, res)
    const track = resolveSkillTrack(skill.title, skill.category, skill.skillType)
    if (!track) {
      return res.status(200).json({
        success: true,
        mode: "fallback_coding",
        message: "Use the standard timed coding test or non-technical quiz for this skill.",
        skill: { id: skill._id, title: skill.title, level: skill.level, skillType: skill.skillType },
      })
    }
    res.status(200).json({
      success: true,
      mode: "skill_track",
      assessment: getTrackPublicAssessment(track),
      skill: { id: skill._id, title: skill.title, level: skill.level, skillType: skill.skillType },
    })
  } catch (error) {
    next(error)
  }
}

export const runSkillSpecificAssessmentSample = async (req, res, next) => {
  try {
    const skill = await loadOwnedTeachSkill(req, res)
    const track = resolveSkillTrack(skill.title, skill.category, skill.skillType)
    if (!track?.coding) raise(res, 400, "No coding problem configured for this skill assessment")

    const { code = "", language = "javascript", customInput } = req.body
    if (!code.trim()) raise(res, 400, "Write some code before running")

    const hasCustom = customInput !== undefined && customInput !== null && String(customInput).length > 0
    const testCases = hasCustom
      ? [{ input: String(customInput), expectedOutput: "" }]
      : track.coding.samples.map((tc) => ({ input: tc.input, expectedOutput: tc.output }))

    const outcome = await runTests(code, testCases, {
      language,
      mode: track.coding.mode || "stdio",
      timeoutMs: 5000,
    })

    res.status(200).json({
      success: true,
      engine: outcome.engine,
      fatalError: outcome.fatalError || null,
      compileOutput: outcome.compileOutput || null,
      isCustom: hasCustom,
      results: (outcome.results || []).map((r, i) => ({
        index: i + 1,
        input: testCases[i].input,
        expectedOutput: hasCustom ? null : testCases[i].expectedOutput,
        actualOutput: r.actual ?? "",
        passed: hasCustom ? null : Boolean(r.passed),
        verdict: hasCustom ? (r.error ? r.verdict : "Executed") : r.verdict,
        error: r.error || null,
        runtime: r.runtime || null,
      })),
    })
  } catch (error) {
    next(error)
  }
}

export const submitSkillSpecificAssessment = async (req, res, next) => {
  try {
    const skill = await loadOwnedTeachSkill(req, res)
    const track = resolveSkillTrack(skill.title, skill.category, skill.skillType)
    if (!track) raise(res, 400, "No specialized skill track found for this skill")

    const { mcqAnswers = {}, code = "", language = "javascript" } = req.body

    let totalPoints = 0
    let earnedPoints = 0

    // Grade MCQs (each worth 1 point)
    let mcqCorrect = 0
    for (const q of track.mcqs) {
      totalPoints += 1
      if (Number(mcqAnswers[q.id]) === q.correctIndex) {
        mcqCorrect += 1
        earnedPoints += 1
      }
    }

    // Grade coding problem against ALL cases (sample + hidden; hidden never returned)
    let codingResult = null
    if (track.coding) {
      totalPoints += 2
      if (code.trim()) {
        const sampleCount = track.coding.samples.length
        const allCases = [...track.coding.samples, ...track.coding.hidden].map((tc) => ({
          input: tc.input,
          expectedOutput: tc.output,
        }))
        const outcome = await runTests(code, allCases, {
          language,
          mode: track.coding.mode || "stdio",
          timeoutMs: 5000,
        })
        const results = outcome.results || []
        const passed = results.filter((r) => r.passed).length
        const samplePassed = results.slice(0, sampleCount).filter((r) => r.passed).length
        const hiddenPassed = results.slice(sampleCount).filter((r) => r.passed).length
        const ratio = allCases.length > 0 ? passed / allCases.length : 0
        earnedPoints += ratio * 2
        codingResult = {
          engine: outcome.engine,
          passedCount: passed,
          totalCount: allCases.length,
          samplePassed,
          sampleTotal: sampleCount,
          hiddenPassed,
          hiddenTotal: track.coding.hidden.length,
          fatalError: outcome.fatalError || null,
          sampleDetails: results.slice(0, sampleCount).map((r, i) => ({
            input: track.coding.samples[i].input,
            expectedOutput: track.coding.samples[i].output,
            actualOutput: r.actual ?? "",
            passed: Boolean(r.passed),
            verdict: r.verdict,
            error: r.error || null,
          })),
        }
      }
    }

    const scorePercent = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0
    const passed = scorePercent >= 60

    skill.codeTest = skill.codeTest || { attempts: [] }
    skill.codeTest.lastScore = scorePercent
    skill.codeTest.lastLevel = skill.level
    skill.codeTest.lastPassed = passed
    skill.codeTest.attempts = [
      ...(skill.codeTest.attempts || []),
      {
        level: skill.level,
        score: scorePercent,
        passed,
        verifiedLevel: null, // Final approval belongs to human Admin
        submittedAt: new Date(),
      },
    ]
    await skill.save()

    res.status(200).json({
      success: true,
      score: scorePercent,
      passed,
      mcqCorrect,
      mcqTotal: track.mcqs.length,
      codingResult,
      message: passed
        ? `Assessment complete (${scorePercent}%). Next, upload your teaching demonstration video for admin review.`
        : `You scored ${scorePercent}%. We recommend reviewing fundamentals and retrying before submitting for admin review.`,
    })
  } catch (error) {
    next(error)
  }
}

export const uploadSkillDemoVideo = async (req, res, next) => {
  try {
    const skill = await loadOwnedTeachSkill(req, res)
    if (!req.file) raise(res, 400, "Please upload a teaching demonstration video")

    const stored = await saveUploadedFile(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      req.user._id
    )

    skill.demoVideo = {
      url: stored.url,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storage: stored.storage,
      isPublic: req.body.isPublic === "true" || req.body.isPublic === true,
      uploadedAt: new Date(),
    }
    await skill.save()

    res.status(200).json({
      success: true,
      demoVideo: skill.demoVideo,
      message: "Teaching demonstration video uploaded successfully.",
    })
  } catch (error) {
    next(error)
  }
}

export const toggleDemoVisibility = async (req, res, next) => {
  try {
    const skill = await loadOwnedTeachSkill(req, res)
    skill.demoVideo.isPublic = Boolean(req.body.isPublic)
    await skill.save()
    res.status(200).json({ success: true, isPublic: skill.demoVideo.isPublic })
  } catch (error) {
    next(error)
  }
}

export const submitSkillForAdminReview = async (req, res, next) => {
  try {
    const skill = await loadOwnedTeachSkill(req, res)

    if (skill.approvalState === "pending") {
      raise(res, 409, "This skill is already submitted for review and awaiting admin approval.")
    }
    if (skill.approvalState === "approved" || skill.verificationStatus === "verified") {
      raise(res, 409, "This skill is already verified and approved.")
    }

    if (!skill.certificate?.url && !skill.proof?.url) {
      raise(res, 400, "Upload a certificate or proof document before submitting for review")
    }
    if (skill.codeTest?.lastScore === null && skill.quiz?.score === null) {
      raise(res, 400, "Complete the skill assessment before submitting for review")
    }
    if (!skill.demoVideo?.url) {
      raise(res, 400, "Upload a teaching demonstration video before submitting for review")
    }

    skill.approvalState = "pending"
    skill.verificationStatus = "pending"
    skill.verificationSubmittedAt = new Date()
    await skill.save()

    // Notify all active admins
    const admins = await User.find({ role: "admin", accountStatus: "active" }).select("_id")
    await Promise.all(
      admins.map((admin) =>
        notify({
          user: admin._id,
          type: "verification_update",
          title: "New mentor skill verification",
          message: `${req.user.fullName || req.user.username} submitted "${skill.title}" for approval.`,
          link: "/admin/verifications",
        })
      )
    )

    res.status(200).json({
      success: true,
      approvalState: skill.approvalState,
      message: "Submitted for admin verification review. You will be notified once reviewed.",
    })
  } catch (error) {
    next(error)
  }
}
