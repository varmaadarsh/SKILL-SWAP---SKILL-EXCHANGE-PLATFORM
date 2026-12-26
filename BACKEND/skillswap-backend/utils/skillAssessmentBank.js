// ---------------------------------------------------------------------------
// Skill-Specific Assessment Bank (Java, Python, React.js, UI/UX)
// Used for Mentor Per-Skill Verification.
// Supports LeetCode-style multi-language coding problems (C, C++, Java, Python,
// JavaScript) executed in a sandboxed backend engine (Judge0 / Piston / VM).
// Hidden test cases NEVER leave the backend.
// ---------------------------------------------------------------------------

export const CODING_LANGUAGES = ["c", "cpp", "java", "python", "javascript"]

export const DEFAULT_STARTERS_BY_LANG = {
  c: `#include <stdio.h>

int main() {
    // Read from stdin and print the result to stdout
    return 0;
}
`,
  cpp: `#include <iostream>
#include <vector>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    // Read from cin and print the result to cout
    return 0;
}
`,
  java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        // Read input and print the result
    }
}
`,
  python: `import sys

def main():
    data = sys.stdin.read().strip()
    # Process data and print the result

if __name__ == "__main__":
    main()
`,
  javascript: `const fs = require("fs");
const input = fs.readFileSync(0, "utf8").trim();
// Process input and print the result with console.log
`,
}

const SKILL_TRACKS = {
  java: {
    label: "Java",
    isTechnical: true,
    supportedLanguages: ["java", "cpp", "c", "python", "javascript"],
    mcqs: [
      {
        id: "j1",
        type: "mcq",
        question: "Which Java collection guarantees unique elements and preserves insertion order?",
        options: ["HashSet", "TreeSet", "LinkedHashSet", "ArrayList"],
        correctIndex: 2,
      },
      {
        id: "j2",
        type: "mcq",
        question: "What happens when a subclass defines a method with the same signature as a non-final method in its superclass?",
        options: ["Method overloading", "Method overriding (runtime polymorphism)", "Compilation error", "Shadowing"],
        correctIndex: 1,
      },
      {
        id: "j3",
        type: "output",
        question: "What is printed by: String a = \"hi\"; String b = new String(\"hi\"); System.out.println(a == b);",
        options: ["true", "false", "hi", "Compilation error"],
        correctIndex: 1,
      },
      {
        id: "j4",
        type: "debugging",
        question: "Why does `finally` normally execute even after a `return` statement inside `try`?",
        options: [
          "Java guarantees `finally` runs before the method exits (barring JVM termination)",
          "`return` is ignored inside `try`",
          "It only executes when an exception is thrown",
          "Only for checked exceptions",
        ],
        correctIndex: 0,
      },
    ],
    coding: {
      id: "java-c1",
      title: "Sum of Even Numbers",
      difficulty: "Easy",
      mode: "stdio",
      prompt: "Given a list of integers on a single line (space-separated), print the sum of all even integers. If no even integer exists, print 0.",
      inputFormat: "A single line containing N space-separated integers (may be empty).",
      outputFormat: "A single integer — the sum of all even numbers.",
      constraints: ["0 <= N <= 10^5", "-10^6 <= a[i] <= 10^6", "Time limit: 2s, Memory limit: 256MB"],
      examples: [
        { input: "1 2 3 4 6", output: "12", explanation: "2 + 4 + 6 = 12" },
        { input: "1 3 5", output: "0", explanation: "No even numbers" },
      ],
      starterCodes: {
        java: DEFAULT_STARTERS_BY_LANG.java,
        python: DEFAULT_STARTERS_BY_LANG.python,
        javascript: DEFAULT_STARTERS_BY_LANG.javascript,
        cpp: DEFAULT_STARTERS_BY_LANG.cpp,
        c: DEFAULT_STARTERS_BY_LANG.c,
      },
      starterCode: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Read integers and print sum of even numbers\n    }\n}\n`,
      samples: [
        { input: "1 2 3 4 6", output: "12" },
        { input: "1 3 5", output: "0" },
      ],
      hidden: [
        { input: "-2 4 -3 10", output: "12" },
        { input: "", output: "0" },
        { input: "100 -100 0 7 8", output: "8" },
      ],
    },
  },
  react: {
    label: "React.js",
    isTechnical: true,
    supportedLanguages: ["javascript", "python", "java", "cpp", "c"],
    mcqs: [
      {
        id: "r1",
        type: "mcq",
        question: "Why should keys in a React list be stable, unique IDs rather than array indices?",
        options: [
          "React throws a syntax error for index keys",
          "Reordering/inserting items can cause incorrect DOM/state reuse",
          "Index keys prevent CSS classes from applying",
          "Keys are sent to the backend API",
        ],
        correctIndex: 1,
      },
      {
        id: "r2",
        type: "debugging",
        question: "A `useEffect(() => { setCount(count + 1) })` has no dependency array. What happens?",
        options: [
          "Runs once on mount",
          "Never runs",
          "Causes an infinite re-render loop",
          "Only runs when `count` reaches 10",
        ],
        correctIndex: 2,
      },
      {
        id: "r3",
        type: "mcq",
        question: "Which hook is best for keeping a mutable value across renders WITHOUT triggering a re-render?",
        options: ["useState", "useRef", "useEffect", "useMemo"],
        correctIndex: 1,
      },
      {
        id: "r4",
        type: "mcq",
        question: "How do you safely update state based on the previous state value in React?",
        options: [
          "setCount(count + 1) multiple times",
          "Mutate state directly",
          "Pass an updater function: setCount(prev => prev + 1)",
          "Call forceUpdate()",
        ],
        correctIndex: 2,
      },
    ],
    coding: {
      id: "react-c1",
      title: "Group Items by Category",
      difficulty: "Medium",
      mode: "stdio",
      prompt: "Given a JSON array of objects `{ \"name\": string, \"category\": string }` on stdin, output a compact JSON object mapping each category to an array of item names in order of appearance.",
      inputFormat: "One line of valid JSON representing an array of `{ name, category }` objects.",
      outputFormat: "Compact JSON object string mapping each category key to its list of names.",
      constraints: ["0 <= items.length <= 1000", "Preserve insertion order of items within each category"],
      examples: [
        {
          input: '[{"name":"A","category":"x"},{"name":"B","category":"y"},{"name":"C","category":"x"}]',
          output: '{"x":["A","C"],"y":["B"]}',
          explanation: "Items A and C belong to category x; B belongs to y.",
        },
        { input: "[]", output: "{}", explanation: "Empty input yields empty object" },
      ],
      starterCodes: {
        javascript: DEFAULT_STARTERS_BY_LANG.javascript,
        python: DEFAULT_STARTERS_BY_LANG.python,
        c: DEFAULT_STARTERS_BY_LANG.c,
        cpp: DEFAULT_STARTERS_BY_LANG.cpp,
        java: DEFAULT_STARTERS_BY_LANG.java,
      },
      starterCode: `const fs = require("fs");\nconst items = JSON.parse(fs.readFileSync(0, "utf8").trim() || "[]");\n// Group item.name by item.category and print JSON.stringify(result)\n`,
      samples: [
        { input: '[{"name":"A","category":"x"},{"name":"B","category":"y"},{"name":"C","category":"x"}]', output: '{"x":["A","C"],"y":["B"]}' },
      ],
      hidden: [
        { input: "[]", output: "{}" },
        { input: '[{"name":"One","category":"a"},{"name":"Two","category":"a"}]', output: '{"a":["One","Two"]}' },
      ],
    },
  },
  python: {
    label: "Python",
    isTechnical: true,
    supportedLanguages: ["python", "javascript", "java", "cpp", "c"],
    mcqs: [
      {
        id: "p1",
        type: "output",
        question: "What is the output of `[x * x for x in range(4) if x % 2 == 0]`?",
        options: ["[0, 4]", "[0, 1, 4, 9]", "[2, 4]", "[0, 2]"],
        correctIndex: 0,
      },
      {
        id: "p2",
        type: "debugging",
        question: "Why is `def add(item, target=[]):` usually considered a bug in Python?",
        options: [
          "Lists cannot be function parameters",
          "Default mutable arguments are shared across calls",
          "It raises TypeError on the first call",
          "It only accepts strings",
        ],
        correctIndex: 1,
      },
      {
        id: "p3",
        type: "mcq",
        question: "Which built-in type is immutable in Python?",
        options: ["list", "dict", "set", "tuple"],
        correctIndex: 3,
      },
      {
        id: "p4",
        type: "mcq",
        question: "What does the `with` statement guarantee when opening a file?",
        options: [
          "The file is cached in RAM",
          "The context manager closes the resource even if an exception occurs",
          "The file is encrypted automatically",
          "It reads lines in parallel",
        ],
        correctIndex: 1,
      },
    ],
    coding: {
      id: "py-c1",
      title: "Unique Word Count",
      difficulty: "Easy",
      mode: "stdio",
      prompt: "Given a line of text on stdin, print the count of distinct case-insensitive words separated by whitespace.",
      inputFormat: "A single line of text (may be empty).",
      outputFormat: "A single integer representing the number of unique words.",
      constraints: ["0 <= length(text) <= 10^5", "Treat words case-insensitively"],
      examples: [
        { input: "Hello hello world", output: "2", explanation: "Distinct words: hello, world" },
        { input: "one two three", output: "3", explanation: "All three words are unique" },
      ],
      starterCodes: {
        python: DEFAULT_STARTERS_BY_LANG.python,
        javascript: DEFAULT_STARTERS_BY_LANG.javascript,
        c: DEFAULT_STARTERS_BY_LANG.c,
        cpp: DEFAULT_STARTERS_BY_LANG.cpp,
        java: DEFAULT_STARTERS_BY_LANG.java,
      },
      starterCode: `import sys\ntext = sys.stdin.read().strip()\n# Print unique case-insensitive word count\n`,
      samples: [
        { input: "Hello hello world", output: "2" },
        { input: "one two three", output: "3" },
      ],
      hidden: [
        { input: "", output: "0" },
        { input: "A a  a B", output: "2" },
        { input: "Skill swap SKILL", output: "2" },
      ],
    },
  },
  uiux: {
    label: "UI/UX Design",
    isTechnical: false,
    supportedLanguages: [],
    mcqs: [
      {
        id: "u1",
        type: "mcq",
        question: "What is the WCAG AA minimum contrast ratio for normal body text?",
        options: ["2.0:1", "3.0:1", "4.5:1", "10.0:1"],
        correctIndex: 2,
      },
      {
        id: "u2",
        type: "mcq",
        question: "What is the primary goal of low-fidelity wireframing before visual polish?",
        options: [
          "Choosing final brand gradients",
          "Validating layout, hierarchy, and user flows quickly before heavy investment",
          "Writing production CSS",
          "Animating micro-interactions",
        ],
        correctIndex: 1,
      },
      {
        id: "u3",
        type: "mcq",
        question: "In usability testing, what should a facilitator avoid saying?",
        options: [
          "\"Think aloud as you go.\"",
          "\"Click the green Save button in the top-right corner.\"",
          "\"What did you expect to happen?\"",
          "\"Show me how you would complete this task.\"",
        ],
        correctIndex: 1,
      },
      {
        id: "u4",
        type: "mcq",
        question: "What does Fitts's Law suggest for interactive mobile buttons?",
        options: [
          "Smaller buttons are faster to tap",
          "Larger, closer touch targets are faster and easier to tap accurately",
          "All buttons must be circular",
          "Place primary actions farthest from the thumb",
        ],
        correctIndex: 1,
      },
      {
        id: "u5",
        type: "mcq",
        question: "What is the difference between UX and UI?",
        options: [
          "They are identical terms",
          "UX covers the end-to-end experience & flows; UI covers visual interface & interactive components",
          "UI is only backend APIs",
          "UX only means typography",
        ],
        correctIndex: 1,
      },
    ],
    coding: null,
  },
}

export function resolveSkillTrack(skillTitle = "", category = "", skillType = null) {
  const haystack = `${skillTitle} ${category}`.toLowerCase()
  if (skillType === "non-technical" || /ui\/?ux|figma|design|music|guitar|cooking|speaking|fitness|language/.test(haystack)) {
    return SKILL_TRACKS.uiux
  }
  if (/java\b/.test(haystack) && !/javascript/.test(haystack)) return SKILL_TRACKS.java
  if (/react/.test(haystack)) return SKILL_TRACKS.react
  if (/python|django|flask|pandas|machine learning|ai/.test(haystack)) return SKILL_TRACKS.python
  return null
}

export function getTrackPublicAssessment(track) {
  return {
    trackLabel: track.label,
    isTechnical: track.isTechnical,
    supportedLanguages: track.supportedLanguages || [],
    mcqs: track.mcqs.map(({ id, type, question, options }) => ({ id, type, question, options })),
    coding: track.coding
      ? {
          id: track.coding.id,
          title: track.coding.title,
          difficulty: track.coding.difficulty || "Easy",
          mode: track.coding.mode || "stdio",
          prompt: track.coding.prompt,
          inputFormat: track.coding.inputFormat || "",
          outputFormat: track.coding.outputFormat || "",
          constraints: track.coding.constraints || [],
          examples: track.coding.examples || [],
          languages: track.supportedLanguages || CODING_LANGUAGES,
          starterCodes: track.coding.starterCodes || DEFAULT_STARTERS_BY_LANG,
          starterCode: track.coding.starterCode,
          samples: track.coding.samples,
          hiddenCount: (track.coding.hidden || []).length,
        }
      : null,
  }
}
