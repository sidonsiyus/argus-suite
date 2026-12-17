# Professor Console — setup

The instructor console lives on the homepage (`app/page.js`). When a **faculty**
Supabase user signs in (via the top-bar **Instructor** button), the homepage
becomes the console; logged-out visitors see the normal public site. It reuses
the existing `public.is_faculty()` function that already gates MENTOR OS and
Ground School.

## 1. Run the migrations (Supabase → SQL Editor, the `Argus-suite` project)

> Rebuilt 2026-12-17 after the old `sid-lms` project was deleted: mentor-OS,
> attendance, marks, schedules, ticker, tasks and bug-report migrations were
> re-applied to Argus-suite, plus `20261217_instructor_console_rebuild.sql`
> (subjects, notes library, cohort seed).

Run these once, in order. All are idempotent and faculty-only via RLS
(`is_faculty()`); the only public read is *active* ticker announcements.

| # | File | Adds |
|---|------|------|
| 1 | `supabase/migrations/20260924_professor_schedules.sql` | `schedules` — per-day class timetable |
| 2 | `supabase/migrations/20260924_ticker_items.sql` | `ticker_items` — homepage announcements (public read of active) |
| 3 | `supabase/migrations/20260924_attendance.sql` | `attendance_records`, `attendance_days` |
| 4 | `supabase/migrations/20260924_attendance_detail.sql` | absence category / reason / parent-contacted columns |
| 5 | `supabase/migrations/20260925_marks.sql` | `mark_subjects`, `marks` |
| 6 | `supabase/migrations/20260925_tasks.sql` | `tasks` — daily checklist |
| 7 | `supabase/migrations/20261001_bug_reports.sql` | `bug_reports` — site bug reports / tickets (public insert, faculty read) |

If a tool shows a raw *"Could not find the table … in the schema cache"* right
after running a migration, run once: `NOTIFY pgrst, 'reload schema';`

Notes / Ground School (Notes tab) reuse the existing `subjects` / `notes`
tables — no new migration.

## 2. Environment (`.env.local`)

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — already set for the site.
- `OPENROUTER_API_KEY` — enables the timetable OCR (Schedule), the attendance
  photo scan, **and the JARVIS assistant**. Optional `OPENROUTER_VISION_MODEL`
  (OCR model) and `OPENROUTER_ASSISTANT_MODEL` (JARVIS brain, default
  `openai/gpt-4o-mini` — must support tool-calling).
- **FRIDAY voice (TTS)** — free by default (no key): Microsoft Edge neural voice
  `en-IE-EmilyNeural` (Irish female, FRIDAY-style). Change with `EDGE_TTS_VOICE`;
  tune with `EDGE_TTS_RATE` / `EDGE_TTS_PITCH`.
  For a cloned/premium voice set `FISH_AUDIO_API_KEY` (+ optional
  `FISH_AUDIO_VOICE_ID`, `FISH_AUDIO_MODEL`); Fish Audio is used when the key is
  present, else it falls back to Edge, else the browser's own voice.
- `HOSTINGER_MAIL_TOKEN` — **required for the Coordinator tab.** A Hostinger Mail
  API token: in the webmail (mail.hostinger.com) → **Settings → Agentic Mail →
  API Access → Create API token**, copy the value once, and set it here. Stays
  server-side (no `NEXT_PUBLIC_` prefix). Order-scoped: it can only touch your
  own mailboxes. Optional companions:
  - `HOSTINGER_MAILBOX` — the mailbox address to use when the token's order has
    more than one (defaults to the first).
  - `COORDINATOR_EMAIL` — the sender to track (defaults to
    `adityamaddipati9999@gmail.com`).
  - `CONSOLE_TZ` — timezone for "today" (defaults to `Asia/Kolkata`).
  Without the token the Coordinator tab shows a "not connected" note and the
  checklist row is hidden — nothing else breaks.

## 3. Integrations (no setup, but good to know)

- **Google Sheet push** (Attendance → Push to Sheet) defaults to the legacy
  worker `https://argus-attend.jhrishi7.workers.dev/`. It only needs the writer
  **secret**, read from your browser's `argus_writer_secret` (set once via the
  ⚙ in the Mark-day view if missing).
- **Roster** is the shared `students` table, cohort **AERO-2025-28** — the same
  roster used by attendance, marks and MENTOR OS.

## Tools

- **Schedule** — upload the department "Daily Classroom Monitoring Report" image;
  it extracts only *your* periods (NDT / GTEM / Mentoring Hour taught by
  Siddharth), or type the day manually. Drives the greeting + the MIRA deadlines.
- **Ticker** — post announcements into the site news wire (active/expiry).
- **Notes** — categorise & upload course notes (Ground School store).
- **Attendance** — absentee-first daily marking (AUTH/UNAUTH/GROOM/OD/SUSP +
  reason + parent), day lock, OCR scan, analytics + defaulters, exports
  (CSV/DOCX register + defaulter letters, PDF, PNG), Sheet push, WhatsApp, the
  **Report** sub-tab (copyable message + the exact 5-section MH COCKPIT .docx +
  **Email absentees**), and a **Roster → Import student emails** paste box.
  - *Email absentees* (Report tab): pick categories (Authorized / Unauthorized /
    Grooming / Suspended), edit a templated message (`{name} {status} {date}
    {reason} {incharge} {institution}`), preview, confirm, and send one email
    per student via the mailbox (needs `HOSTINGER_MAIL_TOKEN`). Students without
    an email on file are skipped and listed. Emails come from `students.email`,
    loaded via the Roster paste importer (matched by reg number; PII stays in
    Supabase, never in git).
- **Marks** — per-subject grid (CAT-1 / CAT-2 / Model / End-Sem) with editable
  max marks and analytics.
- **Coordinator** — today's emails from the coordinator (via the Hostinger Mail
  API), reply inline (threaded, sent from your mailbox); each reply flags the
  original `\Answered` upstream, so the mailbox is the source of truth. Clears to
  "All done for the day" once every email is answered. Needs `HOSTINGER_MAIL_TOKEN`.
- **Tickets** — bug reports submitted from the site's floating "Report a bug"
  widget (mounted site-wide in `app/layout.js`). Anyone can file one; it's stored
  in `bug_reports` (public insert) and emailed to `BUG_REPORT_TO` (default
  `sidjr.me@gmail.com`) via the mailbox. Faculty view/resolve/delete them here.
- **Checklist rail** — four fixed daily deliverables (MIRA is per-class and its
  deadline advances through the day), a live **coordinator-emails** row (ticks
  when all are replied), plus manual tasks.
- **FRIDAY** — the floating assistant orb (bottom-right), Irish-voiced, addresses
  you as "Boss". Speaks a morning briefing (Overview → "FRIDAY brief"), and you
  talk to it (push-to-talk) or type to: get a **day overview**, read/change the
  **schedule**, tick/add **checklist** tasks, **mark attendance** ("mark Rakesh
  absent, unauthorized"), and read/reply to **coordinator emails**. Changes,
  attendance and emails are confirmed first; the ⚙ panel has per-category
  **"act without asking"** toggles (schedule / checklist / attendance / email)
  with an optional 5-second cancel countdown. Needs `OPENROUTER_API_KEY`.
