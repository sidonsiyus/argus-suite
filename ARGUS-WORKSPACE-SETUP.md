# Argus Workspace — Setup & Go-Live Guide

Argus Workspace (`/workspace`) is a guest-booking, usage-aware session portal
integrated into madebysid.space. There is **no client login**: visitors book
with name + email only and get a confirmation email with a private manage
link (`/workspace/booking/<code>?token=…`) to view/cancel. The only login is
the admin's (`/workspace/login` → `/workspace/admin`), where Sid manages
bookings, guest clients, projects, files, usage and settings.

Seeded defaults (all editable in Admin → Settings / Usage): Mon–Fri
09:30–17:00 IST (weekends closed), 30/60/90-minute sessions, max 4 bookings/day, 4h minimum
advance, 12h cancel/reschedule cutoffs, capacity 100 units = % of weekly
Claude allowance, estimates 5/10/15 units for 30/60/90 min
(`usage_per_30min = 5` per category), weekly reset Sunday 14:30 IST (automatic).
Admin account: **sgsjawah@gmail.com** (only this email is seeded as admin;
further role changes happen in Admin → Clients).

> Usage tracking is **admin-controlled**. There is no live connection to
> Claude subscription usage and the UI never claims otherwise. Sid records the
> actual percentage read from claude.ai → Settings → Usage in
> Admin → Claude Usage → "Record actual %". The integration boundary is
> `cw_usage_settings` + `cw_usage_transactions`: a future verified official
> integration only has to write actual usage through the same RPCs.

## 1. Environment variables

In Vercel (project `argus-suite`) and locally in `.env.local`
(see `.env.local.example`):

| Variable | Where | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Production + Preview | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production + Preview | Public key; RLS protects data |
| `SUPABASE_SERVICE_ROLE_KEY` | Production (+ Preview if needed) | Server-only, never `NEXT_PUBLIC_`. Used by pre-existing coordinator routes; Argus Workspace itself uses RLS + RPCs |
| `HOSTINGER_MAIL_TOKEN` | Production | Server-only. Sends guest confirmation + admin notification emails via `lib/hostinger-mail.js`. If unset/failing, bookings still succeed and the UI says the email could not be sent |

Without the two public vars, `/workspace` renders with seeded defaults and a
clear "not connected" setup notice; booking stays disabled.
No 500s in the unconfigured state.

## 2. Apply the database migration

Two migrations, idempotent, safe to re-run, in order:

```
supabase/migrations/20261215_argus_workspace.sql
supabase/migrations/20261215_argus_workspace_guest_booking.sql
```

The guest-booking migration drops the `cw_profiles → auth.users` FK (guest
profiles have no auth user), adds `cw_profiles.is_guest` + a unique guest
email index, adds `cw_bookings.guest_token_hash`, and creates the
anon-callable RPCs `cw_create_guest_booking`, `cw_guest_booking` and
`cw_guest_cancel_booking`. Anti-spam: max 3 active bookings and max 2
bookings created per 24h per guest email; the admin email and any
registered-account email are rejected in the guest flow; suspended guests
cannot book; guests can never be promoted to admin. Only the SHA-256 hash
of the manage token is stored.

Apply it to the **existing** Supabase project (SQL Editor paste, or
`supabase db push` if the CLI is linked). It creates only `cw_`-prefixed
tables (15), RLS policies on every table, atomic booking/usage RPCs,
public aggregate views (`cw_public_booked_ranges`,
`cw_public_blocked_periods`, `cw_public_capacity()`), the private
`cw-files` storage bucket + policies, seeds (categories/settings/usage),
backfills `cw_profiles` for existing auth users, and provisions admin for
sgsjawah@gmail.com.

It also fixes two pre-existing security issues:

1. `handle_new_user()` no longer copies `role` from signup metadata
   (role is forced to `student` for mentor-os; Argus Workspace role lives in
   `cw_profiles` and is forced to `client`, admin only for the seeded email).
   The migration header contains an audit query to check for any
   already-escalated mentor-os profiles — it deliberately does not demote
   anyone automatically; review the results manually.
2. `require-coordinator` now denies users with no profile row
   (code change in `src/lib/auth/require-coordinator.ts` + duplicate tree).

Recommended: apply first on a Supabase branch/staging project and run the
acceptance checklist below, then apply to production. Existing
`/appointments`, `/mentor-os`, `/ndt`, `/gtem`, `/propulsion` are untouched;
the only shared-code changes are the middleware route guard addition and the
require-coordinator fix.

## 3. Supabase Auth settings

Dashboard → Authentication:

- **Email confirmations: ON** (admin account hygiene; guests do not use
  Supabase Auth at all).
- **Site URL:** `https://www.madebysid.space`
- **Redirect URLs:** add
  - `https://www.madebysid.space/workspace/auth/callback`
  - `https://madebysid.space/workspace/auth/callback`
  - preview equivalents, e.g. `https://*-<team>.vercel.app/workspace/auth/callback`
  - `http://localhost:3000/workspace/auth/callback` for local dev
- Public sign-up is not used by Argus Workspace anymore (`/workspace/register`
  redirects to the guest booking form; `/workspace/login` accepts admins only
  and signs anyone else straight back out).
- Optional: customise the confirmation/reset email templates with
  "Argus Workspace" branding; configure custom SMTP for deliverability.

## 4. Storage

The migration creates the private bucket `cw-files` (25 MB limit, document +
image mime allowlist). Files live at `<client_id>/<project_id>/<kind>/…`;
storage policies allow only the owning client (first path segment = their
user id) or an admin. Downloads use 10-minute signed URLs. No manual bucket
setup needed; verify in Dashboard → Storage that `cw-files` is **private**.

## 5. Admin provisioning

1. Sign in at `/workspace/login` with **sgsjawah@gmail.com** (the migration
   backfill already granted admin to that email; use Forgot password if
   needed).
2. You land on `/workspace/admin`. Guests appear in Admin → Clients marked
   "Guest (no login)"; suspending a guest blocks further bookings from that
   email.
3. Confirm defaults in Admin → Settings (working days/hours/durations/
   cutoffs), Admin → Settings → Categories (usage per 30 min), and
   Admin → Claude Usage (total capacity, reset schedule, thresholds).
4. Record the current actual Claude usage % from claude.ai → Settings →
   Usage via Admin → Claude Usage → "Record actual %".

## 6. Deploy

Push the `argus-workspace` branch → Vercel preview → run the checklist →
merge to `main` for production. Ensure the env vars above exist for the
Preview environment too (they were production-only at last check), otherwise
the preview shows the setup notice.

## 7. How booking integrity works (for reference)

`cw_create_booking` runs in one transaction: locks the usage-settings row,
validates verified email / not suspended / active category / allowed
duration / IST working hours (incl. per-date overrides) / blocked periods /
minimum advance / max bookings per day / slot overlap / usage capacity
(`available = total − actual − active reservations`), then creates or reuses
the project, booking (`AW-XXXXXXXX`), usage reservation, activity log,
notifications and audit entry. A gist exclusion constraint on active
bookings makes double-booking impossible even under concurrency.
Cancel releases the reservation; completion reconciles estimated vs actual
usage into `cw_usage_transactions` (full history, never overwritten).
All times stored UTC, displayed Asia/Kolkata.

Guest flow: `POST /api/workspace/guest-booking` (zod validation + per-IP
rate limit) calls `cw_create_guest_booking`, then emails the guest a
confirmation with the manage link and emails the admin a short notification,
both via Hostinger (`HOSTINGER_MAIL_TOKEN`). Email failure never fails the
booking; the response/UI report `email_sent` honestly. Guests cannot upload
files or track projects — deliverables are handled by the admin (Admin →
Projects/Files) and shared outside the portal or by email.

Known limits: the per-IP limiter is the existing tracking limiter
(20 requests/minute, database-backed with in-memory fallback); the hard
anti-spam limits are the per-email caps in the RPC.

## 8. Acceptance checklist

Verified locally by static review only (no live Supabase was available during
the build): route/file inventory, import resolution, RPC names/params matched
against the migration, no server-only imports in client components, no mock
data. Build/typecheck/dev-server checks still need to run (see branch notes).

Run these against staging after applying the migration:

- [ ] Public registration → verification email → login → client dashboard
- [ ] Signup metadata role injection (`role: "admin"`) still yields client
- [ ] Admin login (sgsjawah@gmail.com) → `/workspace/admin`; non-admin bounced
- [ ] Landing/availability show slots + capacity without login, no private data
- [ ] Book each category; booking code issued; slot then shows Booked publicly
- [ ] Double-booking same slot (two accounts) → second is rejected
- [ ] Booking beyond remaining capacity → rejected with explanation
- [ ] Cancel releases capacity; inside-cutoff cancel becomes a request
- [ ] Reschedule request → admin approves → new time, capacity unchanged
- [ ] Continue existing project → second session on same project
- [ ] Client uploads submission; admin uploads deliverable; signed downloads
      work; another client cannot access the file URL or project page
- [ ] Admin completes session with actual usage → reserved drops, actual
      rises, transaction history shows reconciliation
- [ ] Record actual % / add / deduct / reset usage → history entries created
- [ ] Settings changes (hours, durations, blocked date, holiday, category
      deactivation) reflected immediately in client calendar/booking
- [ ] Notifications arrive for booking/cancel/reschedule/deliverable/status
- [ ] Reports CSV export downloads; print view renders
- [ ] RLS spot-checks with anon key: cannot read `cw_bookings`,
      `cw_profiles`, `cw_usage_settings`; can read categories/settings and
      `cw_public_capacity()`
- [ ] Mobile layout pass on landing, booking flow, dashboards
- [ ] Existing site regression: `/`, `/ndt`, `/gtem`, `/propulsion`,
      `/appointments`, `/mentor-os` still load and log in
