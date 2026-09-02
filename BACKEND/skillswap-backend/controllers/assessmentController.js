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

    // 1. Save all selected questions into CodingQuestion model
    const savedQuestionIds = []
    for (const q of selectedQuestions) {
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
        sampleTestCases: q.sampleTestCases || [],
        hiddenTestCases: q.hiddenTestCases || [],
        starterCodes: q.starterCodes || [],
        supportedLanguages: allowedLanguages || ["javascript", "python", "cpp", "java"],
        marks: Math.round((totalMarks || 100) / selectedQuestions.length),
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
      durationMinutes: Number(durationMinutes),
      passingMarks: Number(passingMarks || 60),
      totalMarks: Number(totalMarks || 100),
      deadline: deadline || null,
      allowedLanguages: allowedLanguages || ["javascript", "python", "cpp", "java"],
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

    // Strip hidden test cases from questions before sending to client
    const safeQuestions = assessment.questions.map((q) => {
      const obj = q.toObject()
      obj.hiddenTestCases = undefined // SECURITY: Never leak hidden test cases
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
    const { questionId, code, language } = req.body
    const question = await CodingQuestion.findById(questionId)
    if (!question) raise(res, 404, "Question not found")

    const samples = question.sampleTestCases.map((tc) => ({
      input: tc.input,
      expectedOutput: tc.expectedOutput,
    }))

    const outcome = await runTests(code, samples, {
      language: language || "javascript",
      timeoutMs: (question.timeLimit || 2) * 1000,
    })

    res.status(200).json({ success: true, ...outcome })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/assessments/:id/submit
// @desc    Learner "Submit Code" — evaluates ALL questions against HIDDEN test cases
//          using Judge0 / Docker sandbox, auto-calculates total score & pass status.
// @access  Private
// ---------------------------------------------------------------------------
export const submitAssessment = async (req, res, next) => {
  try {
    const assessment = await CodingAssessment.findById(req.params.id).populate("questions")
    if (!assessment) raise(res, 404, "Assessment not found")

    const { solutions } = req.body // Map or Object of { questionId: { code, language } }
    if (!solutions) raise(res, 400, "Solutions object required")

    let totalScore = 0
    const questionSubmissions = []

    for (const q of assessment.questions) {
      const sol = solutions[q._id.toString()] || { code: "", language: "javascript" }
      const code = sol.code || ""
      const language = sol.language || "javascript"

      // Evaluate against ALL test cases (sample + hidden)
      const allCases = [...q.sampleTestCases, ...q.hiddenTestCases].map((tc) => ({
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        isSample: tc.isSample,
      }))

      const outcome = await runTests(code, allCases, {
        language,
        timeoutMs: (q.timeLimit || 2) * 1000,
      })

      let passedCount = 0
      let verdict = outcome.overallVerdict || "Wrong Answer"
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
        verdict: passedCount === totalCount ? "Accepted" : verdict,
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
