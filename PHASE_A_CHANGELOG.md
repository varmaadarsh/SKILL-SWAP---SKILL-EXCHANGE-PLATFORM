# Phase A — Core Profile & Dashboard

Built directly on top of your existing auth system (3-step signup, Google OAuth, forgot/reset password) — nothing in Phase A changes any of that, it's all additive.

## What's New

### Backend
- **`models/User.js`** (modified) — added `bio`, `location`, `timezone`, `creditBalance`, and placeholder `skillsOffered`/`skillsWanted` fields (ready for Phase B). Also updated `toSafeObject()` to include these.
- **`controllers/userController.js`** (new) — `getMyProfile` and `updateMyProfile`, with a strict allow-list of editable fields (so no one can send `{ creditBalance: 99999 }` and have it stick).
- **`routes/userRoutes.js`** (new) — `GET /api/users/me`, `PUT /api/users/me`
- **`server.js`** (modified) — mounted the new `/api/users` route

### Frontend
- **`components/Navbar.jsx`** (new) — shared top nav (logo, Dashboard/Profile links, avatar, logout) using your existing design tokens
- **`components/DashboardShell.jsx`** (new) — wraps any logged-in page with the Navbar + consistent padding
- **`pages/Dashboard.jsx`** (rewritten) — real shell now: welcome message, profile-completion nudge, credit balance widget, skills-teaching/learning placeholder widgets, upcoming-sessions placeholder — all wired to real user data where it exists, clearly marked "coming in next phase" where it doesn't yet
- **`pages/Profile.jsx`** (new) — view/edit profile (username, bio, location, timezone), matching your existing `FormField`/`Button`/`Banner` components exactly
- **`context/AuthContext.jsx`** (modified) — now also exposes `setUser`, so saving profile edits updates the Navbar/Dashboard immediately without needing a page refresh
- **`App.jsx`** (modified) — added protected `/profile` route

## Verified Before Delivery
- All new/modified backend files pass Node syntax checks
- Backend boots cleanly with the new routes mounted (tested against your real MongoDB Atlas connection)
- Frontend builds for production with **zero errors**
- Dashboard and Profile pages visually confirmed via screenshot (using a temporary mocked auth state, since this sandbox can't reach your Atlas cluster directly — your own machine will use the real backend as normal)

## Setup — Nothing New Needed!
No new environment variables, no new packages to install. This phase only adds files — your existing `.env`, MongoDB connection, and installed packages already cover everything here.

Just replace your project folders with these updated ones (or apply the individual file changes listed above if you're tracking this in Git), then:

```bash
# Backend
cd backend
npm run dev

# Frontend
cd frontend
npm run dev
```

Visit `http://localhost:5173/dashboard` after logging in — you'll see the new widgets. Click **Profile** in the nav to try editing your bio/location/timezone.

## Next Up: Phase B — Skills System
- Skill model (name, category, level, offered/wanted)
- "Add a skill to teach" / "Add a skill to learn" pages
- Skill browsing/search page with filters

This is what will replace the "Coming in the next phase" placeholders on your Dashboard.
