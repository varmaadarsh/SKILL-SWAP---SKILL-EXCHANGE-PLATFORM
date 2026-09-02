# AI Question Generator — merge notes

This zip contains only the files that changed to bring the "Suggest with AI"
practice-question feature from the separate AI-coding-test build into your
current SkillSwap project. Extract it into your project root (the folder
that contains `BACKEND/` and `FRONTEND/`) and let it overwrite the matching
paths.

## Files in this zip

- `BACKEND/skillswap-backend/utils/aiQuestionGenerator.js` — **new file**.
  Calls Claude to draft LeetCode-style problems, then actually runs each
  candidate's reference solution through your existing sandbox
  (`codeSandbox.js` / Judge0) against its own test cases before returning
  it — bad AI suggestions get thrown out automatically.
- `BACKEND/skillswap-backend/controllers/practiceController.js` — added the
  `suggestAIQuestions` endpoint and a `source` field ("manual" | "ai") on
  `createTask`. Everything else (judge grading, analytics, leaderboard,
  submissions, etc.) is untouched.
- `BACKEND/skillswap-backend/routes/practiceRoutes.js` — added
  `POST /api/practice/ai/suggest-questions`.
- `BACKEND/skillswap-backend/models/PracticeTask.js` — added the `source`
  field to the schema.
- `BACKEND/skillswap-backend/.env.example` — documents the new
  `ANTHROPIC_API_KEY` variable.
- `FRONTEND/skillswap-frontend/src/pages/MentorDashboard.jsx` — the
  "Assign Practice" form (code tasks) now has a "✨ Suggest with AI" panel:
  mentor enters a topic, gets back a few validated candidate problems, and
  "Use this" drops one straight into the title/instructions/starter
  code/test case fields.

## One setup step

Add your key to `BACKEND/skillswap-backend/.env` (not `.env.example`):

```
ANTHROPIC_API_KEY=sk-ant-...
```

Without it, the "Suggest" button returns a clear error message but nothing
else in the app is affected.
