import Skill from "../models/Skill.js"
import User from "../models/User.js"
import Booking from "../models/Booking.js"
import PracticeTask from "../models/PracticeTask.js"
import PracticeSubmission from "../models/PracticeSubmission.js"
import { runTests } from "../utils/codeSandbox.js"
import { generateQuestions } from "../utils/aiQuestionGenerator.js"
import { saveUploadedFile } from "../config/storage.js"
import notify from "../utils/notify.js"
import { isSafeHttpUrl, escapeRegex } from "../utils/validators.js"

const raise = (res, status, message) => {
  res.status(status)
  throw new Error(message)
}

// ---------------------------------------------------------------------------
// @route   GET /api/practice/skills/:skillId/learners
// ---------------------------------------------------------------------------
export const getLearnersForSkill = async (req, res, next) => {
  try {
    const skill = await Skill.findById(req.params.skillId)
    if (!skill) raise(res, 404, "Skill not found")
    if (skill.user.toString() !== req.user._id.toString()) {
      raise(res, 403, "You can only assign tasks for skills you teach")
    }

    const safeTitle = escapeRegex(skill.title)
    const safeCategory = escapeRegex(skill.category)
    const learnWants = await Skill.find({
      type: "learn",
      user: { $ne: req.user._id },
      $or: [
        { title: new RegExp(`^${safeTitle}$`, "i") },
        { category: new RegExp(`^${safeCategory}$`, "i") },
      ],
    }).populate("user", "username avatar")

    const seen = new Set()
    const learners = []
    for (const w of learnWants) {
      const u = w.user
      if (!u || seen.has(u._id.toString())) continue
      seen.add(u._id.toString())
      learners.push({ id: u._id, username: u.username, avatar: u.avatar })
    }

    res.status(200).json({ success: true, learners })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/practice/ai/suggest-questions
// @desc    Mentor gives a topic + level, gets back AI-drafted coding
//          problems to review and pick from before assigning one. Every
//          candidate has already had its own reference solution run through
//          the real sandbox against its own test cases - only problems that
//          are actually solvable and internally consistent are returned.
// @access  Private (any mentor)
// ---------------------------------------------------------------------------
export const suggestAIQuestions = async (req, res, next) => {
  try {
    const { topic, level, count } = req.body
    if (!topic || !topic.trim()) raise(res, 400, "A topic is required (e.g. 'arrays', 'recursion', 'graphs')")
    if (!["beginner", "intermediate", "advanced"].includes(level)) {
      raise(res, 400, "level must be 'beginner', 'intermediate', or 'advanced'")
    }
    const requestedCount = Math.min(Math.max(Number(count) || 3, 1), 5) // 1-5, default 3

    const questions = await generateQuestions(topic.trim(), level, requestedCount)
    res.status(200).json({ success: true, questions })
  } catch (error) {
    if (error.status) res.status(error.status)
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/practice/tasks
// @desc    Mentor creates / assigns a practice task (judge-enhanced)
// ---------------------------------------------------------------------------
export const createTask = async (req, res, next) => {
  try {
    const {
      bookingId,
      skillId: rawSkillId,
      learnerId: rawLearnerId,
      title,
      instructions,
      taskType,
      difficulty,
      tags,
      level,
      starterCode,
      starterCodes,
      testCases,
      supportedLanguages,
      timeLimit,
      memoryLimit,
      totalMarks,
      constraints,
      inputFormat,
      outputFormat,
      hints,
      editorial,
      dueDate,
      source,
    } = req.body

    let skillId = rawSkillId
    let learnerId = rawLearnerId
    let booking = null

    if (bookingId) {
      booking = await Booking.findById(bookingId)
      if (!booking) raise(res, 404, "Booking not found")
      if (booking.mentor.toString() !== req.user._id.toString()) {
        raise(res, 403, "You can only assign practice from your own sessions")
      }
      if (!["confirmed", "completed"].includes(booking.status)) {
        raise(res, 400, "You can only assign practice from a confirmed or completed session")
      }
      skillId = booking.skill.toString()
      learnerId = booking.learner.toString()
    }

    if (!skillId || !learnerId || !title?.trim() || !instructions?.trim() || !taskType) {
      raise(res, 400, "skillId, learnerId, title, instructions, and taskType are required")
    }
    if (!["code", "submission"].includes(taskType)) {
      raise(res, 400, "taskType must be 'code' or 'submission'")
    }

    const skill = await Skill.findById(skillId)
    if (!skill) raise(res, 404, "Skill not found")
    if (skill.user.toString() !== req.user._id.toString()) {
      raise(res, 403, "You can only assign tasks for skills you teach")
    }
    if (skill.type !== "teach") raise(res, 400, "Tasks can only be assigned from a 'teach' skill")

    const learner = await User.findById(learnerId)
    if (!learner) raise(res, 404, "Learner not found")
    if (learner._id.toString() === req.user._id.toString()) {
      raise(res, 400, "You can't assign a task to yourself")
    }

    if (taskType === "code") {
      if (!Array.isArray(testCases) || testCases.length === 0) {
        raise(res, 400, "Code tasks need at least one test case")
      }
      if (!testCases.some((tc) => tc.isSample)) {
        raise(res, 400, "At least one test case must be marked as a visible sample")
      }
    }

    const task = await PracticeTask.create({
      mentor:    req.user._id,
      learner:   learner._id,
      skill:     skill._id,
      booking:   booking?._id || null,
      title:     title.trim(),
      instructions: instructions.trim(),
      taskType,
      source: source === "ai" ? "ai" : "manual",
      difficulty: difficulty || "easy",
      tags:       Array.isArray(tags) ? tags.filter(Boolean) : [],
      level:      level || "beginner",
      starterCode: taskType === "code" ? (starterCode || "") : "",
      starterCodes: taskType === "code" && Array.isArray(starterCodes) ? starterCodes : [],
      testCases:  taskType === "code" ? testCases : [],
      supportedLanguages: Array.isArray(supportedLanguages) && supportedLanguages.length
        ? supportedLanguages
        : ["javascript", "python", "cpp", "java"],
      timeLimit:    timeLimit   ? Number(timeLimit)   : 2,
      memoryLimit:  memoryLimit ? Number(memoryLimit) : 256,
      totalMarks:   totalMarks  ? Number(totalMarks)  : 100,
      constraints:  constraints  || "",
      inputFormat:  inputFormat  || "",
      outputFormat: outputFormat || "",
      hints:        Array.isArray(hints) ? hints.filter(Boolean) : [],
      editorial:    editorial || "",
      dueDate:      dueDate || null,
    })

    await notify({
      user:    learner._id,
      type:    "task_assigned",
      title:   "New practice task assigned",
      message: `${req.user.username} assigned you "${title.trim()}" for ${skill.title}.`,
      link:    "/learn",
      relatedTask: task._id,
    })

    res.status(201).json({ success: true, task })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   PUT /api/practice/tasks/:id
// @desc    Mentor edits an existing task
// ---------------------------------------------------------------------------
export const updateTask = async (req, res, next) => {
  try {
    const task = await PracticeTask.findById(req.params.id)
    if (!task) raise(res, 404, "Task not found")
    if (task.mentor.toString() !== req.user._id.toString()) {
      raise(res, 403, "Only the task's mentor can edit it")
    }

    if (task.taskType === "code" && req.body.testCases !== undefined) {
      if (!Array.isArray(req.body.testCases) || req.body.testCases.length === 0) {
        raise(res, 400, "Code tasks need at least one test case")
      }
      if (!req.body.testCases.some((tc) => tc.isSample)) {
        raise(res, 400, "At least one test case must be marked as a visible sample")
      }
    }

    const allowed = [
      "title","instructions","difficulty","tags","level",
      "starterCode","starterCodes","testCases","supportedLanguages",
      "timeLimit","memoryLimit","totalMarks","constraints",
      "inputFormat","outputFormat","hints","editorial","dueDate",
    ]
    for (const k of allowed) {
      if (req.body[k] !== undefined) task[k] = req.body[k]
    }
    await task.save()
    res.status(200).json({ success: true, task })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/practice/tasks/mentor
// ---------------------------------------------------------------------------
export const getMentorTasks = async (req, res, next) => {
  try {
    const tasks = await PracticeTask.find({ mentor: req.user._id })
      .populate("learner", "username avatar")
      .populate("skill", "title category")
      .sort({ createdAt: -1 })

    const withSubs = await Promise.all(
      tasks.map(async (task) => {
        const latestSubmission = await PracticeSubmission.findOne({ task: task._id }).sort({ createdAt: -1 })
        return { ...task.toObject(), latestSubmission }
      })
    )

    res.status(200).json({ success: true, tasks: withSubs })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/practice/tasks/learner
// @desc    Tasks for the learner — sample test cases only, hidden stripped
// ---------------------------------------------------------------------------
export const getLearnerTasks = async (req, res, next) => {
  try {
    const tasks = await PracticeTask.find({ learner: req.user._id })
      .populate("mentor", "username avatar")
      .populate("skill", "title category")
      .sort({ createdAt: -1 })

    const withSubs = await Promise.all(
      tasks.map(async (task) => {
        const latestSubmission = await PracticeSubmission.findOne({ task: task._id }).sort({ createdAt: -1 })
        // Learner only sees sample test cases
        const safeTestCases = task.testCases
          .filter((tc) => tc.isSample)
          .map((tc) => ({
            _id: tc._id,
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            isSample: true,
            explanation: tc.explanation || "",
          }))
        return { ...task.toObject(), testCases: safeTestCases, latestSubmission }
      })
    )

    res.status(200).json({ success: true, tasks: withSubs })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/practice/progress/learner
// ---------------------------------------------------------------------------
export const getLearnerProgress = async (req, res, next) => {
  try {
    const [tasks, bookings] = await Promise.all([
      PracticeTask.find({ learner: req.user._id }).populate("skill", "title category"),
      Booking.find({
        learner: req.user._id,
        status: { $in: ["confirmed", "completed"] },
      }).populate("skill", "title category durationWeeks daysPerWeek totalClasses"),
    ])

    const bySkill = {}
    const ensureEntry = (skill) => {
      const key = skill?._id?.toString() || "unknown"
      if (!bySkill[key]) {
        const classesRequired =
          skill?.totalClasses ||
          (skill?.durationWeeks && skill?.daysPerWeek
            ? skill.durationWeeks * skill.daysPerWeek
            : null)
        bySkill[key] = {
          skillId: key,
          skillTitle: skill?.title || "Unknown skill",
          category: skill?.category || "",
          total: 0, assigned: 0, submitted: 0, approved: 0, changesRequested: 0,
          classesRequired,
          classesCompleted: 0,
          classesScheduled: 0,
        }
      }
      return bySkill[key]
    }

    for (const task of tasks) {
      const entry = ensureEntry(task.skill)
      entry.total += 1
      if (task.status === "assigned")           entry.assigned += 1
      if (task.status === "submitted")          entry.submitted += 1
      if (task.status === "approved")           entry.approved += 1
      if (task.status === "changes_requested")  entry.changesRequested += 1
    }

    for (const booking of bookings) {
      const entry = ensureEntry(booking.skill)
      if (booking.status === "completed") entry.classesCompleted += 1
      else entry.classesScheduled += 1
    }

    const progress = Object.values(bySkill).map((s) => ({
      ...s,
      completionPercent: s.total > 0 ? Math.round((s.approved / s.total) * 100) : 0,
      classProgressPercent:
        s.classesRequired && s.classesRequired > 0
          ? Math.min(100, Math.round((s.classesCompleted / s.classesRequired) * 100))
          : null,
    }))

    res.status(200).json({ success: true, progress })
  } catch (error) {
    next(error)
  }
}

// ── Shared helper ────────────────────────────────────────────────────────────
const loadTaskForParticipant = async (req, res) => {
  const task = await PracticeTask.findById(req.params.id)
  if (!task) { res.status(404); throw new Error("Task not found") }
  const uid = req.user._id.toString()
  const isMentor  = task.mentor.toString() === uid
  const isLearner = task.learner.toString() === uid
  if (!isMentor && !isLearner) { res.status(403); throw new Error("You don't have access to this task") }
  return { task, isMentor, isLearner }
}

// ---------------------------------------------------------------------------
// @route   POST /api/practice/tasks/:id/run-sample
// @desc    Learner "Run" button — executes against visible sample cases only.
//          Passes language through to Judge0 / sandbox.
// ---------------------------------------------------------------------------
export const runSampleForTask = async (req, res, next) => {
  try {
    const { task, isLearner } = await loadTaskForParticipant(req, res)
    if (!isLearner) raise(res, 403, "Only the assigned learner can run this task")
    if (task.taskType !== "code") raise(res, 400, "This task isn't a code task")

    const { code, language = "javascript", customInput } = req.body
    const supported = task.supportedLanguages?.length
      ? task.supportedLanguages
      : ["javascript", "python", "cpp", "java"]
    if (!supported.includes(language)) {
      raise(res, 400, `Language "${language}" is not allowed for this task`)
    }

    const samples = customInput
      // If the learner provided a custom input, run just that
      ? [{ input: customInput, expectedOutput: "" }]
      : task.testCases
          .filter((tc) => tc.isSample)
          .map((tc) => ({ input: tc.input, expectedOutput: tc.expectedOutput }))

    const outcome = await runTests(code, samples, {
      timeoutMs:  task.timeLimit ? task.timeLimit * 1000 : 3000,
      language,
      memLimitMb: task.memoryLimit || 256,
    })

    res.status(200).json({ success: true, ...outcome })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/practice/tasks/:id/submit
// @desc    Learner submits — runs ALL test cases (sample + hidden) through
//          Judge0, computes verdict and score, stores submission.
// ---------------------------------------------------------------------------
export const submitTask = async (req, res, next) => {
  try {
    const { task, isLearner } = await loadTaskForParticipant(req, res)
    if (!isLearner) raise(res, 403, "Only the assigned learner can submit this task")
    if (task.status === "approved") raise(res, 400, "This task has already been approved")

    let submissionDoc

    if (task.taskType === "code") {
      const { code, language = "javascript" } = req.body
      if (!code || !code.trim()) raise(res, 400, "Code is required")
      const supported = task.supportedLanguages?.length
        ? task.supportedLanguages
        : ["javascript", "python", "cpp", "java"]
      if (!supported.includes(language)) {
        raise(res, 400, `Language "${language}" is not allowed for this task`)
      }

      // Count previous attempts for this learner on this task
      const prevCount = await PracticeSubmission.countDocuments({ task: task._id, learner: req.user._id })

      const allCases = task.testCases.map((tc) => ({
        input:          tc.input,
        expectedOutput: tc.expectedOutput,
        isSample:       tc.isSample,
      }))

      const outcome = await runTests(code, allCases, {
        timeoutMs:  task.timeLimit ? task.timeLimit * 1000 : 5000,
        language,
        memLimitMb: task.memoryLimit || 256,
      })

      let testResults = []
      let score = 0
      let allPassed = false
      let verdict = "Internal Error"
      let maxRuntime = null
      let maxMemory = null
      let passedCount = 0
      const totalCount = allCases.length

      if (outcome.fatalError) {
        verdict = outcome.compileOutput ? "Compilation Error" : "Runtime Error"
        testResults = allCases.map((tc) => ({
          isSample:       tc.isSample,
          passed:         false,
          input:          tc.isSample ? tc.input : null,
          expectedOutput: tc.isSample ? tc.expectedOutput : null,
          actualOutput:   null,
          compileOutput:  outcome.compileOutput || null,
          verdict,
          error:          outcome.fatalError,
        }))
      } else {
        testResults = (outcome.results || []).map((r, i) => {
          if (r.runtime && (maxRuntime === null || r.runtime > maxRuntime)) maxRuntime = r.runtime
          if (r.memory  && (maxMemory  === null || r.memory  > maxMemory))  maxMemory  = r.memory
          return {
            isSample:       allCases[i].isSample,
            passed:         r.passed,
            input:          allCases[i].isSample ? allCases[i].input : null,
            expectedOutput: allCases[i].isSample ? allCases[i].expectedOutput : null,
            actualOutput:   allCases[i].isSample ? r.actual : (r.passed ? "(correct)" : null),
            compileOutput:  r.compileOutput || null,
            stderr:         r.error || null,
            runtime:        r.runtime || null,
            memory:         r.memory  || null,
            verdict:        r.verdict || (r.passed ? "Accepted" : "Wrong Answer"),
            error:          r.error || null,
          }
        })
        passedCount = testResults.filter((r) => r.passed).length
        allPassed   = passedCount === totalCount
        score = totalCount > 0 ? Math.round((passedCount / totalCount) * (task.totalMarks || 100)) : 0
        verdict = outcome.overallVerdict || (allPassed ? "Accepted" : "Wrong Answer")
      }

      submissionDoc = await PracticeSubmission.create({
        task:          task._id,
        learner:       req.user._id,
        code,
        language,
        testResults,
        score,
        allPassed,
        verdict,
        passedCount,
        totalCount,
        runtime:       maxRuntime,
        memory:        maxMemory,
        attemptNumber: prevCount + 1,
        mentorDecision: "pending",
      })

      task.status = "submitted"
      await task.save()
    } else {
      const { proofUrl } = req.body
      if (!proofUrl || !proofUrl.trim()) raise(res, 400, "A proof URL is required")
      if (!isSafeHttpUrl(proofUrl, { allowRelativeUploads: true })) {
        raise(res, 400, "Proof URL must be a valid http:// or https:// link")
      }

      submissionDoc = await PracticeSubmission.create({
        task:    task._id,
        learner: req.user._id,
        proofUrl: proofUrl.trim(),
        mentorDecision: "pending",
      })

      task.status = "submitted"
      await task.save()
    }

    await notify({
      user:    task.mentor,
      type:    "task_submitted",
      title:   "New practice submission",
      message: `${req.user.username} submitted "${task.title}" for review.`,
      link:    "/teach",
      relatedTask: task._id,
    })

    res.status(201).json({ success: true, submission: submissionDoc })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/practice/tasks/:id/submit-file
// ---------------------------------------------------------------------------
export const submitTaskWithFile = async (req, res, next) => {
  try {
    const { task, isLearner } = await loadTaskForParticipant(req, res)
    if (!isLearner) raise(res, 403, "Only the assigned learner can submit this task")
    if (task.taskType !== "submission") {
      raise(res, 400, "File uploads are only for non-technical submission tasks")
    }
    if (!req.file) raise(res, 400, "A file is required")

    const { url: proofUrl } = await saveUploadedFile(
      req.file.buffer, req.file.originalname, req.file.mimetype, req.user._id
    )

    const submissionDoc = await PracticeSubmission.create({
      task:    task._id,
      learner: req.user._id,
      proofUrl,
      mentorDecision: "pending",
    })

    task.status = "submitted"
    await task.save()

    await notify({
      user:    task.mentor,
      type:    "task_submitted",
      title:   "New practice submission",
      message: `${req.user.username} submitted "${task.title}" for review.`,
      link:    "/teach",
      relatedTask: task._id,
    })

    res.status(201).json({ success: true, submission: submissionDoc })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/practice/tasks/:id/submissions
// @desc    Full submission history for a task (learner sees own; mentor sees all)
// ---------------------------------------------------------------------------
export const getSubmissionHistory = async (req, res, next) => {
  try {
    const { task, isMentor, isLearner } = await loadTaskForParticipant(req, res)

    const query = { task: task._id }
    if (isLearner && !isMentor) query.learner = req.user._id

    const submissions = await PracticeSubmission.find(query)
      .populate("learner", "username avatar")
      .sort({ createdAt: -1 })
      .limit(50)

    // Strip hidden test case outputs for learner
    const safe = submissions.map((s) => {
      const obj = s.toObject()
      if (isLearner && !isMentor) {
        obj.testResults = (obj.testResults || []).map((r) => ({
          ...r,
          input:          r.isSample ? r.input : null,
          expectedOutput: r.isSample ? r.expectedOutput : null,
          actualOutput:   r.isSample ? r.actualOutput : (r.passed ? "(correct)" : null),
        }))
      }
      return obj
    })

    res.status(200).json({ success: true, submissions: safe })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   GET /api/practice/tasks/:id/analytics
// @desc    Submission stats for a task (mentor only)
// ---------------------------------------------------------------------------
export const getTaskAnalytics = async (req, res, next) => {
  try {
    const { task, isMentor } = await loadTaskForParticipant(req, res)
    if (!isMentor) raise(res, 403, "Only the mentor can view analytics")

    const submissions = await PracticeSubmission.find({ task: task._id })
      .populate("learner", "username avatar")

    const totalAttempts  = submissions.length
    const acceptedCount  = submissions.filter((s) => s.verdict === "Accepted").length
    const acceptanceRate = totalAttempts > 0 ? Math.round((acceptedCount / totalAttempts) * 100) : 0

    const runtimes = submissions.filter((s) => s.runtime != null).map((s) => s.runtime)
    const avgRuntime  = runtimes.length ? Math.round(runtimes.reduce((a,b)=>a+b,0)/runtimes.length) : null
    const bestRuntime = runtimes.length ? Math.min(...runtimes) : null

    const memories = submissions.filter((s) => s.memory != null).map((s) => s.memory)
    const avgMemory  = memories.length ? Math.round(memories.reduce((a,b)=>a+b,0)/memories.length) : null
    const bestMemory = memories.length ? Math.min(...memories) : null

    // Leaderboard: best score per learner, sorted by score desc then runtime asc
    const byLearner = {}
    for (const s of submissions) {
      const lid = s.learner?._id?.toString()
      if (!lid) continue
      if (!byLearner[lid] || (s.score || 0) > (byLearner[lid].score || 0)) {
        byLearner[lid] = s
      }
    }
    const leaderboard = Object.values(byLearner)
      .sort((a,b) => (b.score||0) - (a.score||0) || (a.runtime||Infinity) - (b.runtime||Infinity))
      .slice(0, 20)
      .map((s, i) => ({
        rank:     i + 1,
        learner:  s.learner,
        score:    s.score,
        verdict:  s.verdict,
        runtime:  s.runtime,
        memory:   s.memory,
        language: s.language,
        submittedAt: s.createdAt,
      }))

    res.status(200).json({
      success: true,
      analytics: {
        totalAttempts,
        acceptedCount,
        acceptanceRate,
        avgRuntime,
        bestRuntime,
        avgMemory,
        bestMemory,
        leaderboard,
      },
    })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// @route   POST /api/practice/submissions/:id/review
// ---------------------------------------------------------------------------
export const reviewSubmission = async (req, res, next) => {
  try {
    const { decision, feedback } = req.body
    if (!["approved", "changes_requested"].includes(decision)) {
      raise(res, 400, "decision must be 'approved' or 'changes_requested'")
    }

    const submission = await PracticeSubmission.findById(req.params.id)
    if (!submission) raise(res, 404, "Submission not found")

    const task = await PracticeTask.findById(submission.task)
    if (!task) raise(res, 404, "Task not found")
    if (task.mentor.toString() !== req.user._id.toString()) {
      raise(res, 403, "Only the mentor who assigned this task can review it")
    }

    submission.mentorDecision = decision
    submission.mentorFeedback = (feedback || "").trim()
    await submission.save()

    task.status = decision
    await task.save()

    await notify({
      user:    task.learner,
      type:    "task_reviewed",
      title:   decision === "approved" ? "Practice task approved" : "Changes requested",
      message: `${req.user.username} ${decision === "approved" ? "approved" : "requested changes on"} your submission for "${task.title}".${submission.mentorFeedback ? ` "${submission.mentorFeedback}"` : ""}`,
      link:    "/learn",
      relatedTask: task._id,
    })

    res.status(200).json({ success: true, submission })
  } catch (error) {
    next(error)
  }
}
