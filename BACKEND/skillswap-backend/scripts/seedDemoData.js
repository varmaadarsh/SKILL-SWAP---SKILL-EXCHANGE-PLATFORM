import "dotenv/config"
import mongoose from "mongoose"
import connectDB from "../config/db.js"
import User from "../models/User.js"
import Skill from "../models/Skill.js"
import Course from "../models/Course.js"
import Booking from "../models/Booking.js"
import Enrollment from "../models/Enrollment.js"
import LiveClass from "../models/LiveClass.js"
import Attendance from "../models/Attendance.js"
import Assignment from "../models/Assignment.js"
import AssignmentSubmission from "../models/AssignmentSubmission.js"
import Material from "../models/Material.js"
import Conversation from "../models/Conversation.js"
import Message from "../models/Message.js"
import Certificate from "../models/Certificate.js"
import Review from "../models/Review.js"
import Notification from "../models/Notification.js"
import { fetchOrGenerateCodingProblem } from "../utils/assignmentProblemBank.js"

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || "SkillSwapDemo123!"

async function upsertUser(spec) {
  let u = await User.findOne({ email: spec.email }).select("+password")
  if (!u) {
    u = await User.create({
      ...spec,
      password: DEMO_PASSWORD,
      accountStatus: "active",
      acceptedTermsAt: new Date(),
    })
  } else {
    Object.assign(u, spec)
    u.password = DEMO_PASSWORD
    u.accountStatus = "active"
    await u.save()
  }
  return u
}

async function upsertSkill(user, spec) {
  let s = await Skill.findOne({ user: user._id, title: spec.title, type: "teach" })
  if (!s) {
    s = await Skill.create({ user: user._id, type: "teach", ...spec })
  } else {
    Object.assign(s, spec)
    await s.save()
  }
  return s
}

async function upsertCourse(mentor, skill, spec) {
  let c = await Course.findOne({ mentor: mentor._id, title: spec.title })
  if (!c) {
    c = await Course.create({ mentor: mentor._id, skill: skill._id, ...spec })
  } else {
    Object.assign(c, { ...spec, skill: skill._id })
    await c.save()
  }
  return c
}

async function upsertEnrollment(course, learner, mentor, spec) {
  let e = await Enrollment.findOne({ course: course._id, learner: learner._id })
  if (!e) {
    e = await Enrollment.create({ course: course._id, learner: learner._id, mentor: mentor._id, ...spec })
  } else {
    Object.assign(e, spec)
    await e.save()
  }
  return e
}

async function upsertAssignment(course, mentor, spec) {
  let a = await Assignment.findOne({ course: course._id, title: spec.title })
  if (!a) {
    a = await Assignment.create({ course: course._id, mentor: mentor._id, ...spec })
  } else {
    Object.assign(a, spec)
    await a.save()
  }
  return a
}

async function upsertMaterial(course, mentor, spec) {
  let m = await Material.findOne({ course: course._id, title: spec.title })
  if (!m) {
    m = await Material.create({ course: course._id, uploadedBy: mentor._id, ...spec })
  }
  return m
}

async function run() {
  await connectDB()
  if (mongoose.connection.readyState !== 1) {
    console.error("Cannot seed demo data — MongoDB is not connected.")
    process.exit(1)
  }

  console.log("Seeding 2 verified mentors and 3 learners with full demo data...")

  // ── 1. Users (2 Mentors + 3 Learners) ──
  const mentorAarav = await upsertUser({
    username: "aarav_mentor",
    fullName: "Aarav Sharma",
    email: "aarav.mentor@skillswap.local",
    role: "mentor",
    isVerified: true,
    bio: "Senior Python & Algorithms engineer helping learners master clean problem solving.",
    location: "Bengaluru, India",
    education: "B.Tech Computer Science",
    experience: "6 years backend & competitive programming mentorship",
    teachingInterests: "Python, Data Structures, Algorithms, System Design",
    knownSkills: ["Python", "Data Structures & Algorithms", "SQL"],
  })

  const mentorPriya = await upsertUser({
    username: "priya_mentor",
    fullName: "Priya Nair",
    email: "priya.mentor@skillswap.local",
    role: "mentor",
    isVerified: true,
    bio: "Java backend architect & product designer passionate about peer learning.",
    location: "Mumbai, India",
    education: "M.Tech Software Engineering",
    experience: "7 years Java microservices & UI/UX mentorship",
    teachingInterests: "Java, Spring Boot, UI/UX Design",
    knownSkills: ["Java", "UI/UX Design", "System Design"],
  })

  const learnerRohan = await upsertUser({
    username: "rohan_learner",
    fullName: "Rohan Verma",
    email: "rohan.learner@skillswap.local",
    role: "learner",
    isVerified: true,
    bio: "CS undergraduate building strong Python, Java, and DSA fundamentals.",
    location: "Pune, India",
    knownSkills: ["HTML/CSS", "Figma"],
    wantedSkillNames: ["Python", "Java"],
    learningInterests: ["Backend Development", "Algorithms"],
  })

  const learnerMeera = await upsertUser({
    username: "meera_learner",
    fullName: "Meera Iyer",
    email: "meera.learner@skillswap.local",
    role: "learner",
    isVerified: true,
    bio: "Frontend developer swapping UI/UX expertise to sharpen DSA skills.",
    location: "Chennai, India",
    knownSkills: ["UI/UX Design", "React.js"],
    wantedSkillNames: ["Data Structures & Algorithms", "Python"],
    learningInterests: ["Algorithms", "Python"],
  })

  const learnerKabir = await upsertUser({
    username: "kabir_learner",
    fullName: "Kabir Patel",
    email: "kabir.learner@skillswap.local",
    role: "learner",
    isVerified: true,
    bio: "Aspiring backend developer learning Java OOP & clean architecture.",
    location: "Ahmedabad, India",
    knownSkills: ["Git", "JavaScript"],
    wantedSkillNames: ["Java"],
    learningInterests: ["Java", "OOP"],
  })

  // ── 2. Skills (Verified + 1 Pending for Admin Queue) ──
  const skillPython = await upsertSkill(mentorAarav, {
    title: "Python",
    category: "Programming",
    level: "advanced",
    description: "Core Python, automation scripting, data processing, and algorithmic coding.",
    skillType: "technical",
    verificationStatus: "verified",
    verifiedLevel: "advanced",
    approvalState: "approved",
    verificationSubmittedAt: new Date(Date.now() - 20 * 86400000),
    codeTest: { lastScore: 95, lastLevel: "advanced", lastPassed: true },
    aiAnalysis: {
      status: "verification_successful",
      holderName: "Aarav Sharma",
      certificateTitle: "Certified Python Professional",
      issuingOrganization: "Python Institute",
      relevantSkill: "Python",
      confidence: 92,
      summary: "Consistent holder name, valid certificate date, and strong assessment score.",
    },
  })

  const skillDsa = await upsertSkill(mentorAarav, {
    title: "Data Structures & Algorithms",
    category: "Programming",
    level: "advanced",
    description: "Arrays, hash maps, trees, graphs, and interview-style problem solving.",
    skillType: "technical",
    verificationStatus: "verified",
    verifiedLevel: "advanced",
    approvalState: "approved",
    verificationSubmittedAt: new Date(Date.now() - 18 * 86400000),
    codeTest: { lastScore: 90, lastLevel: "advanced", lastPassed: true },
  })

  const skillJava = await upsertSkill(mentorPriya, {
    title: "Java",
    category: "Programming",
    level: "advanced",
    description: "Java fundamentals, OOP design, collections, exceptions, and project structure.",
    skillType: "technical",
    verificationStatus: "verified",
    verifiedLevel: "advanced",
    approvalState: "approved",
    verificationSubmittedAt: new Date(Date.now() - 25 * 86400000),
    codeTest: { lastScore: 92, lastLevel: "advanced", lastPassed: true },
  })

  await upsertSkill(mentorPriya, {
    title: "UI/UX Design",
    category: "Design",
    level: "intermediate",
    description: "Wireframing, Figma design systems, accessibility, and interactive prototyping.",
    skillType: "non-technical",
    verificationStatus: "pending",
    approvalState: "pending",
    verificationSubmittedAt: new Date(Date.now() - 2 * 86400000),
    aiAnalysis: {
      status: "manual_review_required",
      holderName: "Priya Nair",
      certificateTitle: "Google UX Design Certificate",
      issuingOrganization: "Coursera",
      relevantSkill: "UI/UX Design",
      confidence: 81,
      summary: "Certificate readable; queued for final human admin sign-off.",
    },
  })

  // ── 3. Published Courses with Roadmaps ──
  const coursePython = await upsertCourse(mentorAarav, skillPython, {
    title: "Python Problem Solving & Automation",
    shortDescription: "Master Python syntax, stdin/stdout problem solving, and real scripting workflows.",
    description: "Hands-on mentorship covering Python fundamentals, lists/dicts, file I/O, and LeetCode-style problem solving with live code reviews.",
    category: "Programming",
    level: "beginner",
    prerequisites: ["Basic computer literacy"],
    objectives: ["Write idiomatic Python 3", "Solve stdin/stdout coding problems", "Automate everyday tasks"],
    outcomes: ["Build CLI utilities", "Pass beginner/intermediate coding challenges"],
    skillsGained: ["Python 3", "Problem Solving", "Scripting"],
    learningModel: "both",
    exchangeExpectation: "Open to swapping for UI/UX Design or Frontend React mentoring.",
    durationWeeks: 4,
    plannedLiveClasses: 8,
    classDurationMinutes: 60,
    expectedSchedule: "Tue & Thu · 7:00 PM IST",
    status: "published",
    publishedAt: new Date(Date.now() - 15 * 86400000),
    enrolledCount: 2,
    averageRating: 4.9,
    ratingCount: 1,
    modules: [
      {
        title: "Python Fundamentals",
        description: "Variables, loops, conditions, and reading stdin cleanly.",
        learningOutcomes: ["Handle input/output confidently"],
        plannedClasses: 2,
        estimatedDurationMinutes: 60,
        durationDays: 7,
        order: 0,
        topics: [
          { title: "Data Types & Control Flow", durationMinutes: 45, order: 0 },
          { title: "Loops & List Comprehensions", durationMinutes: 60, order: 1 },
        ],
      },
      {
        title: "Functions, Data Structures & Practice",
        description: "Dictionaries, sets, clean functions, and algorithmic thinking.",
        learningOutcomes: ["Decompose coding problems cleanly"],
        plannedClasses: 2,
        estimatedDurationMinutes: 75,
        durationDays: 10,
        order: 1,
        topics: [
          { title: "Functions & Complexity Basics", durationMinutes: 60, order: 0 },
          { title: "Live Coding Problem Clinic", durationMinutes: 60, order: 1 },
        ],
      },
    ],
  })

  const courseDsa = await upsertCourse(mentorAarav, skillDsa, {
    title: "Data Structures & Algorithms Bootcamp",
    shortDescription: "Hash maps, two pointers, recursion, and interview-ready coding habits.",
    description: "Structured 1:1 DSA coaching with sandboxed coding assignments, time-complexity analysis, and live debugging sessions.",
    category: "Programming",
    level: "intermediate",
    prerequisites: ["Comfort with loops and arrays in any language"],
    objectives: ["Apply hash maps & two-pointer patterns", "Analyze Big-O time & space"],
    outcomes: ["Confidently solve medium LeetCode-style problems"],
    skillsGained: ["DSA", "Big-O Analysis", "Problem Solving"],
    learningModel: "mutual",
    exchangeExpectation: "Looking to learn Figma / Design Systems in exchange.",
    durationWeeks: 6,
    plannedLiveClasses: 12,
    classDurationMinutes: 60,
    expectedSchedule: "Sat & Sun · 11:00 AM IST",
    status: "published",
    publishedAt: new Date(Date.now() - 12 * 86400000),
    enrolledCount: 1,
    modules: [
      {
        title: "Arrays & Hashing",
        description: "Classic O(n) lookup patterns including Two Sum.",
        plannedClasses: 3,
        estimatedDurationMinutes: 60,
        durationDays: 10,
        order: 0,
        topics: [
          { title: "Hash Maps & Frequency Counting", durationMinutes: 60, order: 0 },
          { title: "Two Pointer Technique", durationMinutes: 60, order: 1 },
        ],
      },
    ],
  })

  const courseJava = await upsertCourse(mentorPriya, skillJava, {
    title: "Java OOP & Backend Foundations",
    shortDescription: "Classes, inheritance, collections, exception handling, and clean Java design.",
    description: "Practical Java mentorship designed for students and early-career engineers preparing for backend projects and interviews.",
    category: "Programming",
    level: "beginner",
    prerequisites: ["Basic programming logic"],
    objectives: ["Apply all 4 OOP pillars", "Use Java Collections effectively"],
    outcomes: ["Build structured console & backend modules in Java"],
    skillsGained: ["Java", "OOP", "Collections Framework"],
    learningModel: "one_way",
    durationWeeks: 4,
    plannedLiveClasses: 8,
    classDurationMinutes: 60,
    expectedSchedule: "Mon & Wed · 8:00 PM IST",
    status: "published",
    publishedAt: new Date(Date.now() - 22 * 86400000),
    enrolledCount: 2,
    averageRating: 5.0,
    ratingCount: 1,
    modules: [
      {
        title: "Java Core & OOP",
        description: "Classes, inheritance, polymorphism, encapsulation, abstraction.",
        plannedClasses: 2,
        estimatedDurationMinutes: 60,
        durationDays: 7,
        order: 0,
        topics: [
          { title: "Classes, Objects & Constructors", durationMinutes: 60, order: 0 },
          { title: "Inheritance vs Composition", durationMinutes: 60, order: 1 },
        ],
      },
      {
        title: "Collections & Practical Project",
        description: "List, Set, Map, and building a mini project.",
        plannedClasses: 2,
        estimatedDurationMinutes: 60,
        durationDays: 7,
        order: 1,
        topics: [
          { title: "HashMap, ArrayList & Iterators", durationMinutes: 60, order: 0 },
        ],
      },
    ],
  })

  // ── 4. Enrollments & Bookings (One-Way + Mutual + Pending) ──
  const enrRohanPython = await upsertEnrollment(coursePython, learnerRohan, mentorAarav, {
    learningModel: "one_way",
    status: "active",
    progressPct: 65,
    completedTopics: [coursePython.modules[0].topics[0]._id, coursePython.modules[0].topics[1]._id],
    completedModules: [coursePython.modules[0]._id],
    startedAt: new Date(Date.now() - 10 * 86400000),
  })

  const enrMeeraPython = await upsertEnrollment(coursePython, learnerMeera, mentorAarav, {
    learningModel: "mutual",
    offeredSkill: "UI/UX Design",
    status: "active",
    progressPct: 50,
    completedTopics: [coursePython.modules[0].topics[0]._id],
    startedAt: new Date(Date.now() - 8 * 86400000),
  })

  await upsertEnrollment(courseDsa, learnerMeera, mentorAarav, {
    learningModel: "mutual",
    offeredSkill: "Figma Prototyping",
    status: "active",
    progressPct: 40,
    startedAt: new Date(Date.now() - 6 * 86400000),
  })

  const enrRohanJava = await upsertEnrollment(courseJava, learnerRohan, mentorPriya, {
    learningModel: "one_way",
    status: "completed",
    progressPct: 100,
    completedModules: courseJava.modules.map((m) => m._id),
    completedTopics: courseJava.modules.flatMap((m) => m.topics.map((t) => t._id)),
    startedAt: new Date(Date.now() - 30 * 86400000),
    completedAt: new Date(Date.now() - 3 * 86400000),
  })

  await upsertEnrollment(courseJava, learnerKabir, mentorPriya, {
    learningModel: "one_way",
    status: "active",
    progressPct: 55,
    completedTopics: [courseJava.modules[0].topics[0]._id],
    startedAt: new Date(Date.now() - 7 * 86400000),
  })

  // Pending booking request from Kabir -> Aarav (Python, mutual exchange)
  if (!(await Booking.exists({ learner: learnerKabir._id, course: coursePython._id, status: "pending" }))) {
    await Booking.create({
      learner: learnerKabir._id,
      mentor: mentorAarav._id,
      skill: skillPython._id,
      course: coursePython._id,
      learningModel: "mutual",
      offeredSkill: "Git & JavaScript Basics",
      status: "pending",
      learnerNote: "Would love to swap my Git/JS workflow knowledge for Python problem solving!",
    })
  }

  // ── 5. Live Classes & Attendance ──
  let completedClass = await LiveClass.findOne({ course: coursePython._id, title: "Python Input/Output & Loops Clinic" })
  if (!completedClass) {
    completedClass = await LiveClass.create({
      course: coursePython._id,
      moduleId: coursePython.modules[0]._id,
      mentor: mentorAarav._id,
      learners: [learnerRohan._id, learnerMeera._id],
      title: "Python Input/Output & Loops Clinic",
      topic: "Reading stdin, list comprehensions, and edge cases",
      description: "Live walkthrough of common loop mistakes and stdin parsing.",
      scheduledDate: new Date(Date.now() - 3 * 86400000),
      startTime: "19:00",
      durationMinutes: 60,
      status: "completed",
      notes: "Covered sys.stdin.read().split(), modulo checks, and empty-input edge cases.",
      liveStartedAt: new Date(Date.now() - 3 * 86400000),
      liveEndedAt: new Date(Date.now() - 3 * 86400000 + 58 * 60000),
      chatLog: [
        { sender: mentorAarav._id, text: "Welcome everyone! Let's start with reading space-separated ints." },
        { sender: learnerRohan._id, text: "Got it, thanks! That handles negative numbers too." },
      ],
    })
  }

  if (!(await Attendance.exists({ liveClass: completedClass._id, learner: learnerRohan._id }))) {
    await Attendance.create({
      liveClass: completedClass._id,
      course: coursePython._id,
      learner: learnerRohan._id,
      status: "present",
      joinedAt: new Date(Date.now() - 3 * 86400000),
      leftAt: new Date(Date.now() - 3 * 86400000 + 58 * 60000),
      durationMinutes: 58,
    })
  }
  if (!(await Attendance.exists({ liveClass: completedClass._id, learner: learnerMeera._id }))) {
    await Attendance.create({
      liveClass: completedClass._id,
      course: coursePython._id,
      learner: learnerMeera._id,
      status: "late",
      joinedAt: new Date(Date.now() - 3 * 86400000 + 8 * 60000),
      leftAt: new Date(Date.now() - 3 * 86400000 + 58 * 60000),
      durationMinutes: 50,
    })
  }

  if (!(await LiveClass.exists({ course: coursePython._id, title: "Functions & Complexity Deep Dive" }))) {
    await LiveClass.create({
      course: coursePython._id,
      moduleId: coursePython.modules[1]._id,
      mentor: mentorAarav._id,
      learners: [learnerRohan._id, learnerMeera._id],
      title: "Functions & Complexity Deep Dive",
      topic: "Big-O notation and modular design",
      scheduledDate: new Date(Date.now() + 2 * 86400000),
      startTime: "19:00",
      durationMinutes: 60,
      status: "upcoming",
    })
  }

  if (!(await LiveClass.exists({ course: courseJava._id, title: "Java Collections Workshop" }))) {
    await LiveClass.create({
      course: courseJava._id,
      moduleId: courseJava.modules[1]._id,
      mentor: mentorPriya._id,
      learners: [learnerKabir._id],
      title: "Java Collections Workshop",
      topic: "HashMap, ArrayList, and Iterators",
      scheduledDate: new Date(Date.now() + 1 * 86400000),
      startTime: "20:00",
      durationMinutes: 60,
      status: "upcoming",
    })
  }

  // ── 6. Assignments (Code, Notes, Video) + Submissions ──
  const evenProb = await fetchOrGenerateCodingProblem({ query: "sum of two even numbers" })
  const twoSumProb = await fetchOrGenerateCodingProblem({ query: "two sum" })

  const assignEven = await upsertAssignment(coursePython, mentorAarav, {
    title: "Sum of Even Numbers",
    topicTitle: "Loops & List Comprehensions",
    description: evenProb.problemStatement,
    instructions: "Read from stdin and print the exact sum. Test with sample and custom inputs before submitting.",
    dueDate: new Date(Date.now() + 5 * 86400000),
    maxMarks: 100,
    allowedFormats: ["code"],
    codeConfig: {
      problemStatement: evenProb.problemStatement,
      inputFormat: evenProb.inputFormat,
      outputFormat: evenProb.outputFormat,
      constraints: evenProb.constraints,
      examples: evenProb.examples,
      supportedLanguages: ["c", "cpp", "java", "python", "javascript"],
      starterCodes: Object.entries(evenProb.starterCodes).map(([language, code]) => ({ language, code })),
      testCases: evenProb.testCases,
      mode: "stdio",
      timeLimitSeconds: 2,
      memoryLimitMb: 256,
      referenceSolution: evenProb.referenceCodes.python,
      referenceLanguage: "python",
      testCasesValidated: true,
    },
  })

  await upsertAssignment(courseDsa, mentorAarav, {
    title: "Two Sum (Hash Map)",
    topicTitle: "Hash Maps & Frequency Counting",
    description: twoSumProb.problemStatement,
    instructions: "Aim for O(n) time complexity using a hash map.",
    dueDate: new Date(Date.now() + 6 * 86400000),
    maxMarks: 100,
    allowedFormats: ["code"],
    codeConfig: {
      problemStatement: twoSumProb.problemStatement,
      inputFormat: twoSumProb.inputFormat,
      outputFormat: twoSumProb.outputFormat,
      constraints: twoSumProb.constraints,
      examples: twoSumProb.examples,
      supportedLanguages: ["python", "java", "javascript"],
      starterCodes: ["python", "java", "javascript"].map((language) => ({
        language,
        code: twoSumProb.starterCodes[language],
      })),
      testCases: twoSumProb.testCases,
      mode: "stdio",
      timeLimitSeconds: 2,
      memoryLimitMb: 256,
      referenceSolution: twoSumProb.referenceCodes.python,
      referenceLanguage: "python",
      testCasesValidated: true,
    },
  })

  const assignNotes = await upsertAssignment(coursePython, mentorAarav, {
    title: "Python Functions & Edge Cases Summary",
    topicTitle: "Functions & Complexity Basics",
    question: "Summarize how you handle empty stdin, negative numbers, and large integers in Python.",
    description: "Submit a concise 1–2 page PDF or DOCX cheat sheet with examples.",
    instructions: "Upload PDF/DOCX/image notes. Include at least 3 code examples.",
    dueDate: new Date(Date.now() + 4 * 86400000),
    maxMarks: 50,
    allowedFormats: ["notes"],
  })

  await upsertAssignment(courseJava, mentorPriya, {
    title: "Video: Inheritance vs Composition",
    topicTitle: "Inheritance vs Composition",
    question: "Record a 3–5 minute video explaining when to prefer composition over inheritance in Java.",
    description: "Walk through a real-world class diagram or short code snippet.",
    instructions: "Upload MP4/WebM (clear audio recommended).",
    dueDate: new Date(Date.now() + 7 * 86400000),
    maxMarks: 50,
    allowedFormats: ["video"],
    assignedLearners: [learnerKabir._id],
  })

  // Accepted submission by Rohan on Sum of Even Numbers
  if (!(await AssignmentSubmission.exists({ assignment: assignEven._id, learner: learnerRohan._id }))) {
    await AssignmentSubmission.create({
      assignment: assignEven._id,
      course: coursePython._id,
      learner: learnerRohan._id,
      attemptNumber: 1,
      format: "code",
      code: evenProb.referenceCodes.python,
      language: "python",
      judgeVerdict: "Accepted",
      judgePassedCount: 5,
      judgeTotalCount: 5,
      autoScore: 100,
      status: "approved",
      marksObtained: 96,
      mentorComments: "Clean, concise solution! Handles negative numbers and empty input properly.",
      improvementSuggestions: "Try solving it in Java or C++ next for practice.",
      evaluatedBy: mentorAarav._id,
      evaluatedAt: new Date(Date.now() - 1 * 86400000),
      evaluationHistory: [
        {
          marks: 96,
          status: "approved",
          comments: "Clean, concise solution!",
          suggestions: "Try solving it in Java or C++ next for practice.",
          evaluatedBy: mentorAarav._id,
          evaluatedAt: new Date(Date.now() - 1 * 86400000),
        },
      ],
    })
  }

  // Wrong answer submission by Meera needing resubmission
  if (!(await AssignmentSubmission.exists({ assignment: assignEven._id, learner: learnerMeera._id }))) {
    await AssignmentSubmission.create({
      assignment: assignEven._id,
      course: coursePython._id,
      learner: learnerMeera._id,
      attemptNumber: 1,
      format: "code",
      code: `import sys\nnums = [int(x) for x in sys.stdin.read().split()]\nprint(sum(x for x in nums if x > 0 and x % 2 == 0))\n`,
      language: "python",
      judgeVerdict: "Wrong Answer",
      judgePassedCount: 4,
      judgeTotalCount: 5,
      autoScore: 80,
      status: "resubmission_required",
      marksObtained: 75,
      mentorComments: "Close! Watch out for negative even numbers like -2.",
      resubmissionInstructions: "Remove the `x > 0` condition and resubmit.",
      evaluatedBy: mentorAarav._id,
      evaluatedAt: new Date(Date.now() - 12 * 3600000),
    })
  }

  // Submitted Notes assignment by Rohan awaiting review
  if (!(await AssignmentSubmission.exists({ assignment: assignNotes._id, learner: learnerRohan._id }))) {
    await AssignmentSubmission.create({
      assignment: assignNotes._id,
      course: coursePython._id,
      learner: learnerRohan._id,
      attemptNumber: 1,
      format: "notes",
      textNote: "Attached summary covering empty stdin, negative modulo, and arbitrary-precision ints in Python.",
      status: "submitted",
    })
  }

  // ── 7. Learning Materials ──
  await upsertMaterial(coursePython, mentorAarav, {
    title: "Python Stdin/Stdout Reference Sheet",
    description: "Quick reference for fast input parsing in competitive & interview coding.",
    topic: "Python Fundamentals",
    subtopic: "Input & Output Patterns",
    type: "link",
    url: "https://docs.python.org/3/library/sys.html#sys.stdin",
    storage: "link",
    isPrivate: false,
  })
  await upsertMaterial(courseJava, mentorPriya, {
    title: "Java Collections Framework Cheatsheet",
    description: "Comparison of ArrayList, LinkedList, HashSet, TreeSet, and HashMap.",
    topic: "Collections & Practical Project",
    subtopic: "List, Set & Map",
    type: "link",
    url: "https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/Collections.html",
    storage: "link",
    isPrivate: false,
  })

  // ── 8. Real-Time Chat Conversations & Messages ──
  let conv1 = await Conversation.findOne({ participants: { $all: [mentorAarav._id, learnerRohan._id], $size: 2 } })
  if (!conv1) {
    conv1 = await Conversation.create({
      participants: [mentorAarav._id, learnerRohan._id],
      course: coursePython._id,
      lastMessageText: "Great job passing 5/5 on Sum of Even Numbers!",
      lastMessageAt: new Date(Date.now() - 2 * 3600000),
      unreadCounts: { [learnerRohan._id.toString()]: 1, [mentorAarav._id.toString()]: 0 },
    })
    await Message.create([
      {
        conversation: conv1._id,
        sender: learnerRohan._id,
        text: "Hi Aarav, I just submitted Sum of Even Numbers in Python!",
        readBy: [learnerRohan._id, mentorAarav._id],
      },
      {
        conversation: conv1._id,
        sender: mentorAarav._id,
        text: "Great job passing 5/5 on Sum of Even Numbers!",
        readBy: [mentorAarav._id],
      },
    ])
  }

  let conv2 = await Conversation.findOne({ participants: { $all: [mentorPriya._id, learnerKabir._id], $size: 2 } })
  if (!conv2) {
    conv2 = await Conversation.create({
      participants: [mentorPriya._id, learnerKabir._id],
      course: courseJava._id,
      lastMessageText: "Excited for tomorrow's Collections workshop!",
      lastMessageAt: new Date(Date.now() - 4 * 3600000),
      unreadCounts: { [mentorPriya._id.toString()]: 1, [learnerKabir._id.toString()]: 0 },
    })
    await Message.create([
      {
        conversation: conv2._id,
        sender: learnerKabir._id,
        text: "Excited for tomorrow's Collections workshop!",
        readBy: [learnerKabir._id],
      },
    ])
  }

  // ── 9. Certificate & Review (Rohan completed Java course) ──
  if (!(await Certificate.exists({ certificateCode: "SS-DEMO-JAVA-2026" }))) {
    await Certificate.create({
      certificateCode: "SS-DEMO-JAVA-2026",
      learner: learnerRohan._id,
      mentor: mentorPriya._id,
      course: courseJava._id,
      enrollment: enrRohanJava._id,
      learnerName: learnerRohan.fullName,
      mentorName: mentorPriya.fullName,
      courseTitle: courseJava.title,
      issuedAt: new Date(Date.now() - 3 * 86400000),
    })
  }

  if (!(await Review.exists({ enrollment: enrRohanJava._id, learner: learnerRohan._id }))) {
    await Review.create({
      course: courseJava._id,
      enrollment: enrRohanJava._id,
      learner: learnerRohan._id,
      mentor: mentorPriya._id,
      rating: 5,
      comment: "Crystal-clear OOP explanations and practical live coding sessions!",
      suggestions: "Would love a follow-up course on Spring Boot.",
      mentorReply: "Thank you Rohan! Spring Boot roadmap is coming soon.",
      mentorRepliedAt: new Date(Date.now() - 2 * 86400000),
    })
  }

  // ── 10. Sample Notifications ──
  const notifCount = await Notification.countDocuments({ user: learnerRohan._id })
  if (notifCount === 0) {
    await Notification.create([
      {
        user: learnerRohan._id,
        type: "assignment_evaluated",
        title: "Submission approved: Sum of Even Numbers",
        message: "Score: 96/100. Clean, concise solution!",
        link: `/learner/assignments/${assignEven._id}`,
        relatedCourse: coursePython._id,
      },
      {
        user: learnerRohan._id,
        type: "certificate_issued",
        title: "Certificate issued: Java OOP & Backend Foundations",
        message: "Your certificate SS-DEMO-JAVA-2026 is ready to download and verify.",
        link: "/learner/certificates",
        relatedCourse: courseJava._id,
      },
      {
        user: learnerRohan._id,
        type: "chat_message",
        title: "New message from Aarav Sharma",
        message: "Great job passing 5/5 on Sum of Even Numbers!",
        link: "/learner/chat",
      },
    ])
  }

  if ((await Notification.countDocuments({ user: mentorAarav._id })) === 0) {
    await Notification.create([
      {
        user: mentorAarav._id,
        type: "booking_request",
        title: "New booking request from Kabir Patel",
        message: "Mutual exchange for Python Problem Solving & Automation.",
        link: "/mentor/requests",
        relatedCourse: coursePython._id,
      },
      {
        user: mentorAarav._id,
        type: "assignment_submitted",
        title: "Assignment submitted: Python Functions & Edge Cases Summary",
        message: "Rohan Verma submitted attempt #1 (notes).",
        link: "/mentor/assignments",
        relatedCourse: coursePython._id,
      },
    ])
  }

  console.log("\n✅ Demo seed completed!")
  console.log(`Password for all demo accounts: ${DEMO_PASSWORD}`)
  console.log("Mentors:")
  console.log("  - aarav.mentor@skillswap.local (Verified: Python, DSA)")
  console.log("  - priya.mentor@skillswap.local (Verified: Java; Pending: UI/UX Design)")
  console.log("Learners:")
  console.log("  - rohan.learner@skillswap.local (Active: Python, Completed: Java + Certificate)")
  console.log("  - meera.learner@skillswap.local (Mutual Exchange: Python & DSA)")
  console.log("  - kabir.learner@skillswap.local (Active: Java, Pending request: Python)")
  console.log("Certificate verify URL: /verify-certificate/SS-DEMO-JAVA-2026")
  console.log(`Sample enrollment IDs: python=${enrRohanPython._id}, meera=${enrMeeraPython._id}`)

  await mongoose.disconnect()
}

run().catch(async (err) => {
  console.error("Demo seed failed:", err)
  try { await mongoose.disconnect() } catch {}
  process.exit(1)
})
