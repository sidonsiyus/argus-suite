# Claude Workspace — Deployment & Setup Guide

## 1. Environment Variables (`.env.local` / Vercel Project Settings)
Add the following environment variables (see `.env.local.example`):
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase public anon key
- `SUPABASE_SERVICE_ROLE_KEY` — Server-only service role key (never prefix with `NEXT_PUBLIC_`)
- `NEXT_PUBLIC_SITE_URL` — Canonical deployment URL (used for email verification & password reset callbacks)

## 2. Database Migration
Run the migration in Supabase SQL Editor (or `supabase db push`):
- `supabase/migrations/20261215_claude_workspace_init.sql`

This migration safely extends `public.profiles`, hardens `public.handle_new_user()` so public signups always default to `client`, creates `user_roles`, `work_categories` (seeded with Coursework, Book Work, PowerPoint Presentations, and Other Work), `availability_settings`, `availability_slots`, `blocked_periods`, `projects`, `bookings`, `admin_notes`, `project_files`, `project_activity_logs`, `claude_usage_settings`, `claude_usage_reservations`, `claude_usage_transactions`, `cw_notifications`, `cw_audit_logs`, the private storage bucket `claude-workspace-files`, RLS policies, and atomic PostgreSQL RPC functions (`cw_get_capacity_summary`, `cw_get_booked_windows`, `cw_create_booking_atomic`, `cw_cancel_booking_atomic`, `cw_reconcile_booking_atomic`).

## 3. Provisioning Administrator Access
Public registration (`/workspace/register`) never grants administrator privileges. To provision your administrator account in Supabase SQL Editor:

```sql
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'
FROM auth.users
WHERE email = 'YOUR-ADMIN-EMAIL@example.com'
ON CONFLICT (user_id) DO UPDATE SET role = 'admin';

UPDATE public.profiles
SET role = 'admin'
WHERE id = (SELECT id FROM auth.users WHERE email = 'YOUR-ADMIN-EMAIL@example.com');
```

## 4. Supabase Auth Redirect URLs
In Supabase Dashboard → Authentication → URL Configuration, add:
- `https://YOUR-DOMAIN/workspace/auth/callback`
- `http://localhost:3000/workspace/auth/callback`
