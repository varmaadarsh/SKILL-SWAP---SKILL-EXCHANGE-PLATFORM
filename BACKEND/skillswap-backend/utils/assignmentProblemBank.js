// ---------------------------------------------------------------------------
// Auto-Fetch / Generate Coding Problems (stdio, LeetCode-style)
// Supports BOTH instant verified templates (C, C++, Java, Python, JS) and
// Gemini AI generation when GEMINI_API_KEY is configured for custom prompts.
// ---------------------------------------------------------------------------

import { DEFAULT_STARTERS_BY_LANG } from "./skillAssessmentBank.js"

const CURATED_PROBLEMS = [
  {
    keywords: ["sum of two even", "two even", "even numbers", "sum even", "even sum", "even"],
    title: "Sum of Even Numbers",
    difficulty: "easy",
    problemStatement:
      "Given a line of space-separated integers, compute and print the sum of all even integers. If there are no even integers (or input is empty), print 0.",
    inputFormat: "A single line containing N space-separated integers (may be empty).",
    outputFormat: "A single integer — the sum of all even numbers.",
    constraints: ["0 <= N <= 10^5", "-10^6 <= a[i] <= 10^6"],
    examples: [
      { input: "2 4 5 7", output: "6", explanation: "Only 2 and 4 are even: 2 + 4 = 6." },
      { input: "1 3 5", output: "0", explanation: "No even integers present." },
    ],
    testCases: [
      { input: "2 4 5 7", expectedOutput: "6", isSample: true, explanation: "2 + 4 = 6" },
      { input: "1 3 5", expectedOutput: "0", isSample: true, explanation: "No even numbers" },
      { input: "-2 4 -3 10", expectedOutput: "12", isSample: false },
      { input: "", expectedOutput: "0", isSample: false },
      { input: "100 -100 0 8", expectedOutput: "8", isSample: false },
    ],
    starterCodes: { ...DEFAULT_STARTERS_BY_LANG },
    referenceCodes: {
      python: `import sys\nnums = [int(x) for x in sys.stdin.read().split()]\nprint(sum(x for x in nums if x % 2 == 0))\n`,
      javascript: `const fs = require("fs");\nconst raw = fs.readFileSync(0, "utf8").trim();\nconst nums = raw ? raw.split(/\\s+/).map(Number) : [];\nconsole.log(nums.filter((x) => x % 2 === 0).reduce((a, b) => a + b, 0));\n`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        long sum = 0;\n        while (sc.hasNextLong()) {\n            long x = sc.nextLong();\n            if (x % 2 == 0) sum += x;\n        }\n        System.out.println(sum);\n    }\n}\n`,
      cpp: `#include <iostream>\nusing namespace std;\nint main() {\n    long long x, sum = 0;\n    while (cin >> x) if (x % 2 == 0) sum += x;\n    cout << sum << "\\n";\n    return 0;\n}\n`,
      c: `#include <stdio.h>\nint main() {\n    long long x, sum = 0;\n    while (scanf("%lld", &x) == 1) if (x % 2 == 0) sum += x;\n    printf("%lld\\n", sum);\n    return 0;\n}\n`,
    },
  },
  {
    keywords: ["sum of two", "add two", "two numbers", "a + b", "a+b", "addition"],
    title: "Sum of Two Integers",
    difficulty: "easy",
    problemStatement: "Given two integers A and B on a single line separated by whitespace, print their sum A + B.",
    inputFormat: "Two space-separated integers A and B.",
    outputFormat: "A single integer equal to A + B.",
    constraints: ["-10^9 <= A, B <= 10^9"],
    examples: [
      { input: "3 7", output: "10", explanation: "3 + 7 = 10" },
      { input: "-4 9", output: "5", explanation: "-4 + 9 = 5" },
    ],
    testCases: [
      { input: "3 7", expectedOutput: "10", isSample: true, explanation: "3 + 7 = 10" },
      { input: "-4 9", expectedOutput: "5", isSample: true, explanation: "-4 + 9 = 5" },
      { input: "0 0", expectedOutput: "0", isSample: false },
      { input: "1000000000 1000000000", expectedOutput: "2000000000", isSample: false },
      { input: "-15 -25", expectedOutput: "-40", isSample: false },
    ],
    starterCodes: { ...DEFAULT_STARTERS_BY_LANG },
    referenceCodes: {
      python: `import sys\na, b = map(int, sys.stdin.read().split())\nprint(a + b)\n`,
      javascript: `const fs = require("fs");\nconst [a, b] = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(BigInt);\nconsole.log((a + b).toString());\n`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        System.out.println(sc.nextLong() + sc.nextLong());\n    }\n}\n`,
      cpp: `#include <iostream>\nusing namespace std;\nint main() {\n    long long a, b;\n    cin >> a >> b;\n    cout << (a + b) << "\\n";\n    return 0;\n}\n`,
      c: `#include <stdio.h>\nint main() {\n    long long a, b;\n    if (scanf("%lld %lld", &a, &b) == 2) printf("%lld\\n", a + b);\n    return 0;\n}\n`,
    },
  },
  {
    keywords: ["two sum", "pair sum", "target sum", "indices"],
    title: "Two Sum",
    difficulty: "easy",
    problemStatement:
      "Given an integer N and target T on the first line, followed by N space-separated integers on the second line, print the 0-based indices `i j` (i < j) of the two numbers that add up to T. Exactly one valid pair exists.",
    inputFormat: "Line 1: N T\nLine 2: N space-separated integers.",
    outputFormat: "Two space-separated 0-based indices i and j (i < j).",
    constraints: ["2 <= N <= 10^5", "-10^9 <= nums[i], T <= 10^9"],
    examples: [
      { input: "4 9\n2 7 11 15", output: "0 1", explanation: "nums[0] + nums[1] = 2 + 7 = 9" },
      { input: "3 6\n3 2 4", output: "1 2", explanation: "nums[1] + nums[2] = 2 + 4 = 6" },
    ],
    testCases: [
      { input: "4 9\n2 7 11 15", expectedOutput: "0 1", isSample: true },
      { input: "3 6\n3 2 4", expectedOutput: "1 2", isSample: true },
      { input: "2 6\n3 3", expectedOutput: "0 1", isSample: false },
      { input: "4 4\n-1 -3 7 10", expectedOutput: "1 2", isSample: false },
    ],
    starterCodes: { ...DEFAULT_STARTERS_BY_LANG },
    referenceCodes: {
      python: `import sys\ndata = list(map(int, sys.stdin.read().split()))\nn, target = data[0], data[1]\nnums = data[2:2+n]\nseen = {}\nfor i, x in enumerate(nums):\n    need = target - x\n    if need in seen:\n        print(seen[need], i)\n        break\n    seen[x] = i\n`,
      javascript: `const fs = require("fs");\nconst data = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);\nconst n = data[0], target = data[1], nums = data.slice(2, 2 + n);\nconst seen = new Map();\nfor (let i = 0; i < n; i++) {\n  const need = target - nums[i];\n  if (seen.has(need)) { console.log(seen.get(need) + " " + i); break; }\n  seen.set(nums[i], i);\n}\n`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        long target = sc.nextLong();\n        Map<Long, Integer> seen = new HashMap<>();\n        for (int i = 0; i < n; i++) {\n            long x = sc.nextLong();\n            long need = target - x;\n            if (seen.containsKey(need)) { System.out.println(seen.get(need) + " " + i); return; }\n            seen.put(x, i);\n        }\n    }\n}\n`,
      cpp: `#include <iostream>\n#include <unordered_map>\nusing namespace std;\nint main() {\n    int n; long long target;\n    cin >> n >> target;\n    unordered_map<long long, int> seen;\n    for (int i = 0; i < n; i++) {\n        long long x; cin >> x;\n        if (seen.count(target - x)) { cout << seen[target - x] << " " << i << "\\n"; return 0; }\n        seen[x] = i;\n    }\n    return 0;\n}\n`,
      c: `#include <stdio.h>\nint main() {\n    int n; long long t, a[100005];\n    scanf("%d %lld", &n, &t);\n    for (int i = 0; i < n; i++) scanf("%lld", &a[i]);\n    for (int i = 0; i < n; i++) {\n        for (int j = i + 1; j < n; j++) {\n            if (a[i] + a[j] == t) { printf("%d %d\\n", i, j); return 0; }\n        }\n    }\n    return 0;\n}\n`,
    },
  },
  {
    keywords: ["palindrome", "reverse string", "mirror"],
    title: "Check Palindrome",
    difficulty: "easy",
    problemStatement:
      "Given a string S, print YES if S is a palindrome (ignoring case and non-alphanumeric characters), otherwise print NO.",
    inputFormat: "A single line containing string S.",
    outputFormat: "YES or NO",
    constraints: ["1 <= |S| <= 10^5"],
    examples: [
      { input: "RaceCar", output: "YES", explanation: "Ignoring case, 'racecar' reads the same forwards and backwards." },
      { input: "hello", output: "NO", explanation: "'hello' reversed is 'olleh'." },
    ],
    testCases: [
      { input: "RaceCar", expectedOutput: "YES", isSample: true },
      { input: "hello", expectedOutput: "NO", isSample: true },
      { input: "A man, a plan, a canal: Panama", expectedOutput: "YES", isSample: false },
      { input: "12321", expectedOutput: "YES", isSample: false },
      { input: "12345", expectedOutput: "NO", isSample: false },
    ],
    starterCodes: { ...DEFAULT_STARTERS_BY_LANG },
    referenceCodes: {
      python: `import sys\ns = "".join(c.lower() for c in sys.stdin.read() if c.isalnum())\nprint("YES" if s == s[::-1] else "NO")\n`,
      javascript: `const fs = require("fs");\nconst s = fs.readFileSync(0, "utf8").toLowerCase().replace(/[^a-z0-9]/g, "");\nconsole.log(s === [...s].reverse().join("") ? "YES" : "NO");\n`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String raw = sc.hasNextLine() ? sc.nextLine() : "";\n        StringBuilder sb = new StringBuilder();\n        for (char c : raw.toLowerCase().toCharArray()) if (Character.isLetterOrDigit(c)) sb.append(c);\n        String s = sb.toString();\n        System.out.println(s.equals(sb.reverse().toString()) ? "YES" : "NO");\n    }\n}\n`,
      cpp: `#include <iostream>\n#include <cctype>\n#include <string>\nusing namespace std;\nint main() {\n    string raw, s;\n    getline(cin, raw);\n    for (char c : raw) if (isalnum((unsigned char)c)) s.push_back(tolower((unsigned char)c));\n    int l = 0, r = (int)s.size() - 1;\n    while (l < r) { if (s[l++] != s[r--]) { cout << "NO\\n"; return 0; } }\n    cout << "YES\\n";\n    return 0;\n}\n`,
      c: `#include <stdio.h>\n#include <ctype.h>\n#include <string.h>\nint main() {\n    char raw[100005], s[100005];\n    int n = 0;\n    if (!fgets(raw, sizeof(raw), stdin)) raw[0] = 0;\n    for (int i = 0; raw[i]; i++) if (isalnum((unsigned char)raw[i])) s[n++] = tolower((unsigned char)raw[i]);\n    for (int l = 0, r = n - 1; l < r; l++, r--) if (s[l] != s[r]) { printf("NO\\n"); return 0; }\n    printf("YES\\n");\n    return 0;\n}\n`,
    },
  },
  {
    keywords: ["fibonacci", "fib"],
    title: "Nth Fibonacci Number",
    difficulty: "easy",
    problemStatement: "Given an integer N, print the Nth Fibonacci number where F(0) = 0, F(1) = 1, and F(N) = F(N-1) + F(N-2).",
    inputFormat: "A single integer N.",
    outputFormat: "A single integer F(N).",
    constraints: ["0 <= N <= 50"],
    examples: [
      { input: "6", output: "8", explanation: "0, 1, 1, 2, 3, 5, 8" },
      { input: "0", output: "0", explanation: "Base case F(0) = 0" },
    ],
    testCases: [
      { input: "6", expectedOutput: "8", isSample: true },
      { input: "0", expectedOutput: "0", isSample: true },
      { input: "1", expectedOutput: "1", isSample: false },
      { input: "10", expectedOutput: "55", isSample: false },
      { input: "20", expectedOutput: "6765", isSample: false },
    ],
    starterCodes: { ...DEFAULT_STARTERS_BY_LANG },
    referenceCodes: {
      python: `import sys\nn = int(sys.stdin.read().strip())\na, b = 0, 1\nfor _ in range(n):\n    a, b = b, a + b\nprint(a)\n`,
      javascript: `const fs = require("fs");\nconst n = Number(fs.readFileSync(0, "utf8").trim());\nlet a = 0n, b = 1n;\nfor (let i = 0; i < n; i++) [a, b] = [b, a + b];\nconsole.log(a.toString());\n`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        long a = 0, b = 1;\n        for (int i = 0; i < n; i++) { long t = a + b; a = b; b = t; }\n        System.out.println(a);\n    }\n}\n`,
      cpp: `#include <iostream>\nusing namespace std;\nint main() {\n    int n; cin >> n;\n    long long a = 0, b = 1;\n    for (int i = 0; i < n; i++) { long long t = a + b; a = b; b = t; }\n    cout << a << "\\n";\n    return 0;\n}\n`,
      c: `#include <stdio.h>\nint main() {\n    int n; scanf("%d", &n);\n    long long a = 0, b = 1;\n    for (int i = 0; i < n; i++) { long long t = a + b; a = b; b = t; }\n    printf("%lld\\n", a);\n    return 0;\n}\n`,
    },
  },
  {
    keywords: ["factorial", "fact"],
    title: "Factorial of N",
    difficulty: "easy",
    problemStatement: "Given a non-negative integer N, compute and print N! (N factorial). Note that 0! = 1.",
    inputFormat: "A single integer N.",
    outputFormat: "A single integer equal to N!.",
    constraints: ["0 <= N <= 20"],
    examples: [
      { input: "5", output: "120", explanation: "5! = 5 × 4 × 3 × 2 × 1 = 120" },
      { input: "0", output: "1", explanation: "By definition 0! = 1" },
    ],
    testCases: [
      { input: "5", expectedOutput: "120", isSample: true },
      { input: "0", expectedOutput: "1", isSample: true },
      { input: "1", expectedOutput: "1", isSample: false },
      { input: "10", expectedOutput: "3628800", isSample: false },
    ],
    starterCodes: { ...DEFAULT_STARTERS_BY_LANG },
    referenceCodes: {
      python: `import sys, math\nprint(math.factorial(int(sys.stdin.read().strip())))\n`,
      javascript: `const fs = require("fs");\nconst n = Number(fs.readFileSync(0, "utf8").trim());\nlet r = 1n;\nfor (let i = 2n; i <= BigInt(n); i++) r *= i;\nconsole.log(r.toString());\n`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        long r = 1;\n        for (int i = 2; i <= n; i++) r *= i;\n        System.out.println(r);\n    }\n}\n`,
      cpp: `#include <iostream>\nusing namespace std;\nint main() {\n    int n; cin >> n;\n    long long r = 1;\n    for (int i = 2; i <= n; i++) r *= i;\n    cout << r << "\\n";\n    return 0;\n}\n`,
      c: `#include <stdio.h>\nint main() {\n    int n; scanf("%d", &n);\n    long long r = 1;\n    for (int i = 2; i <= n; i++) r *= i;\n    printf("%lld\\n", r);\n    return 0;\n}\n`,
    },
  },
]

function matchCurated(query = "") {
  const q = query.toLowerCase().trim()
  if (!q) return CURATED_PROBLEMS[0]
  let best = null
  let bestScore = 0
  for (const p of CURATED_PROBLEMS) {
    let score = 0
    for (const kw of p.keywords) {
      if (q.includes(kw)) score += kw.length
    }
    if (p.title.toLowerCase().includes(q)) score += 20
    if (score > bestScore) {
      bestScore = score
      best = p
    }
  }
  return bestScore > 0 ? best : null
}

async function generateWithGemini(query, difficulty = "easy") {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim()
  if (!apiKey) return null
  const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
  const prompt = `Create ONE LeetCode-style competitive programming problem using standard input (stdin) and standard output (stdout) for: "${query}" (difficulty: ${difficulty}).
Return ONLY raw JSON (no markdown fences) matching this exact shape:
{
  "title": "short title",
  "problemStatement": "clear statement",
  "inputFormat": "exact stdin format",
  "outputFormat": "exact stdout format",
  "constraints": ["constraint 1", "constraint 2"],
  "examples": [{"input": "...", "output": "...", "explanation": "..."}],
  "testCases": [
    {"input": "...", "expectedOutput": "...", "isSample": true, "explanation": "..."},
    {"input": "...", "expectedOutput": "...", "isSample": false}
  ],
  "referenceCodes": {
    "python": "working stdin/stdout python3 code",
    "javascript": "working stdin/stdout node.js code",
    "java": "working stdin/stdout public class Main code",
    "cpp": "working stdin/stdout C++ code",
    "c": "working stdin/stdout C code"
  }
}
Provide at least 2 sample test cases (isSample: true) and 3 hidden test cases (isSample: false).`

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-goog-api-key": apiKey },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 4096 },
    }),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) return null
  const data = await res.json()
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || ""
  const cleaned = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim()
  const parsed = JSON.parse(cleaned)
  if (!parsed?.title || !Array.isArray(parsed?.testCases) || parsed.testCases.length === 0) return null
  return {
    ...parsed,
    difficulty,
    starterCodes: { ...DEFAULT_STARTERS_BY_LANG },
    source: "gemini",
  }
}

export async function fetchOrGenerateCodingProblem({ query = "", difficulty = "easy" } = {}) {
  // Prefer instant, 100%-verified curated match first for well-known prompts
  const matched = matchCurated(query)
  if (matched) {
    return { ...matched, source: "curated" }
  }
  // Otherwise try Gemini API if configured
  try {
    const generated = await generateWithGemini(query, difficulty)
    if (generated) return generated
  } catch (err) {
    console.warn("[assignmentProblemBank] Gemini generation failed:", err.message)
  }
  // Honest fallback to curated default
  return { ...CURATED_PROBLEMS[0], source: "curated_fallback" }
}
