// ---------------------------------------------------------------------------
// Coding test problem bank, keyed by level. Each level's test = all of that
// level's problems, run together against the sandbox. Levels get harder and
// longer per the spec: Beginner (syntax/logic), Intermediate (data
// structures), Advanced (algorithms - DP/graphs/optimization-flavored).
//
// Every problem defines `solve(input)` as the contract the learner's code
// must implement. `samples` are shown to the learner up front (with expected
// output) so they can sanity-check their approach; `hidden` are only used for
// grading and are never sent to the client.
// ---------------------------------------------------------------------------

export const LEVEL_TIME_LIMIT_MINUTES = {
  beginner: 30,
  intermediate: 35,
  advanced: 45,
}

const PROBLEM_BANK = {
  beginner: [
    {
      id: "b1",
      title: "Sum of a List",
      prompt:
        "Write solve(nums) that takes an array of numbers and returns the sum of all of them. Example: solve([1,2,3]) -> 6",
      starterCode: "function solve(nums) {\n  // your code here\n}\n",
      samples: [
        { input: "[1,2,3]", output: "6" },
        { input: "[]", output: "0" },
      ],
      hidden: [
        { input: "[5,10,15]", output: "30" },
        { input: "[-2,2]", output: "0" },
        { input: "[100]", output: "100" },
      ],
    },
    {
      id: "b2",
      title: "FizzBuzz Line",
      prompt:
        "Write solve(n) that returns 'Fizz' if n is divisible by 3, 'Buzz' if divisible by 5, 'FizzBuzz' if divisible by both, otherwise the number itself as a string. Example: solve(15) -> 'FizzBuzz'",
      starterCode: "function solve(n) {\n  // your code here\n}\n",
      samples: [
        { input: "3", output: '"Fizz"' },
        { input: "7", output: '"7"' },
      ],
      hidden: [
        { input: "5", output: '"Buzz"' },
        { input: "15", output: '"FizzBuzz"' },
        { input: "1", output: '"1"' },
      ],
    },
  ],
  intermediate: [
    {
      id: "i1",
      title: "First Non-Repeating Character",
      prompt:
        "Write solve(str) that returns the first character in the string that does not repeat. If every character repeats, return null. Example: solve('swiss') -> 'w'",
      starterCode: "function solve(str) {\n  // your code here\n}\n",
      samples: [
        { input: '"swiss"', output: '"w"' },
        { input: '"aabb"', output: "null" },
      ],
      hidden: [
        { input: '"teeter"', output: '"r"' },
        { input: '"x"', output: '"x"' },
        { input: '""', output: "null" },
      ],
    },
    {
      id: "i2",
      title: "Reverse a Linked List (as an array)",
      prompt:
        "You're given an array representing a singly linked list, head first. Write solve(list) that returns a new array with the order reversed (simulating reversing the list). Example: solve([1,2,3]) -> [3,2,1]",
      starterCode: "function solve(list) {\n  // your code here\n}\n",
      samples: [
        { input: "[1,2,3]", output: "[3,2,1]" },
        { input: "[]", output: "[]" },
      ],
      hidden: [
        { input: "[5]", output: "[5]" },
        { input: "[1,2,3,4,5]", output: "[5,4,3,2,1]" },
      ],
    },
  ],
  advanced: [
    {
      id: "a1",
      title: "Longest Increasing Subsequence (length)",
      prompt:
        "Write solve(nums) that returns the length of the longest strictly increasing subsequence of the array. Example: solve([10,9,2,5,3,7,101,18]) -> 4",
      starterCode: "function solve(nums) {\n  // your code here\n}\n",
      samples: [
        { input: "[10,9,2,5,3,7,101,18]", output: "4" },
        { input: "[]", output: "0" },
      ],
      hidden: [
        { input: "[0,1,0,3,2,3]", output: "4" },
        { input: "[7,7,7,7]", output: "1" },
        { input: "[1,2,3,4,5]", output: "5" },
      ],
    },
    {
      id: "a2",
      title: "Shortest Path in an Unweighted Graph",
      prompt:
        "You're given input = { edges: [[a,b], ...], start: x, end: y } describing an undirected unweighted graph. Write solve(input) that returns the number of edges in the shortest path from start to end, or -1 if unreachable. Example: solve({edges:[[0,1],[1,2],[0,2]],start:0,end:2}) -> 1",
      starterCode: "function solve(input) {\n  // your code here\n  // input.edges, input.start, input.end\n}\n",
      samples: [
        { input: '{"edges":[[0,1],[1,2],[0,2]],"start":0,"end":2}', output: "1" },
        { input: '{"edges":[[0,1]],"start":0,"end":5}', output: "-1" },
      ],
      hidden: [
        { input: '{"edges":[[0,1],[1,2],[2,3]],"start":0,"end":3}', output: "3" },
        { input: '{"edges":[],"start":0,"end":0}', output: "0" },
      ],
    },
  ],
}

// Returns the test for a given level: problems with hidden test cases stripped.
export function getPublicTest(level) {
  const problems = PROBLEM_BANK[level] || []
  return {
    level,
    timeLimitMinutes: LEVEL_TIME_LIMIT_MINUTES[level] || 30,
    problems: problems.map(({ id, title, prompt, starterCode, samples }) => ({
      id,
      title,
      prompt,
      starterCode,
      samples,
    })),
  }
}

// Returns a single problem's full test case set (samples + hidden), for grading.
export function getProblemTestCases(level, problemId) {
  const problem = (PROBLEM_BANK[level] || []).find((p) => p.id === problemId)
  if (!problem) return null
  return [
    ...problem.samples.map((s) => ({ input: s.input, expectedOutput: s.output, isSample: true })),
    ...problem.hidden.map((h) => ({ input: h.input, expectedOutput: h.output, isSample: false })),
  ]
}

export function getSampleTestCases(level, problemId) {
  const problem = (PROBLEM_BANK[level] || []).find((p) => p.id === problemId)
  if (!problem) return null
  return problem.samples.map((s) => ({ input: s.input, expectedOutput: s.output, isSample: true }))
}

export function getProblemIds(level) {
  return (PROBLEM_BANK[level] || []).map((p) => p.id)
}

// ---------------------------------------------------------------------------
// Non-technical structured knowledge check, keyed by category (lowercased).
// Falls back to a generic "teaching fundamentals" quiz for any category not
// explicitly covered, so every non-technical skill has a knowledge check
// available, per the spec ("where applicable").
// ---------------------------------------------------------------------------
export const QUIZ_BANK = {
  music: [
    { question: "How many beats does a quarter note get in 4/4 time?", options: ["4", "2", "1", "1/2"], correctIndex: 2 },
    { question: "What does 'tempo' refer to?", options: ["Volume", "Speed of the music", "Key signature", "Instrument type"], correctIndex: 1 },
    { question: "Which of these is a major scale interval pattern?", options: ["W-W-H-W-W-W-H", "H-H-W-W-H-H-W", "W-H-W-H-W-H-W", "H-W-H-W-H-W-H"], correctIndex: 0 },
    { question: "What is a 'rest' in music notation?", options: ["A loud note", "A pause / silence", "A key change", "A repeated section"], correctIndex: 1 },
    { question: "What does 'forte' indicate?", options: ["Play softly", "Play loudly", "Play fast", "Play slowly"], correctIndex: 1 },
  ],
  language: [
    { question: "What part of speech describes an action?", options: ["Noun", "Verb", "Adjective", "Preposition"], correctIndex: 1 },
    { question: "Which sentence is grammatically correct?", options: ["She go to school.", "She goes to school.", "She going to school.", "She gone to school."], correctIndex: 1 },
    { question: "What is a synonym for 'happy'?", options: ["Sad", "Joyful", "Angry", "Tired"], correctIndex: 1 },
    { question: "What does 'conjugation' refer to?", options: ["Changing a verb's form", "A type of punctuation", "A sentence's length", "A word's origin"], correctIndex: 0 },
    { question: "Which is a past-tense verb?", options: ["Run", "Running", "Ran", "Runs"], correctIndex: 2 },
  ],
  cooking: [
    { question: "What temperature (°F) is generally used to caramelize sugar?", options: ["100", "170", "320", "500"], correctIndex: 2 },
    { question: "What does 'sauté' mean?", options: ["Boil slowly", "Fry quickly in a little fat", "Bake at low heat", "Steam over water"], correctIndex: 1 },
    { question: "Which of these is a leavening agent?", options: ["Salt", "Baking soda", "Pepper", "Olive oil"], correctIndex: 1 },
    { question: "What does 'mise en place' mean?", options: ["Plating style", "Everything prepped and in place before cooking", "A French dessert", "A knife technique"], correctIndex: 1 },
    { question: "What's the safe minimum internal temp (°F) for cooked chicken?", options: ["120", "145", "165", "212"], correctIndex: 2 },
  ],
  fitness: [
    { question: "What does 'progressive overload' mean?", options: ["Resting more each week", "Gradually increasing training demand over time", "Doing the same workout forever", "Overtraining until injury"], correctIndex: 1 },
    { question: "Which muscle group do squats primarily target?", options: ["Biceps", "Quadriceps/glutes", "Triceps", "Forearms"], correctIndex: 1 },
    { question: "What is a good general guideline for warm-up before intense exercise?", options: ["Skip it to save time", "5-10 min of dynamic movement", "Static stretching only, for 30 min", "Cold plunge first"], correctIndex: 1 },
    { question: "What does 'DOMS' stand for?", options: ["Daily Overload Muscle Strain", "Delayed Onset Muscle Soreness", "Dynamic Overload Movement System", "Direct Output Muscle Score"], correctIndex: 1 },
    { question: "How is 1-rep max (1RM) generally defined?", options: ["Average weight lifted in a set", "The most weight you can lift once with proper form", "Total weekly volume", "Bodyweight ratio"], correctIndex: 1 },
  ],
  design: [
    { question: "What do the letters in 'CMYK' stand for (print color model)?", options: ["Cyan, Magenta, Yellow, Key(black)", "Color, Mode, Yield, Kelvin", "Contrast, Margin, Yaw, Kerning", "Cyan, Mono, Yellow, Kerning"], correctIndex: 0 },
    { question: "What is 'kerning' in typography?", options: ["Line height", "Space between individual letter pairs", "Font weight", "Paragraph alignment"], correctIndex: 1 },
    { question: "What does 'whitespace' refer to in design?", options: ["Only white-colored backgrounds", "Empty space used intentionally around elements", "A CSS property", "A font family"], correctIndex: 1 },
    { question: "What is the purpose of a 'grid system' in layout design?", options: ["To add decoration", "To create consistent alignment and structure", "To slow down page load", "To pick colors"], correctIndex: 1 },
    { question: "RGB is best suited for which medium?", options: ["Print", "Screens/digital displays", "Embroidery", "Sculpture"], correctIndex: 1 },
  ],
  "public speaking": [
    { question: "What is a common technique for managing stage nerves?", options: ["Avoid preparing so you stay spontaneous", "Controlled breathing and rehearsal", "Speaking as fast as possible", "Avoiding eye contact entirely"], correctIndex: 1 },
    { question: "What does 'rhetorical question' mean?", options: ["A question requiring a written answer", "A question asked for effect, not a literal answer", "A question about rhetoric class", "A trick question"], correctIndex: 1 },
    { question: "Why is audience analysis important before a speech?", options: ["It isn't important", "It helps tailor content and tone to who's listening", "It's only for written speeches", "It replaces rehearsal"], correctIndex: 1 },
    { question: "What is the general structure of a persuasive speech?", options: ["Random order", "Intro, body with supporting points, conclusion/call to action", "Only a conclusion", "Q&A only"], correctIndex: 1 },
    { question: "What does 'pacing' refer to in delivery?", options: ["Walking on stage", "The speed and rhythm of speech", "Slide design", "Microphone type"], correctIndex: 1 },
  ],
  // Generic fallback for any category not explicitly covered above.
  general: [
    { question: "When teaching a new concept, what generally helps learners most?", options: ["Skipping examples", "Breaking it into smaller, concrete steps", "Covering everything at once", "Avoiding questions"], correctIndex: 1 },
    { question: "What is a reasonable way to check a learner actually understood something?", options: ["Assume they did", "Ask them to explain or demonstrate it back", "Move on immediately", "Give them the answer key only"], correctIndex: 1 },
    { question: "Why is giving constructive feedback useful?", options: ["It isn't useful", "It helps the learner improve specific, actionable things", "It should always be negative", "It replaces practice"], correctIndex: 1 },
    { question: "What's a good practice when demonstrating a skill live?", options: ["Rush through it", "Narrate your process step by step", "Skip mistakes entirely", "Never explain reasoning"], correctIndex: 1 },
    { question: "What does 'scaffolding' mean in teaching?", options: ["Building physical structures", "Providing temporary support that's removed as the learner improves", "Testing without help", "Grading harshly"], correctIndex: 1 },
  ],
}

export function getQuizForCategory(category) {
  const key = (category || "").toLowerCase().trim()
  return QUIZ_BANK[key] || QUIZ_BANK.general
}
