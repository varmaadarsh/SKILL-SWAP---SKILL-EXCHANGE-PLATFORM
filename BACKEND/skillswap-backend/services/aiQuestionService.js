// ---------------------------------------------------------------------------
// AI Question Generator Service
// Generates / retrieves high-quality coding problems with full problem statement,
// constraints, sample test cases, hidden test cases, and per-language starter codes.
// ---------------------------------------------------------------------------

const DEFAULT_STARTER_CODES = {
  javascript: (funcName = "solve") => `function ${funcName}(input) {\n  // Write your code here\n  return null;\n}\n`,
  python:     (funcName = "solve") => `def ${funcName}(input):\n    # Write your code here\n    pass\n`,
  cpp:        (funcName = "solve") => `#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\n// Write your solution here\n`,
  java:       (funcName = "solve") => `import java.util.*;\n\npublic class Solution {\n    public static Object ${funcName}(Object input) {\n        // Write your solution here\n        return null;\n    }\n}\n`,
  go:         (funcName = "solve") => `package main\n\nimport "fmt"\n\nfunc ${funcName}(input interface{}) interface{} {\n    // Write your code here\n    return nil\n}\n`,
}

// Built-in high-quality AI question generator templates across topics & difficulties
const QUESTION_TEMPLATES = [
  // --- Arrays / Strings ---
  {
    topic: "Arrays",
    keywords: ["array", "arr", "list", "sum", "two sum", "javascript", "python", "beginner", "easy"],
    difficulty: "easy",
    title: "Two Sum Target",
    description: "Given an array of integers `nums` and an integer `target`, return the indices of the two numbers such that they add up to `target`. Assume exactly one solution exists.",
    constraints: "2 <= nums.length <= 10^4\n-10^9 <= nums[i] <= 10^9\nOnly one valid answer exists.",
    inputFormat: "JSON string with nums array and target number, e.g. [ [2,7,11,15], 9 ]",
    outputFormat: "Array of two indices [i, j]",
    estimatedMinutes: 15,
    sampleTestCases: [
      { input: "[[2,7,11,15], 9]", expectedOutput: "[0,1]", explanation: "nums[0] + nums[1] == 9, so we return [0, 1]." },
      { input: "[[3,2,4], 6]", expectedOutput: "[1,2]", explanation: "nums[1] + nums[2] == 6." },
    ],
    hiddenTestCases: [
      { input: "[[3,3], 6]", expectedOutput: "[0,1]" },
      { input: "[[1,5,8,3], 11]", expectedOutput: "[2,3]" },
      { input: "[[-1,-3,7,10], 4]", expectedOutput: "[1,2]" },
      { input: "[[100,200,300,400], 700]", expectedOutput: "[2,3]" },
    ],
    starterCodes: [
      { language: "javascript", code: `function solve([nums, target]) {\n  // Return indices of two numbers that add up to target\n  const map = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const diff = target - nums[i];\n    if (map.has(diff)) return [map.get(diff), i];\n    map.set(nums[i], i);\n  }\n  return [];\n}\n` },
      { language: "python", code: `def solve(data):\n    nums, target = data\n    seen = {}\n    for i, num in enumerate(nums):\n        diff = target - num\n        if diff in seen:\n            return [seen[diff], i]\n        seen[num] = i\n    return []\n` },
      { language: "cpp", code: `#include <bits/stdc++.h>\nusing namespace std;\n\n// Write solve function taking vector<int> & target\n` },
      { language: "java", code: `import java.util.*;\n\nclass Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Your code here\n        return new int[]{};\n    }\n}\n` },
    ],
  },
  {
    topic: "Stack",
    keywords: ["stack", "parentheses", "valid", "string", "bracket", "easy"],
    difficulty: "easy",
    title: "Valid Parentheses",
    description: "Given a string `s` containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid. Open brackets must be closed by the same type of brackets in correct order.",
    constraints: "1 <= s.length <= 10^4\ns consists of brackets only '()[]{}'.",
    inputFormat: "String containing bracket characters, e.g. \"()[]{}\"",
    outputFormat: "Boolean true or false",
    estimatedMinutes: 10,
    sampleTestCases: [
      { input: "\"()[]{}\"", expectedOutput: "true", explanation: "All brackets open and close in correct order." },
      { input: "\"(]\"", expectedOutput: "false", explanation: "Mismatched bracket types." },
    ],
    hiddenTestCases: [
      { input: "\"([)]\"", expectedOutput: "false" },
      { input: "\"{[]}\"", expectedOutput: "true" },
      { input: "\"(\"", expectedOutput: "false" },
      { input: "\"))\"", expectedOutput: "false" },
    ],
    starterCodes: [
      { language: "javascript", code: `function solve(s) {\n  const stack = [];\n  const pairs = { ')': '(', '}': '{', ']': '[' };\n  for (const char of s) {\n    if (char === '(' || char === '{' || char === '[') {\n      stack.push(char);\n    } else if (stack.pop() !== pairs[char]) {\n      return false;\n    }\n  }\n  return stack.length === 0;\n}\n` },
      { language: "python", code: `def solve(s):\n    stack = []\n    mapping = {")": "(", "}": "{", "]": "["}\n    for char in s:\n        if char in mapping.values():\n            stack.append(char)\n        elif not stack or stack.pop() != mapping.get(char):\n            return False\n    return len(stack) == 0\n` },
      { language: "cpp", code: `#include <bits/stdc++.h>\nusing namespace std;\n` },
      { language: "java", code: `import java.util.*;\nclass Solution {\n    public boolean isValid(String s) {\n        return true;\n    }\n}\n` },
    ],
  },
  {
    topic: "Searching",
    keywords: ["binary search", "search", "sorted", "binary", "dsa", "medium"],
    difficulty: "medium",
    title: "Binary Search in Sorted Array",
    description: "Given an array of integers `nums` which is sorted in ascending order, and an integer `target`, write a function to search `target` in `nums`. If `target` exists, return its index. Otherwise, return -1. You must write an algorithm with O(log n) runtime complexity.",
    constraints: "1 <= nums.length <= 10^5\n-10^4 <= nums[i], target <= 10^4\nAll integers in nums are unique.",
    inputFormat: "JSON string with [nums, target], e.g. [[-1,0,3,5,9,12], 9]",
    outputFormat: "Integer index or -1",
    estimatedMinutes: 15,
    sampleTestCases: [
      { input: "[[-1,0,3,5,9,12], 9]", expectedOutput: "4", explanation: "9 exists in nums and its index is 4." },
      { input: "[[-1,0,3,5,9,12], 2]", expectedOutput: "-1", explanation: "2 does not exist in nums so return -1." },
    ],
    hiddenTestCases: [
      { input: "[[5], 5]", expectedOutput: "0" },
      { input: "[[5], 10]", expectedOutput: "-1" },
      { input: "[[1,2,3,4,5,6,7,8,9,10], 1]", expectedOutput: "0" },
      { input: "[[1,2,3,4,5,6,7,8,9,10], 10]", expectedOutput: "9" },
    ],
    starterCodes: [
      { language: "javascript", code: `function solve([nums, target]) {\n  let left = 0, right = nums.length - 1;\n  while (left <= right) {\n    const mid = Math.floor((left + right) / 2);\n    if (nums[mid] === target) return mid;\n    if (nums[mid] < target) left = mid + 1;\n    else right = mid - 1;\n  }\n  return -1;\n}\n` },
      { language: "python", code: `def solve(data):\n    nums, target = data\n    left, right = 0, len(nums) - 1\n    while left <= right:\n        mid = (left + right) // 2\n        if nums[mid] == target:\n            return mid\n        elif nums[mid] < target:\n            left = mid + 1\n        else:\n            right = mid - 1\n    return -1\n` },
      { language: "cpp", code: `#include <vector>\nusing namespace std;\n` },
      { language: "java", code: `class Solution {\n    public int search(int[] nums, int target) {\n        return -1;\n    }\n}\n` },
    ],
  },
  {
    topic: "Recursion",
    keywords: ["recursion", "fibonacci", "factorial", "python", "javascript", "recursion questions"],
    difficulty: "easy",
    title: "Nth Fibonacci Number",
    description: "Write a recursive or iterative function that returns the Nth number in the Fibonacci sequence. F(0) = 0, F(1) = 1, F(N) = F(N - 1) + F(N - 2) for N > 1.",
    constraints: "0 <= n <= 30",
    inputFormat: "Single integer n, e.g. 6",
    outputFormat: "Integer F(n)",
    estimatedMinutes: 10,
    sampleTestCases: [
      { input: "6", expectedOutput: "8", explanation: "F(6) = 8." },
      { input: "2", expectedOutput: "1", explanation: "F(2) = 1." },
    ],
    hiddenTestCases: [
      { input: "0", expectedOutput: "0" },
      { input: "1", expectedOutput: "1" },
      { input: "10", expectedOutput: "55" },
      { input: "20", expectedOutput: "6765" },
    ],
    starterCodes: [
      { language: "javascript", code: `function solve(n) {\n  if (n <= 0) return 0;\n  if (n === 1) return 1;\n  let a = 0, b = 1;\n  for (let i = 2; i <= n; i++) {\n    const temp = a + b;\n    a = b;\n    b = temp;\n  }\n  return b;\n}\n` },
      { language: "python", code: `def solve(n):\n    if n <= 0: return 0\n    if n == 1: return 1\n    a, b = 0, 1\n    for _ in range(2, n + 1):\n        a, b = b, a + b\n    return b\n` },
      { language: "cpp", code: `int solve(int n) {\n    return n;\n}\n` },
      { language: "java", code: `class Solution {\n    public int fib(int n) {\n        return n;\n    }\n}\n` },
    ],
  },
  {
    topic: "Strings",
    keywords: ["string", "reverse", "palindrome", "words", "javascript", "react", "frontend"],
    difficulty: "easy",
    title: "Reverse Words in a String",
    description: "Given an input string `s`, reverse the order of the words. A word is defined as a sequence of non-space characters. The words in `s` will be separated by at least one space. Return a string of the words in reverse order concatenated by a single space.",
    constraints: "1 <= s.length <= 10^4\ns contains English letters, digits, and spaces.",
    inputFormat: "String s, e.g. \"the sky is blue\"",
    outputFormat: "Reversed string, e.g. \"blue is sky the\"",
    estimatedMinutes: 10,
    sampleTestCases: [
      { input: "\"the sky is blue\"", expectedOutput: "\"blue is sky the\"", explanation: "Words reversed in order." },
      { input: "\"  hello world  \"", expectedOutput: "\"world hello\"", explanation: "Leading/trailing spaces trimmed." },
    ],
    hiddenTestCases: [
      { input: "\"a good   example\"", expectedOutput: "\"example good a\"" },
      { input: "\"  single  \"", expectedOutput: "\"single\"" },
      { input: "\"EPIC CODE\"", expectedOutput: "\"CODE EPIC\"" },
    ],
    starterCodes: [
      { language: "javascript", code: `function solve(s) {\n  return s.trim().split(/\\s+/).reverse().join(" ");\n}\n` },
      { language: "python", code: `def solve(s):\n    return " ".join(s.strip().split()[::-1])\n` },
      { language: "cpp", code: `string solve(string s) { return s; }\n` },
      { language: "java", code: `class Solution { public String reverseWords(String s) { return s; } }\n` },
    ],
  },
  {
    topic: "Dynamic Programming",
    keywords: ["dp", "dynamic programming", "climbing stairs", "hard", "medium"],
    difficulty: "medium",
    title: "Climbing Stairs",
    description: "You are climbing a staircase. It takes `n` steps to reach the top. Each time you can either climb 1 or 2 steps. In how many distinct ways can you climb to the top?",
    constraints: "1 <= n <= 45",
    inputFormat: "Integer n, e.g. 3",
    outputFormat: "Integer number of ways",
    estimatedMinutes: 15,
    sampleTestCases: [
      { input: "2", expectedOutput: "2", explanation: "1 step + 1 step, OR 2 steps." },
      { input: "3", expectedOutput: "3", explanation: "1+1+1, 1+2, 2+1." },
    ],
    hiddenTestCases: [
      { input: "1", expectedOutput: "1" },
      { input: "4", expectedOutput: "5" },
      { input: "5", expectedOutput: "8" },
      { input: "10", expectedOutput: "89" },
    ],
    starterCodes: [
      { language: "javascript", code: `function solve(n) {\n  if (n <= 2) return n;\n  let first = 1, second = 2;\n  for (let i = 3; i <= n; i++) {\n    const third = first + second;\n    first = second;\n    second = third;\n  }\n  return second;\n}\n` },
      { language: "python", code: `def solve(n):\n    if n <= 2: return n\n    first, second = 1, 2\n    for _ in range(3, n + 1):\n        first, second = second, first + second\n    return second\n` },
      { language: "cpp", code: `int climbStairs(int n) { return n; }\n` },
      { language: "java", code: `class Solution { public int climbStairs(int n) { return n; } }\n` },
    ],
  },
]

// Search or generate questions based on mentor prompt
export async function generateAIQuestions({ prompt = "", difficulty = "", count = 5, skill = "" }) {
  const query = (prompt + " " + skill).toLowerCase().trim()
  
  let matches = QUESTION_TEMPLATES.filter((q) => {
    if (difficulty && q.difficulty !== difficulty.toLowerCase()) return false
    if (!query) return true
    return q.keywords.some((kw) => query.includes(kw)) || q.topic.toLowerCase().includes(query) || q.title.toLowerCase().includes(query)
  })

  // If no exact keyword match, return all templates matching difficulty (or all)
  if (matches.length === 0) {
    matches = QUESTION_TEMPLATES.filter((q) => !difficulty || q.difficulty === difficulty.toLowerCase())
  }

  // Synthesize customized variants if requested count is larger
  const results = []
  for (let i = 0; i < count; i++) {
    const base = matches[i % matches.length]
    results.push({
      id: `ai-q-${i + 1}-${Date.now()}`,
      title: i >= matches.length ? `${base.title} (Variant ${Math.floor(i / matches.length) + 1})` : base.title,
      description: base.description,
      difficulty: base.difficulty,
      topic: base.topic,
      tags: [base.topic, base.difficulty, skill || "Coding"].filter(Boolean),
      estimatedMinutes: base.estimatedMinutes,
      constraints: base.constraints,
      inputFormat: base.inputFormat,
      outputFormat: base.outputFormat,
      sampleTestCases: base.sampleTestCases,
      hiddenTestCases: base.hiddenTestCases,
      starterCodes: base.starterCodes,
    })
  }

  return results
}
