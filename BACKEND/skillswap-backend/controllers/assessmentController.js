import CodingAssessment from "../models/CodingAssessment.js"
import CodingQuestion from "../models/CodingQuestion.js"
import AssessmentSubmission from "../models/AssessmentSubmission.js"
import Skill from "../models/Skill.js"
import User from "../models/User.js"
import { generateAIQuestions } from "../services/aiQuestionService.js"
import { runTests } from "../utils/codeSandbox.js"
import notify from "../utils/notify.js"

const raise = (res, status, message) => {
  res.status(status)
  throw new Error(message)
}

// ---------------------------------------------------------------------------
// @route   POST /api/assessments/ai-search
// @desc    Mentor AI Question Search — returns AI generated coding questions
// @access  Private (mentor)
// ---------------------------------------------------------------------------
export const searchAIQuestions = async (req, res, next) => {
  try {
    const { prompt, difficulty, count, skill } = req.body
    const questions = await generateAIQuestions({
      prompt: prompt || "",
      difficulty: difficulty || "",
      count: count ? Number(count) : 5,
      skill: skill || "",
    })
    res.status(200).json({ success: true, questions })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/assessments
// @desc    Mentor creates a Coding Assessment by passing selected AI questions
// @access  Private (mentor)
// ---------------------------------------------------------------------------
export const createAssessment = async (req, res, next) => {
  try {
    const {
      title,
      description,
      skillId,
      difficulty,
      durationMinutes,
      passingMarks,
      totalMarks,
      deadline,
      allowedLanguages,
      selectedQuestions, // Array of AI-generated question objects
    } = req.body

    if (!title?.trim() || !skillId || !durationMinutes || !selectedQuestions?.length) {
      raise(res, 400, "title, skillId, durationMinutes, and selectedQuestions are required")
    }

    const skill = await Skill.findById(skillId)
    if (!skill) raise(res, 404, "Skill not found")
    if (skill.user.toString() !== req.user._id.toString()) {
      raise(res, 403, "You can only create assessments for skills you teach")
    }

    const safeTotalMarks = Number(totalMarks || 100)
    const safePassingMarks = Number(passingMarks ?? 60)
    const safeDuration = Number(durationMinutes)
    const safeLanguages = Array.isArray(allowedLanguages) && allowedLanguages.length > 0
      ? allowedLanguages.filter((l) => typeof l === "string" && l.trim())
      : ["javascript", "python"]

    if (!Number.isFinite(safeDuration) || safeDuration < 5 || safeDuration > 300) {
      raise(res, 400, "durationMinutes must be between 5 and 300")
    }
    if (!Number.isFinite(safeTotalMarks) || safeTotalMarks <= 0) {
      raise(res, 400, "totalMarks must be a positive number")
    }
    if (!Number.isFinite(safePassingMarks) || safePassingMarks < 0 || safePassingMarks > safeTotalMarks) {
      raise(res, 400, "passingMarks must be between 0 and totalMarks")
    }
    if (safeLanguages.length === 0) {
      raise(res, 400, "At least one allowed language is required")
    }

    // 1. Save all selected questions into CodingQuestion model using the
    //    schema's unified `testCases` array with `isSample` flags.
    const savedQuestionIds = []
    for (const q of selectedQuestions) {
      const normalizedCases = Array.isArray(q.testCases) && q.testCases.length > 0
        ? q.testCases.map((tc) => ({
            input: String(tc.input ?? ""),
            expectedOutput: String(tc.expectedOutput ?? ""),
            isSample: Boolean(tc.isSample),
            explanation: tc.explanation || "",
          }))
        : [
            ...(q.sampleTestCases || []).map((tc) => ({
              input: String(tc.input ?? ""),
              expectedOutput: String(tc.expectedOutput ?? ""),
              isSample: true,
              explanation: tc.explanation || "",
            })),
            ...(q.hiddenTestCases || []).map((tc) => ({
              input: String(tc.input ?? ""),
              expectedOutput: String(tc.expectedOutput ?? ""),
              isSample: false,
              explanation: "",
            })),
          ]

      const createdQ = await CodingQuestion.create({
        creator: req.user._id,
        title: q.title,
        description: q.description,
        difficulty: q.difficulty || difficulty || "easy",
        topic: q.topic || skill.title,
        tags: q.tags || [skill.title],
        constraints: q.constraints || "",
        inputFormat: q.inputFormat || "",
        outputFormat: q.outputFormat || "",
        testCases: normalizedCases,
        starterCodes: q.starterCodes || [],
        supportedLanguages: safeLanguages,
        marks: Math.round(safeTotalMarks / selectedQuestions.length),
      })
      savedQuestionIds.push(createdQ._id)
    }

    // 2. Create the Assessment
    const assessment = await CodingAssessment.create({
      mentor: req.user._id,
      skill: skill._id,
      title: title.trim(),
      description: description?.trim() || "",
      difficulty: difficulty || "easy",
      durationMinutes: safeDuration,
      passingMarks: safePassingMarks,
      totalMarks: safeTotalMarks,
      deadline: deadline || null,
      allowedLanguages: safeLanguages,
      questions: savedQuestionIds,
      status: "published",
    })

    res.status(201).json({ success: true, assessment })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/assessments/mentor
// @desc    Get all assessments created by logged-in mentor
// @access  Private (mentor)
// ---------------------------------------------------------------------------
export const getMentorAssessments = async (req, res, next) => {
  try {
    const assessments = await CodingAssessment.find({ mentor: req.user._id })
      .populate("skill", "title category")
      .populate("questions", "title difficulty topic marks")
      .sort({ createdAt: -1 })

    res.status(200).json({ success: true, assessments })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/assessments/learner
// @desc    Get all published coding assessments for logged-in learner
// @access  Private (learner)
// ---------------------------------------------------------------------------
export const getLearnerAssessments = async (req, res, next) => {
  try {
    const assessments = await CodingAssessment.find({ status: "published" })
      .populate("mentor", "username avatar")
      .populate("skill", "title category")
      .populate("questions", "title difficulty topic marks")
      .sort({ createdAt: -1 })

    // Include learner's latest submission for each assessment
    const withSubs = await Promise.all(
      assessments.map(async (a) => {
        const sub = await AssessmentSubmission.findOne({
          assessment: a._id,
          learner: req.user._id,
        }).sort({ createdAt: -1 })
        return { ...a.toObject(), latestSubmission: sub }
      })
    )

    res.status(200).json({ success: true, assessments: withSubs })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/assessments/:id
// @desc    Get single assessment for taking it. Hidden test cases are STRIPPED.
// @access  Private
// ---------------------------------------------------------------------------
export const getAssessmentById = async (req, res, next) => {
  try {
    const assessment = await CodingAssessment.findById(req.params.id)
      .populate("mentor", "username avatar")
      .populate("skill", "title category")
      .populate("questions")

    if (!assessment) raise(res, 404, "Assessment not found")

    const isOwner = assessment.mentor?._id?.toString() === req.user._id.toString()
    if (!isOwner && assessment.status !== "published") {
      raise(res, 403, "This assessment isn't currently available")
    }

    // Strip hidden test cases from questions before sending to client
    const safeQuestions = assessment.questions.map((q) => {
      const obj = q.toObject()
      const sampleOnly = (obj.testCases || []).filter((tc) => tc.isSample)
      obj.testCases = sampleOnly
      obj.sampleTestCases = sampleOnly // backward-compatible alias for UI
      obj.hiddenTestCases = undefined
      return obj
    })

    const safeAssessment = {
      ...assessment.toObject(),
      questions: safeQuestions,
    }

    res.status(200).json({ success: true, assessment: safeAssessment })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/assessments/:id/run-sample
// @desc    Learner "Run Code" button — executes ONLY against visible sample test cases
// @access  Private
// ---------------------------------------------------------------------------
export const runSampleAssessment = async (req, res, next) => {
  try {
    const assessment = await CodingAssessment.findById(req.params.id)
    if (!assessment) raise(res, 404, "Assessment not found")
    if (assessment.status !== "published") {
      raise(res, 403, "This assessment isn't currently available")
    }
    if (assessment.deadline && new Date(assessment.deadline).getTime() < Date.now()) {
      raise(res, 400, "This assessment deadline has passed")
    }

    const { questionId, code, language } = req.body
    const belongsToAssessment = assessment.questions.some(
      (id) => id.toString() === String(questionId)
    )
    if (!belongsToAssessment) {
      raise(res, 400, "Question does not belong to this assessment")
    }

    const allowedLangs = assessment.allowedLanguages?.length
      ? assessment.allowedLanguages
      : ["javascript", "python"]
    const chosenLang = language || allowedLangs[0]
    if (!allowedLangs.includes(chosenLang)) {
      raise(res, 400, `Language "${chosenLang}" is not allowed for this assessment`)
    }

    const question = await CodingQuestion.findById(questionId)
    if (!question) raise(res, 404, "Question not found")

    const samples = (question.testCases || [])
      .filter((tc) => tc.isSample)
      .map((tc) => ({
        input: tc.input,
        expectedOutput: tc.expectedOutput,
      }))

    const outcome = await runTests(code, samples, {
      language: chosenLang,
      timeoutMs: (question.timeLimit || 2) * 1000,
      mode: "function",
    })

    res.status(200).json({ success: true, ...outcome })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/assessments/:id/submit
// @desc    Learner "Submit Code" — evaluates ALL questions against HIDDEN test cases
//          using Judge0 / Piston / Docker sandbox, auto-calculates total score & pass status.
// @access  Private
// ---------------------------------------------------------------------------
export const submitAssessment = async (req, res, next) => {
  try {
    const assessment = await CodingAssessment.findById(req.params.id).populate("questions")
    if (!assessment) raise(res, 404, "Assessment not found")
    if (assessment.status !== "published") {
      raise(res, 403, "This assessment isn't accepting submissions")
    }
    if (assessment.deadline && new Date(assessment.deadline).getTime() < Date.now()) {
      raise(res, 400, "This assessment deadline has passed")
    }

    const existing = await AssessmentSubmission.findOne({
      assessment: assessment._id,
      learner: req.user._id,
      status: { $in: ["submitted", "evaluated"] },
    })
    if (existing) {
      raise(res, 409, "You have already submitted this assessment")
    }

    const { solutions } = req.body // Map or Object of { questionId: { code, language } }
    if (!solutions || typeof solutions !== "object") {
      raise(res, 400, "Solutions object required")
    }

    const allowedLangs = assessment.allowedLanguages?.length
      ? assessment.allowedLanguages
      : ["javascript", "python"]

    let totalScore = 0
    const questionSubmissions = []

    for (const q of assessment.questions) {
      const sol = solutions[q._id.toString()] || { code: "", language: allowedLangs[0] }
      const code = sol.code || ""
      const language = sol.language || allowedLangs[0]
      if (!allowedLangs.includes(language)) {
        raise(res, 400, `Language "${language}" is not allowed for this assessment`)
      }

      // Evaluate against ALL test cases (sample + hidden)
      const allCases = (q.testCases || []).map((tc) => ({
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        isSample: tc.isSample,
      }))

      const outcome = await runTests(code, allCases, {
        language,
        timeoutMs: (q.timeLimit || 2) * 1000,
        mode: "function",
      })

      let passedCount = 0
      const verdict = outcome.overallVerdict || "Wrong Answer"
      const totalCount = allCases.length

      if (!outcome.fatalError && outcome.results) {
        passedCount = outcome.results.filter((r) => r.passed).length
      }

      const qScore = totalCount > 0 ? Math.round((passedCount / totalCount) * (q.marks || 20)) : 0
      totalScore += qScore

      questionSubmissions.push({
        question: q._id,
        code,
        language,
        verdict: totalCount > 0 && passedCount === totalCount ? "Accepted" : verdict,
        score: qScore,
        passedCount,
        totalCount,
        testResults: (outcome.results || []).map((r, idx) => ({
          isSample: allCases[idx]?.isSample || false,
          passed: r.passed,
          actualOutput: allCases[idx]?.isSample ? r.actual : (r.passed ? "(correct)" : null),
          compileOutput: r.compileOutput || null,
          stderr: r.error || null,
          verdict: r.verdict || (r.passed ? "Accepted" : "Wrong Answer"),
        })),
      })
    }

    const passed = totalScore >= assessment.passingMarks

    const submission = await AssessmentSubmission.create({
      assessment: assessment._id,
      learner: req.user._id,
      questionSubmissions,
      totalScore,
      maxScore: assessment.totalMarks,
      passed,
      submittedAt: new Date(),
      status: "submitted",
    })

    // Notify mentor
    await notify({
      user: assessment.mentor,
      type: "task_submitted",
      title: "Assessment Submitted",
      message: `${req.user.username} completed "${assessment.title}" with score ${totalScore}/${assessment.totalMarks}.`,
      link: "/teach",
    })

    res.status(201).json({ success: true, submission })
  } catch (error) {
    next(error)
  }
}
