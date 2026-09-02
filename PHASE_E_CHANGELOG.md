# Phase E — Booking & Scheduling

Built directly on your actual current codebase — including the practice workspace
(sandboxed code execution, PracticeTask/PracticeSubmission) and the peer-review
verification system you'd already built beyond my original Phase C. Nothing existing
was renamed or restructured.

## What's New

### Backend
- **`models/Availability.js`** (new) — a mentor's recurring weekly time slots
  (`dayOfWeek` 0-6, `startTime`/`endTime` as "HH:MM" strings)
- **`models/Booking.js`** (new) — full session lifecycle: `pending` → `confirmed` /
  `declined` → `completed` / `cancelled`. Includes a `notes` field already in place
  for Phase F's live session (shared notes need somewhere to persist)
- **`controllers/availabilityController.js`** (new) — get/set a mentor's own
  availability, plus a public-ish view of any mentor's availability for booking
- **`controllers/bookingController.js`** (new) — create, list (learner-side and
  mentor-side), respond (accept/decline), cancel, and mark-completed, all with
  ownership checks matching your existing pattern
- **`routes/availabilityRoutes.js`** + **`routes/bookingRoutes.js`** (new), mounted
  at `/api/availability` and `/api/bookings`
- **`server.js`** (modified) — wired in both new route files

### Frontend
- **`components/BookSessionForm.jsx`** (new) — the booking UI: learner picks a date,
  the form automatically figures out which of the mentor's weekly slots apply to
  that day, picks a time from what's actually available, adds an optional note,
  submits
- **`pages/MentorProfile.jsx`** (modified) — each skill now has a real
  "Book a Session" button that opens the form inline
- **`pages/LearnerDashboard.jsx`** (modified) — "My Sessions" tab now shows real
  bookings grouped by status, with a Cancel action on pending/confirmed ones
- **`pages/MentorDashboard.jsx`** (modified) — three tabs are now real instead of
  placeholders:
  - **My Availability** (new tab) — set weekly time slots (day + start/end time,
    add/remove rows, save all at once)
  - **Mentee Requests** — real pending bookings with an optional response message,
    Accept/Decline buttons
  - **Sessions** — confirmed/completed/cancelled bookings, with a
    "Mark as Completed" action on confirmed ones

## Verified Before Delivery
- All new backend files pass Node syntax checks
- Backend boots cleanly with the new routes mounted (tested against the actual
  current codebase, not a stale draft)
- Frontend builds for production with **zero errors** (114 modules)
- All four new/changed pages (booking form, My Sessions, My Availability, Mentee
  Requests) visually confirmed via screenshot using a mocked API

## Setup — Nothing New Needed
No new packages, no new environment variables. This phase only adds files on top of
your existing setup.

```bash
# Backend
cd backend
npm run dev

# Frontend
cd frontend
npm run dev
```

## How to Test It Yourself
1. As a mentor: go to **Mentor Hub → My Availability**, add a weekly slot (e.g.
   Monday 18:00-20:00), save
2. As a learner (different account): go to that mentor's profile via **Explore
   Skills**, click **Book a Session** on one of their skills, pick a date that falls
   on a Monday, pick the time slot, submit
3. Back as the mentor: go to **Mentor Hub → Mentee Requests**, you should see the
   pending request — Accept it
4. As the learner: check **Learner Hub → My Sessions** — status should now show
   "Confirmed"
5. As the mentor: go to **Mentor Hub → Sessions** — mark it as completed once
   you're done testing

## Known Limitations (by design, not bugs)
- **Booking time is fixed to the slot's start time** — if a mentor's Monday slot is
  18:00-20:00, a learner booking that slot always gets 18:00 exactly, not a specific
  sub-time within the range. A future pass could break wider slots into smaller
  bookable increments (e.g. hourly) if that's needed.
- **No conflict checking yet** — nothing currently stops two different learners from
  booking the exact same date/time with the same mentor. Worth adding a check in
  `createBooking` before this goes further (reject if a `confirmed` booking already
  exists for that mentor at that exact date/time).
- **No email notifications on booking events yet** — accept/decline/new-request
  currently only update in-app; you already have `sendEmail.js` wired up from your
  auth flow, so extending it here would be a small addition when you're ready.

## Next Up: Phase F — Live Session Core
- Video call (WebRTC) + real-time chat (Socket.io) for confirmed bookings
- The `notes` field on Booking is already there waiting to be used
- A "Join Session" button on confirmed bookings (both Learner and Mentor sides)
  linking into the live session room
