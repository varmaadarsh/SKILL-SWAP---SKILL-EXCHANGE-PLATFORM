import Assignment from "../models/Assignment.js"
import AssignmentSubmission from "../models/AssignmentSubmission.js"
import Course from "../models/Course.js"
import Enrollment from "../models/Enrollment.js"
import { saveUploadedFile } from "../config/storage.js"
import { runTests } from "../utils/codeSandbox.js"
import { isSafeHttpUrl } from "../utils/validators.js"
import { DEFAULT_STARTERS_BY_LANG, CODING_LANGUAGES } from "../utils/skillAssessmentBank.js"
import { fetchOrGenerateCodingProblem } from "../utils/assignmentProblemBank.js"
import notify from "../utils/notify.js"

const raise = (res, status, message) => {
  res.status(status)
  throw new Error(message)
}

const VALID_FORMATS = ["notes", "video", "code"]

export const generateAssignmentProblem = async (req, res, next) => {
  try {
    const { query = "", difficulty = "easy" } = req.body || {}
    const problem = await fetchOrGenerateCodingProblem({ query: String(query).trim(), difficulty })
    res.status(200).json({ success: true, problem })
  } catch (error) {
    next(error)
  }
}

export const getCourseStudentsForAssignment = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId)
    if (!course) raise(res, 404, "Course not found")
    if (course.mentor.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      raise(res, 403, "Only the course mentor can list enrolled students")
    }
    const enrollments = await Enrollment.find({ course: course._id, status: "active" })
      .populate("learner", "username fullName email avatar")
      .sort({ createdAt: -1 })
    res.status(200).json({
      success: true,
      students: enrollments.map((e) => e.learner).filter(Boolean),
    })
  } catch (error) {
    next(error)
  }
}

export const validateAssignmentTestCases = async (req, res, next) => {
  try {
    const {
      code = "",
      language = "python",
      testCases = [],
      mode = "stdio",
      timeLimitSeconds = 2,
      memoryLimitMb = 256,
    } = req.body

    if (!code.trim()) raise(res, 400, "Provide a reference solution to validate test cases")
    if (!Array.isArray(testCases) || testCases.length === 0) {
      raise(res, 400, "Add at least one test case before validating")
    }

    const cleaned = testCases
      .filter((tc) => tc && String(tc.expectedOutput ?? "").length > 0)
      .map((tc) => ({
        input: String(tc.input ?? ""),
        expectedOutput: String(tc.expectedOutput ?? ""),
        isSample: Boolean(tc.isSample),
      }))
    if (cleaned.length === 0) raise(res, 400, "Each test case needs an expected output")

    const outcome = await runTests(code, cleaned, {
      language,
      mode: mode === "function" ? "function" : "stdio",
      timeoutMs: Math.max(1, Math.min(15, Number(timeLimitSeconds) || 2)) * 1000,
      memLimitMb: Math.max(32, Math.min(1024, Number(memoryLimitMb) || 256)),
    })

    if (outcome.fatalError) {
      return res.status(200).json({
        success: true,
        allPassed: false,
        engine: outcome.engine,
        fatalError: outcome.fatalError,
        compileOutput: outcome.compileOutput || null,
        results: [],
      })
    }

    const results = (outcome.results || []).map((r, i) => ({
      index: i + 1,
      isSample: cleaned[i].isSample,
      input: cleaned[i].input,
      expectedOutput: cleaned[i].expectedOutput,
      actualOutput: r.actual ?? "",
      passed: Boolean(r.passed),
      verdict: r.verdict,
      error: r.error || null,
      runtime: r.runtime || null,
      memory: r.memory || null,
    }))
    const passedCount = results.filter((r) => r.passed).length

    res.status(200).json({
      success: true,
      engine: outcome.engine,
      allPassed: passedCount === results.length && results.length > 0,
      passedCount,
      totalCount: results.length,
      results,
    })
  } catch (error) {
    next(error)
  }
}

export const createAssignment = async (req, res, next) => {
  try {
    const {
      courseId,
      moduleId = null,
      topicTitle = "",
      assignedLearners = [],
      title,
      question = "",
      description = "",
      instructions = "",
      dueDate = null,
      maxMarks = 100,
      allowedFormats = ["notes"],
      allowMultipleFiles = true,
      codeConfig = {},
      isRequired = true,
    } = req.body

    if (!courseId || !title?.trim()) raise(res, 400, "Course and assignment title are required")
    const course = await Course.findById(courseId)
    if (!course) raise(res, 404, "Course not found")
    if (course.mentor.toString() !== req.user._id.toString()) {
      raise(res, 403, "Only the course mentor can create assignments")
    }

    const normalizedFormats = (Array.isArray(allowedFormats) ? allowedFormats : [allowedFormats])
      .map((f) => (f === "document" ? "notes" : f))
      .filter((f) => VALID_FORMATS.includes(f))
    if (normalizedFormats.length === 0) {
      raise(res, 400, "Select a valid assignment type: Notes, Video, or Code")
    }

    const isCode = normalizedFormats.includes("code")
    if (isCode) {
      if (!codeConfig?.problemStatement?.trim() && !description.trim() && !question.trim()) {
        raise(res, 400, "Problem statement is required for Code assignments")
      }
      if (!Array.isArray(codeConfig?.testCases) || codeConfig.testCases.length === 0) {
        raise(res, 400, "Add at least one sample or hidden test case for Code assignments")
      }
      if (!codeConfig?.testCasesValidated) {
        raise(res, 400, "Validate your test cases with a passing reference solution before publishing")
      }
    }

    // Validate assignedLearners belong to active enrollments in this course
    const enrollments = await Enrollment.find({ course: courseId, status: "active" }).select("learner")
    const enrolledIds = enrollments.map((e) => e.learner.toString())
    const safeTargets = Array.isArray(assignedLearners) && assignedLearners.length > 0
      ? assignedLearners.map(String).filter((id) => enrolledIds.includes(id))
      : []

    const supportedLangs = Array.isArray(codeConfig.supportedLanguages) && codeConfig.supportedLanguages.length
      ? codeConfig.supportedLanguages.filter((l) => CODING_LANGUAGES.includes(l))
      : CODING_LANGUAGES

    const starterCodes = supportedLangs.map((lang) => {
      const provided = (codeConfig.starterCodes || []).find((s) => s.language === lang)
      return { language: lang, code: provided?.code ?? DEFAULT_STARTERS_BY_LANG[lang] ?? "" }
    })

    const assignment = await Assignment.create({
      course: courseId,
      moduleId: moduleId || null,
      topicTitle: topicTitle.trim(),
      mentor: req.user._id,
      assignedLearners: safeTargets,
      title: title.trim(),
      question: question.trim(),
      description: description.trim(),
      instructions: instructions.trim(),
      dueDate: dueDate || null,
      maxMarks: Math.max(1, Number(maxMarks) || 100),
      allowedFormats: [...new Set(normalizedFormats)],
      allowMultipleFiles: Boolean(allowMultipleFiles),
      codeConfig: isCode
        ? {
            problemStatement: (codeConfig.problemStatement || description || question).trim(),
            inputFormat: (codeConfig.inputFormat || "").trim(),
            outputFormat: (codeConfig.outputFormat || "").trim(),
            constraints: Array.isArray(codeConfig.constraints) ? codeConfig.constraints.filter(Boolean) : [],
            examples: Array.isArray(codeConfig.examples) ? codeConfig.examples.filter((ex) => ex && (ex.input || ex.output)) : [],
            supportedLanguages: supportedLangs,
            starterCodes,
            testCases: codeConfig.testCases.map((tc) => ({
              input: String(tc.input ?? ""),
              expectedOutput: String(tc.expectedOutput ?? ""),
              isSample: Boolean(tc.isSample),
              explanation: String(tc.explanation ?? ""),
            })),
            mode: codeConfig.mode === "function" ? "function" : "stdio",
            timeLimitSeconds: Math.max(1, Math.min(15, Number(codeConfig.timeLimitSeconds) || 2)),
            memoryLimitMb: Math.max(32, Math.min(1024, Number(codeConfig.memoryLimitMb) || 256)),
            referenceSolution: String(codeConfig.referenceSolution || ""),
            referenceLanguage: String(codeConfig.referenceLanguage || "python"),
            testCasesValidated: Boolean(codeConfig.testCasesValidated),
          }
        : undefined,
      isRequired: Boolean(isRequired),
    })

    const recipients = safeTargets.length > 0 ? safeTargets : enrolledIds
    await Promise.all(
      recipients.map((lid) =>
        notify({
          user: lid,
          type: "assignment_created",
          title: `New assignment: ${assignment.title}`,
          message: `Added to ${course.title}${dueDate ? ` · Due ${new Date(dueDate).toLocaleDateString()}` : ""}.`,
          link: `/learner/assignments/${assignment._id}`,
          relatedCourse: courseId,
        })
      )
    )

    res.status(201).json({ success: true, assignment })
  } catch (error) {
    next(error)
  }
}

export const listMentorAssignments = async (req, res, next) => {
  try {
    const assignments = await Assignment.find({ mentor: req.user._id })
      .populate("course", "title category enrolledCount")
      .populate("assignedLearners", "username fullName avatar")
      .sort({ createdAt: -1 })

    const enriched = await Promise.all(
      assignments.map(async (a) => {
        const subs = await AssignmentSubmission.find({ assignment: a._id }).select("learner status")
        const uniqueLearners = new Set(subs.map((s) => s.learner.toString()))
        const evaluated = subs.filter((s) => ["approved", "rejected", "resubmission_required"].includes(s.status)).length
        return {
          ...a.toObject(),
          submissionsReceived: uniqueLearners.size,
          totalAttempts: subs.length,
          evaluatedCount: evaluated,
        }
      })
    )
    res.status(200).json({ success: true, assignments: enriched })
  } catch (error) {
    next(error)
  }
}

export const listLearnerAssignments = async (req, res, next) => {
  try {
    const enrollments = await Enrollment.find({
      learner: req.user._id,
      status: { $in: ["active", "completed"] },
    }).select("course")
    const courseIds = enrollments.map((e) => e.course)

    const assignments = await Assignment.find({
      course: { $in: courseIds },
      $or: [
        { assignedLearners: { $size: 0 } },
        { assignedLearners: req.user._id },
      ],
    })
      .populate("course", "title category")
      .populate("mentor", "username fullName avatar isVerified")
      .sort({ dueDate: 1, createdAt: -1 })

    const now = Date.now()
    const enriched = await Promise.all(
      assignments.map(async (a) => {
        const latest = await AssignmentSubmission.findOne({ assignment: a._id, learner: req.user._id }).sort({ createdAt: -1 })
        const obj = a.toObject()
        // Never expose reference solutions or hidden test cases to learners
        if (obj.codeConfig) {
          const allTc = obj.codeConfig.testCases || []
          obj.codeConfig.hiddenCount = allTc.filter((tc) => !tc.isSample).length
          obj.codeConfig.totalTestCount = allTc.length
          obj.codeConfig.testCases = allTc.filter((tc) => tc.isSample)
          delete obj.codeConfig.referenceSolution
        }
        // Hide legacy "assessment" entries from normal assignment list if empty/replaced
        obj.allowedFormats = (obj.allowedFormats || []).map((f) => (f === "document" ? "notes" : f)).filter((f) => VALID_FORMATS.includes(f))
        let derivedStatus = latest ? latest.status : "not_started"
        if (!latest && a.dueDate && new Date(a.dueDate).getTime() < now) derivedStatus = "overdue"
        return { ...obj, latestSubmission: latest, derivedStatus }
      })
    )

    res.status(200).json({ success: true, assignments: enriched.filter((a) => a.allowedFormats.length > 0) })
  } catch (error) {
    next(error)
  }
}

export const getAssignmentDetail = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id)
      .populate("course", "title category modules")
      .populate("mentor", "username fullName avatar isVerified")
      .populate("assignedLearners", "username fullName avatar")
    if (!assignment) raise(res, 404, "Assignment not found")

    const isMentor = assignment.mentor._id.toString() === req.user._id.toString()
    const enrollment = await Enrollment.findOne({ course: assignment.course._id, learner: req.user._id })
    if (!isMentor && !enrollment && req.user.role !== "admin") {
      raise(res, 403, "You are not authorized to view this assignment")
    }
    if (
      !isMentor &&
      req.user.role !== "admin" &&
      assignment.assignedLearners?.length > 0 &&
      !assignment.assignedLearners.some((l) => l._id.toString() === req.user._id.toString())
    ) {
      raise(res, 403, "This assignment is not assigned to you")
    }

    const obj = assignment.toObject()
    if (!isMentor && req.user.role !== "admin" && obj.codeConfig) {
      const allTc = obj.codeConfig.testCases || []
      obj.codeConfig.hiddenCount = allTc.filter((tc) => !tc.isSample).length
      obj.codeConfig.totalTestCount = allTc.length
      obj.codeConfig.testCases = allTc.filter((tc) => tc.isSample)
      delete obj.codeConfig.referenceSolution
    }
    obj.allowedFormats = (obj.allowedFormats || []).map((f) => (f === "document" ? "notes" : f))

    const subFilter = isMentor || req.user.role === "admin"
      ? { assignment: assignment._id }
      : { assignment: assignment._id, learner: req.user._id }
    const submissions = await AssignmentSubmission.find(subFilter)
      .populate("learner", "username fullName avatar")
      .populate("evaluatedBy", "username fullName")
      .sort({ createdAt: -1 })

    res.status(200).json({ success: true, assignment: obj, isMentor, submissions })
  } catch (error) {
    next(error)
  }
}

export const runAssignmentSample = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id)
    if (!assignment) raise(res, 404, "Assignment not found")
    const isMentor = assignment.mentor.toString() === req.user._id.toString()
    if (!isMentor && req.user.role !== "admin") {
      const enrollment = await Enrollment.findOne({ course: assignment.course, learner: req.user._id })
      if (!enrollment) raise(res, 403, "You must be enrolled in this course to run this assignment")
    }
    const { code = "", language = "javascript", customInput } = req.body
    const hasCustom = customInput !== undefined && customInput !== null && String(customInput).length > 0
    const allCases = assignment.codeConfig?.testCases || []
    const sampleOnly = allCases.filter((tc) => tc.isSample)
    // Fallback to a clear message if no sample cases exist and no custom input was given
    const samples = hasCustom
      ? [{ input: String(customInput), expectedOutput: "" }]
      : sampleOnly.map((tc) => ({ input: tc.input, expectedOutput: tc.expectedOutput }))

    if (!hasCustom && samples.length === 0) {
      return res.status(200).json({
        success: true,
        engine: "none",
        fatalError:
          allCases.length > 0
            ? "No sample test cases are visible for this problem. Provide custom stdin input or click 'Check All Tests' / 'Submit'."
            : "This assignment has no test cases configured yet. Ask your mentor to add and validate test cases.",
        compileOutput: null,
        isCustom: false,
        results: [],
      })
    }

    const outcome = await runTests(code, samples, {
      language,
      mode: assignment.codeConfig?.mode || "stdio",
      timeoutMs: (assignment.codeConfig?.timeLimitSeconds || 2) * 1000,
      memLimitMb: assignment.codeConfig?.memoryLimitMb || 256,
    })

    res.status(200).json({
      success: true,
      engine: outcome.engine,
      fatalError: outcome.fatalError || null,
      compileOutput: outcome.compileOutput || null,
      isCustom: hasCustom,
      results: (outcome.results || []).map((r, i) => ({
        index: i + 1,
        input: samples[i].input,
        expectedOutput: hasCustom ? null : samples[i].expectedOutput,
        actualOutput: r.actual ?? "",
        passed: hasCustom ? null : Boolean(r.passed),
        verdict: hasCustom ? (r.error ? r.verdict : "Executed") : r.verdict,
        error: r.error || null,
        runtime: r.runtime || null,
        memory: r.memory || null,
      })),
    })
  } catch (error) {
    next(error)
  }
}

// Runs ALL test cases (sample + hidden) so the learner sees their completion %
// before submitting — hidden test inputs/outputs are NEVER returned.
export const runAssignmentAll = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id)
    if (!assignment) raise(res, 404, "Assignment not found")
    const isMentor = assignment.mentor.toString() === req.user._id.toString()
    if (!isMentor && req.user.role !== "admin") {
      const enrollment = await Enrollment.findOne({ course: assignment.course, learner: req.user._id })
      if (!enrollment) raise(res, 403, "You must be enrolled in this course to run this assignment")
    }
    const { code = "", language = "javascript" } = req.body
    const allCases = assignment.codeConfig?.testCases || []
    if (allCases.length === 0) raise(res, 400, "No test cases configured")

    const outcome = await runTests(
      code,
      allCases.map((tc) => ({ input: tc.input, expectedOutput: tc.expectedOutput })),
      {
        language,
        mode: assignment.codeConfig?.mode || "stdio",
        timeoutMs: (assignment.codeConfig?.timeLimitSeconds || 2) * 1000,
        memLimitMb: assignment.codeConfig?.memoryLimitMb || 256,
      }
    )

    if (outcome.fatalError) {
      return res.status(200).json({
        success: true,
        engine: outcome.engine,
        fatalError: outcome.fatalError,
        compileOutput: outcome.compileOutput || null,
        passedCount: 0,
        failedCount: allCases.length,
        totalCount: allCases.length,
        completionPct: 0,
        sampleResults: [],
        hiddenPassed: 0,
        hiddenTotal: allCases.filter((tc) => !tc.isSample).length,
      })
    }

    const results = outcome.results || []
    const passedCount = results.filter((r) => r.passed).length
    const sampleResults = []
    let hiddenPassed = 0
    let hiddenTotal = 0
    allCases.forEach((tc, i) => {
      const r = results[i] || {}
      if (tc.isSample) {
        sampleResults.push({
          index: sampleResults.length + 1,
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          actualOutput: r.actual ?? "",
          passed: Boolean(r.passed),
          verdict: r.verdict,
          error: r.error || null,
          runtime: r.runtime || null,
          memory: r.memory || null,
        })
      } else {
        hiddenTotal += 1
        if (r.passed) hiddenPassed += 1
      }
    })

    res.status(200).json({
      success: true,
      engine: outcome.engine,
      overallVerdict: outcome.overallVerdict || (passedCount === allCases.length ? "Accepted" : "Wrong Answer"),
      passedCount,
      failedCount: allCases.length - passedCount,
      totalCount: allCases.length,
      completionPct: Math.round((passedCount / allCases.length) * 100),
      sampleResults,
      hiddenPassed,
      hiddenTotal,
    })
  } catch (error) {
    next(error)
  }
}

export const submitAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id)
    if (!assignment) raise(res, 404, "Assignment not found")

    const enrollment = await Enrollment.findOne({ course: assignment.course, learner: req.user._id })
    if (!enrollment) raise(res, 403, "You must be enrolled in this course to submit")

    let format = req.body.format || assignment.allowedFormats[0]
    if (format === "document") format = "notes"
    if (format === "assessment") {
      raise(res, 400, "Online Assessment assignments have been removed. Please submit Notes, Video, or Code.")
    }
    const allowedNormalized = (assignment.allowedFormats || []).map((f) => (f === "document" ? "notes" : f))
    if (!allowedNormalized.includes(format)) {
      raise(res, 400, `Submission format "${format}" is not allowed for this assignment`)
    }

    const prevCount = await AssignmentSubmission.countDocuments({ assignment: assignment._id, learner: req.user._id })

    const files = []
    if (Array.isArray(req.files) && req.files.length > 0) {
      for (const f of req.files) {
        const stored = await saveUploadedFile(f.buffer, f.originalname, f.mimetype, req.user._id)
        files.push({
          url: stored.url,
          originalName: f.originalname,
          mimeType: f.mimetype,
          fileSize: f.size,
          storage: stored.storage,
        })
      }
    }

    const code = req.body.code || ""
    const language = req.body.language || "javascript"
    const repoUrl = (req.body.repoUrl || "").trim()
    if (repoUrl && !isSafeHttpUrl(repoUrl)) {
      raise(res, 400, "Repository URL must be a valid http:// or https:// link")
    }

    let judgeVerdict = null
    let judgePassedCount = 0
    let judgeTotalCount = 0
    let judgeResults = []
    let autoScore = null
    let fatalError = null
    let judgeEngine = null

    if (format === "code") {
      if (!code.trim()) {
        raise(res, 400, "Write your solution code before submitting.")
      }
      const rawCases = assignment.codeConfig?.testCases || []
      if (rawCases.length === 0) {
        raise(res, 400, "This coding assignment has no test cases configured yet. Ask your mentor to update it.")
      }
      const allCases = rawCases.map((tc) => ({
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        isSample: tc.isSample,
      }))
      const outcome = await runTests(code, allCases, {
        language,
        mode: assignment.codeConfig?.mode || "stdio",
        timeoutMs: (assignment.codeConfig?.timeLimitSeconds || 2) * 1000,
        memLimitMb: assignment.codeConfig?.memoryLimitMb || 256,
      })
      judgeEngine = outcome.engine
      judgeTotalCount = allCases.length
      if (outcome.fatalError) {
        fatalError = outcome.fatalError
        judgeVerdict = outcome.compileOutput ? "Compilation Error" : "Runtime Error"
        judgePassedCount = 0
        autoScore = 0
      } else {
        judgeResults = (outcome.results || []).map((r, i) => ({
          isSample: allCases[i].isSample,
          passed: Boolean(r.passed),
          actualOutput: allCases[i].isSample ? r.actual : (r.passed ? "(correct)" : "(hidden)"),
          verdict: r.verdict || (r.passed ? "Accepted" : "Wrong Answer"),
          error: allCases[i].isSample ? (r.error || "") : "",
        }))
        judgePassedCount = judgeResults.filter((r) => r.passed).length
        judgeVerdict = outcome.overallVerdict || (judgePassedCount === judgeTotalCount ? "Accepted" : "Wrong Answer")
        autoScore = Math.round((judgePassedCount / judgeTotalCount) * assignment.maxMarks)
      }
    }

    const submission = await AssignmentSubmission.create({
      assignment: assignment._id,
      course: assignment.course,
      learner: req.user._id,
      attemptNumber: prevCount + 1,
      format,
      textNote: req.body.textNote || "",
      files,
      code,
      language,
      repoUrl,
      judgeVerdict,
      judgePassedCount,
      judgeTotalCount,
      judgeResults,
      autoScore,
      status: "submitted",
    })

    await notify({
      user: assignment.mentor,
      type: "assignment_submitted",
      title: `Assignment submitted: ${assignment.title}`,
      message: `${req.user.fullName || req.user.username} submitted attempt #${prevCount + 1} (${format}${judgeVerdict ? ` · ${judgeVerdict}` : ""}).`,
      link: `/mentor/assignments`,
      relatedCourse: assignment.course,
    })

    res.status(201).json({
      success: true,
      submission,
      judgeEngine,
      fatalError,
    })
  } catch (error) {
    next(error)
  }
}

export const evaluateSubmission = async (req, res, next) => {
  try {
    const { status, marksObtained, comments = "", suggestions = "", resubmissionInstructions = "" } = req.body
    if (!["under_review", "approved", "rejected", "resubmission_required"].includes(status)) {
      raise(res, 400, "Invalid evaluation status")
    }
    const submission = await AssignmentSubmission.findById(req.params.submissionId).populate("assignment")
    if (!submission) raise(res, 404, "Submission not found")
    if (submission.assignment.mentor.toString() !== req.user._id.toString()) {
      raise(res, 403, "Only the assignment mentor can evaluate this submission")
    }

    const safeMarks =
      marksObtained !== undefined && marksObtained !== "" && marksObtained !== null
        ? Math.max(0, Math.min(submission.assignment.maxMarks, Number(marksObtained)))
        : submission.marksObtained

    submission.status = status
    submission.marksObtained = safeMarks
    submission.mentorComments = comments.trim()
    submission.improvementSuggestions = suggestions.trim()
    submission.resubmissionInstructions = resubmissionInstructions.trim()
    submission.evaluatedAt = new Date()
    submission.evaluatedBy = req.user._id
    submission.evaluationHistory.push({
      marks: safeMarks,
      status,
      comments: comments.trim(),
      suggestions: suggestions.trim(),
      resubmissionInstructions: resubmissionInstructions.trim(),
      evaluatedBy: req.user._id,
      evaluatedAt: new Date(),
    })
    await submission.save()

    await notify({
      user: submission.learner,
      type: "assignment_evaluated",
      title: `Submission ${status.replace(/_/g, " ")}: ${submission.assignment.title}`,
      message: safeMarks !== null ? `Score: ${safeMarks}/${submission.assignment.maxMarks}. ${comments.trim()}` : comments.trim(),
      link: `/learner/assignments/${submission.assignment._id}`,
      relatedCourse: submission.course,
    })

    res.status(200).json({ success: true, submission })
  } catch (error) {
    next(error)
  }
}
