# Fix: AI-generated (and manually-created) practice tasks now use stdin/stdout for every language

## The bug
Your C++ task failed with "Failed — Case 1" / "Your Output: 0" because the test
case data was JSON (`{"arr":[1,2,3,2,4,2],"target":2}`) but your C++ starter
code read plain stdin (`cin >> n`). `cin` hit `{` and silently failed, so `n`
stayed `0` and nothing ran.

## Root cause
Two things generated tasks around the old JS-only `solve(input)` / JSON
convention, while the actual execution engine (`utils/codeSandbox.js`, which
already prioritizes Piston/Judge0 for real multi-language compilation) has
always expected test cases to be **plain stdin/stdout text** - that contract
is even documented in the `PracticeTask` and `CodingQuestion` model comments
already ("raw stdin string" / "raw expected stdout"). Nothing enforced it at
the two places tasks actually get created:

1. **`utils/aiQuestionGenerator.js`** (AI-suggested questions, used by
   `practiceController.js`'s `/api/practice/ai/suggest-questions`) - the
   prompt told Gemini to write a `solve(input)` function and JSON-encode
   every test case.
2. **`MentorDashboard.jsx`'s manual task form** - defaulted to the same
   `function solve(nums) {...}` starter code, with placeholders like
   `Input e.g. [1,2,3]` actively steering mentors toward JSON even when
   typing a task by hand.

Worth noting: self-validation was also silently inconsistent before this fix
- it called `runTests()` without specifying a language, which (when Piston
was reachable) ran the JS reference solution through Piston expecting stdout,
but the reference solution never printed anything (`solve` was defined but
never called) - so validation only "worked" by accident, when Piston happened
to be unavailable and execution fell through to the JS-only Docker/vm path
that actually understands `solve(input)`. Fixing the contract fixes this too.

## Fix
Both places now speak the same language as the actual grading engine:

- **`aiQuestionGenerator.js`**: the prompt now asks for real, runnable Node.js
  programs (read `process.stdin`, `console.log` the answer) and test cases as
  raw stdin/stdout text - explicit examples given so the model doesn't drift
  back to JSON. Self-validation now explicitly passes `language: "javascript"`
  to `runTests()`, so it's verified through the exact same Piston path a real
  learner submission takes, not a different one.
- **`MentorDashboard.jsx`**: default starter code and the test case
  input/output placeholders now match the same stdin/stdout convention, and
  the section label states the contract plainly instead of the ambiguous
  "stdin / function parameter" wording.

## What this does NOT fix
- **Tasks already created before this change** keep whatever test case format
  they were made with. If any existing task was made with JSON-style test
  cases, it'll still break the same way for non-JS languages - this fix only
  changes what gets generated going forward. Re-creating a task (via AI or
  manually) after deploying this fix produces a correct one.
- **Per-language starter code.** Both paths still generate/default to a single
  JavaScript starter template. That's fine — the test case data itself is now
  language-agnostic plain text, so a learner picking C++/Python/Java can
  still write their own solution from scratch and it'll be graded correctly
  (this is exactly what you were doing when you hit the original bug). Actual
  per-language starter boilerplate (a C++ stdin template, a Python one, etc.)
  is a separate, larger feature - the model already has a `starterCodes`
  array field ready for it (see `CodingQuestion.js` / `PracticeTask.js`), it's
  just not populated yet. Worth doing as a follow-up if per-language starter
  code matters to you, but it wasn't required to fix this bug.

## Verified before delivery
- `node --check` passed on `aiQuestionGenerator.js` individually, and on
  every other backend `.js` file in the tree (full re-sweep after the change,
  not just the touched file).
- Bracket-balance check on `MentorDashboard.jsx` after editing (1547 lines -
  large file, worth double-checking a targeted edit didn't drop a brace).
- Confirmed `runTests()`'s actual parameter name is `language` (matches what
  the rewritten `aiQuestionGenerator.js` now passes) by re-reading
  `codeSandbox.js`'s signature directly, not from memory.
- **Not verified here** (no `GEMINI_API_KEY`, no network, no Piston reachable
  in this sandbox): an actual live generation + self-validation round trip.
  Please test this first — generate a fresh AI question for a topic, and
  confirm both the JS reference solution and the resulting task's test cases
  now read as expected. Then try solving that same generated task in C++ or
  Python from the Online Judge view to confirm the original bug is gone.

## Files in this zip
```
BACKEND/skillswap-backend/utils/aiQuestionGenerator.js   (rewritten)
FRONTEND/skillswap-frontend/src/pages/MentorDashboard.jsx (targeted edit - default starter code + test case placeholders/label only)
```
Drop these two files into your existing project at the same relative paths -
nothing else needs to change, no new dependencies, no route changes.

## Update — after "0 candidates passed" was reported

Two follow-up fixes to `aiQuestionGenerator.js`:

1. **Diagnostic logging added.** `selfValidate` was silently discarding every
   rejected candidate with no trace of *why*. It now `console.warn`s a
   specific reason for each rejection: malformed shape, a `runTests` throw,
   landing on the `docker`/`vm` engine (see #2 below), a fatal error, or - for
   a genuine wrong-answer - the exact first failing case (input/expected/
   actual). **Please check your backend terminal after clicking "Suggest"
   and paste what it logs** - that will say definitively which of the two
   causes below (or something else) is happening.

2. **A real regression, most likely the actual cause.** The reference
   solutions I generate are now stdin/stdout programs with no `solve`
   function. If Piston is slow/rate-limited/unreachable for even one call
   during validation, `runTests` silently falls through to the Docker/vm
   fallback - which still only understands the *old* `solve(input)`
   convention, and would reject every candidate with "must define a function
   named solve". The new logging specifically calls this out (distinctly
   from a genuine wrong-answer) when it happens, so it's no longer
   indistinguishable from the AI actually being wrong.

3. **Tightened the prompt** with an explicit warning about the most likely
   failure mode (the AI's program output and its own hand-typed "expected
   output" not matching character-for-character) plus one fully worked
   example showing the required precision, to reduce genuine AI mistakes
   under the harder stdin/stdout format.

None of this was verified live (still no Piston/Gemini access in this
sandbox) - the backend console output after your next attempt will tell us
which of these is actually happening, and I can target the real fix from
there instead of guessing further.
