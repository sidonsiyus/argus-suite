-- ==========================================================================
-- CLAUDE WORKSPACE: Complete Production Schema, RLS, Storage & Atomic RPCs
-- Migration: 20261215_claude_workspace_init.sql
-- Non-destructive integration into existing ARGUS / Supabase database
-- ==========================================================================

-- --------------------------------------------------------------------------
-- 1. Extend Profiles & Create User Roles (Safe Non-Destructive Upgrade)
-- --------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT false;

-- Safely update role CHECK constraint on public.profiles to include 'client'
DO $$
DECLARE
  c_name TEXT;
BEGIN
  SELECT conname INTO c_name
  FROM pg_constraint
  WHERE conrelid = 'public.profiles'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%role%';

  IF c_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.profiles DROP CONSTRAINT %I', c_name);
  END IF;

  ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_role_check
    CHECK (role IN ('client', 'student', 'instructor', 'admin'));
END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'client' CHECK (role IN ('client', 'admin')),
  assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);

-- Backfill user_roles for existing profiles safely
INSERT INTO public.user_roles (user_id, role)
SELECT
  p.id,
  CASE WHEN p.role IN ('admin', 'instructor') THEN 'admin' ELSE 'client' END
FROM public.profiles p
ON CONFLICT (user_id) DO NOTHING;

-- Backfill profile email from auth.users where missing
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE u.id = p.id AND (p.email IS NULL OR p.email = '');

-- Helper: Recursion-safe admin check (never trusts client-supplied metadata)
CREATE OR REPLACE FUNCTION public.cw_is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    LEFT JOIN public.user_roles ur ON ur.user_id = p.id
    WHERE p.id = auth.uid()
      AND p.is_suspended = false
      AND (
        ur.role = 'admin'
        OR p.role IN ('admin', 'instructor')
      )
  );
$$;

GRANT EXECUTE ON FUNCTION public.cw_is_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.cw_is_not_suspended()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT NOT is_suspended FROM public.profiles WHERE id = auth.uid()),
    true
  );
$$;

GRANT EXECUTE ON FUNCTION public.cw_is_not_suspended() TO authenticated;

-- Harden handle_new_user() trigger:
-- Public signups ALWAYS receive 'client' role (or 'student' only if reg_no is present).
-- Public users can NEVER self-assign 'admin' or 'instructor' via signup metadata.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reg_no TEXT;
  v_profile_role TEXT;
  v_full_name TEXT;
  v_phone TEXT;
BEGIN
  v_reg_no := NULLIF(trim(COALESCE(new.raw_user_meta_data ->> 'reg_no', '')), '');
  v_full_name := trim(COALESCE(new.raw_user_meta_data ->> 'full_name', ''));
  v_phone := NULLIF(trim(COALESCE(new.raw_user_meta_data ->> 'phone', '')), '');

  IF v_reg_no IS NOT NULL THEN
    v_profile_role := 'student';
  ELSE
    v_profile_role := 'client';
  END IF;

  INSERT INTO public.profiles (id, full_name, reg_no, role, email, phone)
  VALUES (new.id, v_full_name, v_reg_no, v_profile_role, new.email, v_phone)
  ON CONFLICT (id) DO UPDATE
    SET email = COALESCE(EXCLUDED.email, public.profiles.email),
        full_name = CASE WHEN COALESCE(public.profiles.full_name, '') = '' THEN EXCLUDED.full_name ELSE public.profiles.full_name END,
        phone = COALESCE(public.profiles.phone, EXCLUDED.phone);

  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, 'client')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- --------------------------------------------------------------------------
-- 2. Work Categories
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.work_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  examples TEXT[] NOT NULL DEFAULT '{}',
  icon TEXT NOT NULL DEFAULT 'Briefcase',
  color TEXT NOT NULL DEFAULT '#062820',
  default_estimated_usage NUMERIC(10,2) NOT NULL DEFAULT 10 CHECK (default_estimated_usage >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_work_categories_active_sort ON public.work_categories(is_active, sort_order);

INSERT INTO public.work_categories (slug, name, description, examples, icon, color, default_estimated_usage, sort_order, is_active)
VALUES
  (
    'coursework',
    'Coursework',
    'Structured academic coursework, technical reports, case studies and guided problem solving.',
    ARRAY[
      'Academic assignments',
      'Research assistance',
      'Lab reports',
      'Case studies',
      'Subject-related documentation',
      'Academic problem solving',
      'Technical documentation'
    ],
    'GraduationCap',
    '#062820',
    10,
    1,
    true
  ),
  (
    'book-work',
    'Book Work',
    'End-to-end manuscript drafting, textbook authoring, structural editing, formatting and citations.',
    ARRAY[
      'Textbook development',
      'Chapter writing',
      'Editing and proofreading',
      'Book formatting',
      'References and research',
      'Manuscript development',
      'Educational content creation'
    ],
    'BookOpen',
    '#059669',
    18,
    2,
    true
  ),
  (
    'powerpoint-presentations',
    'PowerPoint Presentations',
    'Executive, academic and research slide decks designed for clarity, visual polish and narrative flow.',
    ARRAY[
      'Academic presentations',
      'Research presentations',
      'Professional presentations',
      'Slide content development',
      'Presentation redesign',
      'Slide formatting',
      'Visual improvement'
    ],
    'Presentation',
    '#0284c7',
    12,
    3,
    true
  ),
  (
    'other-work',
    'Other Work',
    'Custom research, analytical reports, Excel modelling, structured documentation and bespoke projects.',
    ARRAY[
      'Research projects',
      'Reports',
      'Documentation',
      'Excel work',
      'Project assistance',
      'Professional tasks',
      'Custom requests'
    ],
    'Sparkles',
    '#d97706',
    10,
    4,
    true
  )
ON CONFLICT (slug) DO NOTHING;

-- --------------------------------------------------------------------------
-- 3. Availability Settings, Custom Date Slots & Blocked Periods
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.availability_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  portal_name TEXT NOT NULL DEFAULT 'Claude Workspace',
  logo_url TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  contact_email TEXT DEFAULT '',
  contact_phone TEXT DEFAULT '',
  contact_notes TEXT DEFAULT 'Sessions are conducted in Indian Standard Time (IST / Asia/Kolkata).',
  working_hours JSONB NOT NULL DEFAULT '{
    "monday":    {"enabled": true,  "start": "09:00", "end": "20:00", "breaks": [{"start": "13:00", "end": "14:00", "label": "Midday Break"}]},
    "tuesday":   {"enabled": true,  "start": "09:00", "end": "20:00", "breaks": [{"start": "13:00", "end": "14:00", "label": "Midday Break"}]},
    "wednesday": {"enabled": true,  "start": "09:00", "end": "20:00", "breaks": [{"start": "13:00", "end": "14:00", "label": "Midday Break"}]},
    "thursday":  {"enabled": true,  "start": "09:00", "end": "20:00", "breaks": [{"start": "13:00", "end": "14:00", "label": "Midday Break"}]},
    "friday":    {"enabled": true,  "start": "09:00", "end": "20:00", "breaks": [{"start": "13:00", "end": "14:00", "label": "Midday Break"}]},
    "saturday":  {"enabled": true,  "start": "10:00", "end": "17:00", "breaks": [{"start": "13:00", "end": "13:30", "label": "Break"}]},
    "sunday":    {"enabled": false, "start": "10:00", "end": "14:00", "breaks": []}
  }'::jsonb,
  allowed_durations INTEGER[] NOT NULL DEFAULT ARRAY[30, 45, 60, 90, 120],
  default_duration_minutes INTEGER NOT NULL DEFAULT 60,
  allow_custom_duration BOOLEAN NOT NULL DEFAULT true,
  slot_interval_minutes INTEGER NOT NULL DEFAULT 30,
  max_bookings_per_day INTEGER NOT NULL DEFAULT 6,
  min_advance_hours INTEGER NOT NULL DEFAULT 2,
  cancellation_deadline_hours INTEGER NOT NULL DEFAULT 12,
  allow_client_reschedule BOOLEAN NOT NULL DEFAULT true,
  reschedule_deadline_hours INTEGER NOT NULL DEFAULT 12,
  cancellation_policy TEXT NOT NULL DEFAULT 'Clients may request cancellation at least 12 hours before session start. Reserved Claude capacity is released automatically upon cancellation.',
  rescheduling_policy TEXT NOT NULL DEFAULT 'Rescheduling requests can be submitted at least 12 hours prior to the confirmed session time, subject to calendar and Claude capacity availability.',
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.availability_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.availability_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_date DATE UNIQUE NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT true,
  start_time TIME,
  end_time TIME,
  break_periods JSONB NOT NULL DEFAULT '[]'::jsonb,
  custom_durations INTEGER[],
  max_bookings_override INTEGER,
  note TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_availability_slots_date ON public.availability_slots(slot_date);

CREATE TABLE IF NOT EXISTS public.blocked_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  block_type TEXT NOT NULL DEFAULT 'BLOCKED' CHECK (block_type IN ('HOLIDAY', 'BREAK', 'BLOCKED', 'MAINTENANCE')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  all_day BOOLEAN NOT NULL DEFAULT true,
  start_time TIME,
  end_time TIME,
  reason TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_blocked_periods_dates ON public.blocked_periods(start_date, end_date);

-- --------------------------------------------------------------------------
-- 4. Projects & Bookings
-- --------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.cw_project_seq START 1001;
CREATE SEQUENCE IF NOT EXISTS public.cw_booking_seq START 1001;
CREATE SEQUENCE IF NOT EXISTS public.cw_usage_tx_seq START 1001;

CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_code TEXT UNIQUE NOT NULL DEFAULT ('CW-PRJ-' || nextval('public.cw_project_seq')::TEXT),
  client_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.work_categories(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Requested' CHECK (
    status IN (
      'Requested',
      'Confirmed',
      'Scheduled',
      'In Progress',
      'Awaiting Client Information',
      'Under Review',
      'Completed',
      'Cancelled'
    )
  ),
  estimated_duration_minutes INTEGER NOT NULL DEFAULT 60 CHECK (estimated_duration_minutes > 0),
  actual_duration_minutes INTEGER NOT NULL DEFAULT 0 CHECK (actual_duration_minutes >= 0),
  estimated_usage NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (estimated_usage >= 0),
  actual_usage NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (actual_usage >= 0),
  client_visible_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_projects_client ON public.projects(client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_status ON public.projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_category ON public.projects(category_id);

CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code TEXT UNIQUE NOT NULL DEFAULT ('CW-BK-' || nextval('public.cw_booking_seq')::TEXT),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.work_categories(id) ON DELETE RESTRICT,
  booking_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  estimated_usage NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (estimated_usage >= 0),
  actual_usage NUMERIC(10,2) CHECK (actual_usage IS NULL OR actual_usage >= 0),
  status TEXT NOT NULL DEFAULT 'Confirmed' CHECK (
    status IN (
      'Pending',
      'Confirmed',
      'Scheduled',
      'In Progress',
      'Completed',
      'Cancelled',
      'Reschedule Requested',
      'Cancellation Requested'
    )
  ),
  requirements_summary TEXT,
  client_notes TEXT,
  reschedule_requested_date DATE,
  reschedule_requested_start_time TIME,
  reschedule_requested_end_time TIME,
  reschedule_reason TEXT,
  cancellation_reason TEXT,
  cancelled_at TIMESTAMPTZ,
  cancelled_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  is_manual_admin_booking BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_at > start_at),
  CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_bookings_date_status ON public.bookings(booking_date, status);
CREATE INDEX IF NOT EXISTS idx_bookings_client ON public.bookings(client_id, booking_date DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_project ON public.bookings(project_id, booking_date DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_start_end ON public.bookings(start_at, end_at) WHERE status NOT IN ('Cancelled');

-- --------------------------------------------------------------------------
-- 5. Admin Private Notes, Project Files & Immutable Activity Logs
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (project_id IS NOT NULL OR booking_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_admin_notes_project ON public.admin_notes(project_id);
CREATE INDEX IF NOT EXISTS idx_admin_notes_booking ON public.admin_notes(booking_id);

CREATE TABLE IF NOT EXISTS public.project_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  client_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_kind TEXT NOT NULL CHECK (file_kind IN ('SUBMISSION', 'DRAFT', 'REVISION', 'DELIVERABLE')),
  file_name TEXT NOT NULL,
  file_size BIGINT NOT NULL CHECK (file_size >= 0),
  mime_type TEXT NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_files_project ON public.project_files(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_project_files_client ON public.project_files(client_id);

CREATE TABLE IF NOT EXISTS public.project_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  activity_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_name TEXT,
  actor_role TEXT NOT NULL DEFAULT 'system',
  is_client_visible BOOLEAN NOT NULL DEFAULT true,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_activity_project ON public.project_activity_logs(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_project_activity_created ON public.project_activity_logs(created_at DESC);

-- --------------------------------------------------------------------------
-- 6. Claude Usage Management System
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.claude_usage_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  unit_label TEXT NOT NULL DEFAULT 'Claude Units',
  total_capacity NUMERIC(12,2) NOT NULL DEFAULT 200 CHECK (total_capacity >= 0),
  actual_consumed NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (actual_consumed >= 0),
  default_allocation_per_hour NUMERIC(10,2) NOT NULL DEFAULT 10 CHECK (default_allocation_per_hour >= 0),
  approaching_threshold_pct INTEGER NOT NULL DEFAULT 70 CHECK (approaching_threshold_pct BETWEEN 1 AND 99),
  low_threshold_pct INTEGER NOT NULL DEFAULT 90 CHECK (low_threshold_pct BETWEEN 1 AND 100),
  reset_period TEXT NOT NULL DEFAULT 'MONTHLY' CHECK (reset_period IN ('DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM')),
  reset_at TIMESTAMPTZ NOT NULL DEFAULT ((date_trunc('month', now() AT TIME ZONE 'Asia/Kolkata') + interval '1 month') AT TIME ZONE 'Asia/Kolkata'),
  last_reset_at TIMESTAMPTZ,
  notes TEXT,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.claude_usage_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.claude_usage_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reserved_units NUMERIC(10,2) NOT NULL CHECK (reserved_units >= 0),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'RELEASED', 'RECONCILED')),
  released_at TIMESTAMPTZ,
  reconciled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_usage_reservations_status ON public.claude_usage_reservations(status);

CREATE TABLE IF NOT EXISTS public.claude_usage_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_code TEXT UNIQUE NOT NULL DEFAULT ('CW-USG-' || nextval('public.cw_usage_tx_seq')::TEXT),
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  transaction_type TEXT NOT NULL CHECK (
    transaction_type IN (
      'RESERVATION',
      'RESERVATION_ADJUSTED',
      'RELEASE',
      'RECONCILE',
      'MANUAL_ADD',
      'MANUAL_DEDUCT',
      'CAPACITY_CHANGE',
      'PERIOD_RESET',
      'OVERRIDE'
    )
  ),
  metric_affected TEXT NOT NULL DEFAULT 'ACTUAL' CHECK (metric_affected IN ('TOTAL_CAPACITY', 'ACTUAL', 'RESERVED')),
  previous_value NUMERIC(12,2) NOT NULL,
  new_value NUMERIC(12,2) NOT NULL,
  amount_changed NUMERIC(12,2) NOT NULL,
  reason TEXT NOT NULL,
  admin_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  admin_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_usage_tx_created ON public.claude_usage_transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_usage_tx_booking ON public.claude_usage_transactions(booking_id);

-- --------------------------------------------------------------------------
-- 7. Notifications & Immutable Workspace Audit Logs
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cw_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_role TEXT NOT NULL CHECK (recipient_role IN ('client', 'admin')),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link_url TEXT,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cw_notifications_recipient ON public.cw_notifications(recipient_role, recipient_user_id, is_read, created_at DESC);

CREATE TABLE IF NOT EXISTS public.cw_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL DEFAULT 'system',
  action TEXT NOT NULL,
  entity_table TEXT NOT NULL,
  entity_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cw_audit_created ON public.cw_audit_logs(created_at DESC);

-- --------------------------------------------------------------------------
-- 8. Immutability & Updated-At Triggers
-- --------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cw_touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.cw_prevent_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Security Violation: Records in % are strictly immutable and cannot be updated or deleted.', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_cw_immutable_activity_logs ON public.project_activity_logs;
CREATE TRIGGER trg_cw_immutable_activity_logs
  BEFORE UPDATE OR DELETE ON public.project_activity_logs
  FOR EACH ROW EXECUTE FUNCTION public.cw_prevent_mutation();

DROP TRIGGER IF EXISTS trg_cw_immutable_usage_tx ON public.claude_usage_transactions;
CREATE TRIGGER trg_cw_immutable_usage_tx
  BEFORE UPDATE OR DELETE ON public.claude_usage_transactions
  FOR EACH ROW EXECUTE FUNCTION public.cw_prevent_mutation();

DROP TRIGGER IF EXISTS trg_cw_immutable_audit_logs ON public.cw_audit_logs;
CREATE TRIGGER trg_cw_immutable_audit_logs
  BEFORE UPDATE OR DELETE ON public.cw_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.cw_prevent_mutation();

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'user_roles',
    'work_categories',
    'availability_settings',
    'availability_slots',
    'blocked_periods',
    'projects',
    'bookings',
    'admin_notes',
    'claude_usage_settings',
    'claude_usage_reservations'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_touch_%I ON public.%I', tbl, tbl);
    EXECUTE format('CREATE TRIGGER trg_touch_%I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.cw_touch_updated_at()', tbl, tbl);
  END LOOP;
END $$;

-- --------------------------------------------------------------------------
-- 9. Row Level Security (RLS) Policies
-- --------------------------------------------------------------------------
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claude_usage_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claude_usage_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claude_usage_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_audit_logs ENABLE ROW LEVEL SECURITY;

-- user_roles: user sees own role, only admin can manage
DROP POLICY IF EXISTS "Users view own workspace role" ON public.user_roles;
CREATE POLICY "Users view own workspace role" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.cw_is_admin());

DROP POLICY IF EXISTS "Admins manage user roles" ON public.user_roles;
CREATE POLICY "Admins manage user roles" ON public.user_roles
  FOR ALL TO authenticated USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

-- work_categories: public can read active categories, admins manage all
DROP POLICY IF EXISTS "Public read active categories" ON public.work_categories;
CREATE POLICY "Public read active categories" ON public.work_categories
  FOR SELECT TO anon, authenticated USING (is_active = true OR public.cw_is_admin());

DROP POLICY IF EXISTS "Admins manage categories" ON public.work_categories;
CREATE POLICY "Admins manage categories" ON public.work_categories
  FOR ALL TO authenticated USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

-- availability_settings, availability_slots, blocked_periods: public read-only (safe schedule info), admin manage
DROP POLICY IF EXISTS "Public read availability settings" ON public.availability_settings;
CREATE POLICY "Public read availability settings" ON public.availability_settings
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins manage availability settings" ON public.availability_settings;
CREATE POLICY "Admins manage availability settings" ON public.availability_settings
  FOR ALL TO authenticated USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

DROP POLICY IF EXISTS "Public read availability slots" ON public.availability_slots;
CREATE POLICY "Public read availability slots" ON public.availability_slots
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins manage availability slots" ON public.availability_slots;
CREATE POLICY "Admins manage availability slots" ON public.availability_slots
  FOR ALL TO authenticated USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

DROP POLICY IF EXISTS "Public read blocked periods" ON public.blocked_periods;
CREATE POLICY "Public read blocked periods" ON public.blocked_periods
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins manage blocked periods" ON public.blocked_periods;
CREATE POLICY "Admins manage blocked periods" ON public.blocked_periods
  FOR ALL TO authenticated USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

-- projects: clients view/insert own projects (while not suspended), admins manage all
DROP POLICY IF EXISTS "Clients view own projects" ON public.projects;
CREATE POLICY "Clients view own projects" ON public.projects
  FOR SELECT TO authenticated USING (client_id = auth.uid() OR public.cw_is_admin());

DROP POLICY IF EXISTS "Clients create own projects" ON public.projects;
CREATE POLICY "Clients create own projects" ON public.projects
  FOR INSERT TO authenticated WITH CHECK (client_id = auth.uid() AND public.cw_is_not_suspended());

DROP POLICY IF EXISTS "Admins manage projects" ON public.projects;
CREATE POLICY "Admins manage projects" ON public.projects
  FOR ALL TO authenticated USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

-- bookings: clients view own bookings (never other clients' bookings!), admins manage all
DROP POLICY IF EXISTS "Clients view own bookings" ON public.bookings;
CREATE POLICY "Clients view own bookings" ON public.bookings
  FOR SELECT TO authenticated USING (client_id = auth.uid() OR public.cw_is_admin());

DROP POLICY IF EXISTS "Admins manage bookings" ON public.bookings;
CREATE POLICY "Admins manage bookings" ON public.bookings
  FOR ALL TO authenticated USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

-- admin_notes: STRICTLY admin only — clients NEVER have access
DROP POLICY IF EXISTS "Admins manage private notes" ON public.admin_notes;
CREATE POLICY "Admins manage private notes" ON public.admin_notes
  FOR ALL TO authenticated USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

-- project_files: clients view own project files, insert own submissions, delete own submissions; admins manage all
DROP POLICY IF EXISTS "Clients view own project files" ON public.project_files;
CREATE POLICY "Clients view own project files" ON public.project_files
  FOR SELECT TO authenticated USING (client_id = auth.uid() OR public.cw_is_admin());

DROP POLICY IF EXISTS "Clients upload own submissions" ON public.project_files;
CREATE POLICY "Clients upload own submissions" ON public.project_files
  FOR INSERT TO authenticated WITH CHECK (
    client_id = auth.uid()
    AND uploaded_by = auth.uid()
    AND file_kind = 'SUBMISSION'
    AND public.cw_is_not_suspended()
  );

DROP POLICY IF EXISTS "Clients delete own submissions" ON public.project_files;
CREATE POLICY "Clients delete own submissions" ON public.project_files
  FOR DELETE TO authenticated USING (
    client_id = auth.uid()
    AND uploaded_by = auth.uid()
    AND file_kind = 'SUBMISSION'
    AND public.cw_is_not_suspended()
  );

DROP POLICY IF EXISTS "Admins manage all project files" ON public.project_files;
CREATE POLICY "Admins manage all project files" ON public.project_files
  FOR ALL TO authenticated USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

-- project_activity_logs: clients view ONLY is_client_visible=true logs on their own projects; admins view & insert all
DROP POLICY IF EXISTS "Clients view permitted project logs" ON public.project_activity_logs;
CREATE POLICY "Clients view permitted project logs" ON public.project_activity_logs
  FOR SELECT TO authenticated USING (
    public.cw_is_admin()
    OR (
      is_client_visible = true
      AND EXISTS (
        SELECT 1 FROM public.projects p
        WHERE p.id = project_activity_logs.project_id AND p.client_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "Admins insert project activity logs" ON public.project_activity_logs;
CREATE POLICY "Admins insert project activity logs" ON public.project_activity_logs
  FOR INSERT TO authenticated WITH CHECK (public.cw_is_admin());

-- Claude usage tables: strictly admin read/write (public/clients query safe aggregate via RPC!)
DROP POLICY IF EXISTS "Admins manage usage settings" ON public.claude_usage_settings;
CREATE POLICY "Admins manage usage settings" ON public.claude_usage_settings
  FOR ALL TO authenticated USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

DROP POLICY IF EXISTS "Admins manage usage reservations" ON public.claude_usage_reservations;
CREATE POLICY "Admins manage usage reservations" ON public.claude_usage_reservations
  FOR ALL TO authenticated USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

DROP POLICY IF EXISTS "Admins view usage transactions" ON public.claude_usage_transactions;
CREATE POLICY "Admins view usage transactions" ON public.claude_usage_transactions
  FOR SELECT TO authenticated USING (public.cw_is_admin());

DROP POLICY IF EXISTS "Admins insert usage transactions" ON public.claude_usage_transactions;
CREATE POLICY "Admins insert usage transactions" ON public.claude_usage_transactions
  FOR INSERT TO authenticated WITH CHECK (public.cw_is_admin());

-- cw_notifications: clients view/mark read their own; admins view/mark read admin notifications
DROP POLICY IF EXISTS "Users view own notifications" ON public.cw_notifications;
CREATE POLICY "Users view own notifications" ON public.cw_notifications
  FOR SELECT TO authenticated USING (
    (recipient_role = 'client' AND recipient_user_id = auth.uid())
    OR (recipient_role = 'admin' AND public.cw_is_admin())
  );

DROP POLICY IF EXISTS "Users mark own notifications read" ON public.cw_notifications;
CREATE POLICY "Users mark own notifications read" ON public.cw_notifications
  FOR UPDATE TO authenticated
  USING (
    (recipient_role = 'client' AND recipient_user_id = auth.uid())
    OR (recipient_role = 'admin' AND public.cw_is_admin())
  )
  WITH CHECK (
    (recipient_role = 'client' AND recipient_user_id = auth.uid())
    OR (recipient_role = 'admin' AND public.cw_is_admin())
  );

DROP POLICY IF EXISTS "Admins manage notifications" ON public.cw_notifications;
CREATE POLICY "Admins manage notifications" ON public.cw_notifications
  FOR ALL TO authenticated USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

-- cw_audit_logs: admin select/insert only
DROP POLICY IF EXISTS "Admins select cw audit logs" ON public.cw_audit_logs;
CREATE POLICY "Admins select cw audit logs" ON public.cw_audit_logs
  FOR SELECT TO authenticated USING (public.cw_is_admin());

DROP POLICY IF EXISTS "Admins insert cw audit logs" ON public.cw_audit_logs;
CREATE POLICY "Admins insert cw audit logs" ON public.cw_audit_logs
  FOR INSERT TO authenticated WITH CHECK (public.cw_is_admin());

-- --------------------------------------------------------------------------
-- 10. Private Storage Bucket & Policies ('claude-workspace-files')
-- --------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('claude-workspace-files', 'claude-workspace-files', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Admins manage claude workspace files" ON storage.objects;
CREATE POLICY "Admins manage claude workspace files" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'claude-workspace-files' AND public.cw_is_admin())
  WITH CHECK (bucket_id = 'claude-workspace-files' AND public.cw_is_admin());

DROP POLICY IF EXISTS "Clients read own claude workspace files" ON storage.objects;
CREATE POLICY "Clients read own claude workspace files" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'claude-workspace-files'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Clients upload own claude workspace submissions" ON storage.objects;
CREATE POLICY "Clients upload own claude workspace submissions" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'claude-workspace-files'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND (storage.foldername(name))[3] = 'SUBMISSION'
    AND public.cw_is_not_suspended()
  );

DROP POLICY IF EXISTS "Clients delete own claude workspace submissions" ON storage.objects;
CREATE POLICY "Clients delete own claude workspace submissions" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'claude-workspace-files'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND (storage.foldername(name))[3] = 'SUBMISSION'
    AND public.cw_is_not_suspended()
  );

-- --------------------------------------------------------------------------
-- 11. Atomic & Public-Safe PostgreSQL Functions
-- --------------------------------------------------------------------------

-- 11a. Public-safe Claude Capacity Snapshot (no client data exposed)
CREATE OR REPLACE FUNCTION public.cw_get_capacity_summary()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  v_settings public.claude_usage_settings%ROWTYPE;
  v_reserved NUMERIC(12,2);
  v_available NUMERIC(12,2);
  v_used_pct NUMERIC(5,1);
  v_status TEXT;
BEGIN
  SELECT * INTO v_settings FROM public.claude_usage_settings WHERE id = 'default';

  SELECT COALESCE(SUM(reserved_units), 0) INTO v_reserved
  FROM public.claude_usage_reservations
  WHERE status = 'ACTIVE';

  v_available := GREATEST(0, COALESCE(v_settings.total_capacity, 0) - COALESCE(v_settings.actual_consumed, 0) - v_reserved);

  IF COALESCE(v_settings.total_capacity, 0) <= 0 THEN
    v_used_pct := 100;
  ELSE
    v_used_pct := ROUND(((COALESCE(v_settings.actual_consumed, 0) + v_reserved) / v_settings.total_capacity) * 100.0, 1);
  END IF;

  IF v_available <= 0 THEN
    v_status := 'EXHAUSTED';
  ELSIF v_used_pct >= COALESCE(v_settings.low_threshold_pct, 90) THEN
    v_status := 'LOW';
  ELSIF v_used_pct >= COALESCE(v_settings.approaching_threshold_pct, 70) THEN
    v_status := 'APPROACHING';
  ELSE
    v_status := 'NORMAL';
  END IF;

  RETURN jsonb_build_object(
    'unit_label', COALESCE(v_settings.unit_label, 'Claude Units'),
    'total_capacity', COALESCE(v_settings.total_capacity, 0),
    'actual_consumed', COALESCE(v_settings.actual_consumed, 0),
    'reserved_capacity', v_reserved,
    'available_capacity', v_available,
    'used_percentage', LEAST(100, GREATEST(0, v_used_pct)),
    'default_allocation_per_hour', COALESCE(v_settings.default_allocation_per_hour, 10),
    'approaching_threshold_pct', COALESCE(v_settings.approaching_threshold_pct, 70),
    'low_threshold_pct', COALESCE(v_settings.low_threshold_pct, 90),
    'reset_period', COALESCE(v_settings.reset_period, 'MONTHLY'),
    'reset_at', v_settings.reset_at,
    'status_level', v_status
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.cw_get_capacity_summary() TO anon, authenticated;

-- 11b. Public-safe Busy Slot Lookup (returns ONLY date, start_time, end_time — zero PII)
CREATE OR REPLACE FUNCTION public.cw_get_booked_windows(p_start_date DATE, p_end_date DATE)
RETURNS TABLE (
  booking_date DATE,
  start_time TIME,
  end_time TIME,
  status TEXT
)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT
    b.booking_date,
    b.start_time,
    b.end_time,
    CASE WHEN b.status = 'Completed' THEN 'Booked' ELSE 'Unavailable' END AS status
  FROM public.bookings b
  WHERE b.booking_date BETWEEN p_start_date AND p_end_date
    AND b.status NOT IN ('Cancelled')
  ORDER BY b.booking_date, b.start_time;
$$;

GRANT EXECUTE ON FUNCTION public.cw_get_booked_windows(DATE, DATE) TO anon, authenticated;

-- 11c. Atomic Booking Creation (Serializes concurrent reservations via pg_advisory_xact_lock)
CREATE OR REPLACE FUNCTION public.cw_create_booking_atomic(
  p_client_id UUID,
  p_category_id UUID,
  p_project_id UUID,
  p_project_title TEXT,
  p_project_description TEXT,
  p_booking_date DATE,
  p_start_time TIME,
  p_end_time TIME,
  p_duration_minutes INTEGER,
  p_estimated_usage NUMERIC,
  p_requirements_summary TEXT DEFAULT NULL,
  p_client_notes TEXT DEFAULT NULL,
  p_is_admin_override BOOLEAN DEFAULT false,
  p_actor_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_avail_settings public.availability_settings%ROWTYPE;
  v_usage_settings public.claude_usage_settings%ROWTYPE;
  v_slot_override public.availability_slots%ROWTYPE;
  v_category public.work_categories%ROWTYPE;
  v_client_profile public.profiles%ROWTYPE;
  v_email_confirmed_at TIMESTAMPTZ;
  v_day_key TEXT;
  v_day_cfg JSONB;
  v_win_start TIME;
  v_win_end TIME;
  v_max_bookings INTEGER;
  v_day_booking_count INTEGER;
  v_conflict_count INTEGER;
  v_blocked_title TEXT;
  v_start_at TIMESTAMPTZ;
  v_end_at TIMESTAMPTZ;
  v_reserved_total NUMERIC(12,2);
  v_available_capacity NUMERIC(12,2);
  v_project_id UUID;
  v_project_code TEXT;
  v_booking_id UUID;
  v_booking_code TEXT;
  v_actor UUID;
  v_actor_name TEXT;
  v_brk JSONB;
  v_brk_start TIME;
  v_brk_end TIME;
  v_is_existing_project BOOLEAN := false;
BEGIN
  -- Serialize bookings across the date + global capacity pool
  PERFORM pg_advisory_xact_lock(hashtext('cw_booking_global_lock'));

  v_actor := COALESCE(p_actor_id, p_client_id);

  -- 1. Validate client exists, is not suspended, and (unless admin override) has verified email
  SELECT * INTO v_client_profile FROM public.profiles WHERE id = p_client_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Client profile not found.';
  END IF;
  IF v_client_profile.is_suspended THEN
    RAISE EXCEPTION 'This account is currently suspended and cannot create bookings.';
  END IF;

  SELECT email_confirmed_at INTO v_email_confirmed_at FROM auth.users WHERE id = p_client_id;
  IF NOT p_is_admin_override AND v_email_confirmed_at IS NULL THEN
    RAISE EXCEPTION 'Email verification is required before confirming a booking.';
  END IF;

  -- 2. Validate category
  SELECT * INTO v_category FROM public.work_categories WHERE id = p_category_id;
  IF NOT FOUND OR (NOT p_is_admin_override AND NOT v_category.is_active) THEN
    RAISE EXCEPTION 'Selected work category is invalid or inactive.';
  END IF;

  -- 3. Validate time window
  IF p_end_time <= p_start_time OR p_duration_minutes <= 0 THEN
    RAISE EXCEPTION 'Invalid session start/end time or duration.';
  END IF;

  -- Convert IST date + time to UTC TIMESTAMPTZ
  v_start_at := ((p_booking_date::TEXT || ' ' || p_start_time::TEXT)::TIMESTAMP AT TIME ZONE 'Asia/Kolkata');
  v_end_at   := ((p_booking_date::TEXT || ' ' || p_end_time::TEXT)::TIMESTAMP AT TIME ZONE 'Asia/Kolkata');

  SELECT * INTO v_avail_settings FROM public.availability_settings WHERE id = 'default';
  SELECT * INTO v_usage_settings FROM public.claude_usage_settings WHERE id = 'default';

  IF NOT p_is_admin_override THEN
    -- Minimum advance booking check
    IF v_start_at < (now() + (COALESCE(v_avail_settings.min_advance_hours, 0) || ' hours')::INTERVAL) THEN
      RAISE EXCEPTION 'Bookings must be made at least % hours in advance (IST).', COALESCE(v_avail_settings.min_advance_hours, 0);
    END IF;

    -- Blocked periods check (holiday / break / blocked date)
    SELECT bp.title INTO v_blocked_title
    FROM public.blocked_periods bp
    WHERE p_booking_date BETWEEN bp.start_date AND bp.end_date
      AND (
        bp.all_day = true
        OR (bp.start_time IS NOT NULL AND bp.end_time IS NOT NULL AND p_start_time < bp.end_time AND p_end_time > bp.start_time)
      )
    LIMIT 1;

    IF v_blocked_title IS NOT NULL THEN
      RAISE EXCEPTION 'Selected time falls inside a blocked period (%).', v_blocked_title;
    END IF;

    -- Check date-specific override or recurring weekly working hours
    SELECT * INTO v_slot_override FROM public.availability_slots WHERE slot_date = p_booking_date;

    IF FOUND THEN
      IF NOT v_slot_override.is_available THEN
        RAISE EXCEPTION 'This date is marked unavailable for bookings.';
      END IF;
      v_win_start := v_slot_override.start_time;
      v_win_end := v_slot_override.end_time;
      v_max_bookings := COALESCE(v_slot_override.max_bookings_override, v_avail_settings.max_bookings_per_day);
      IF v_win_start IS NOT NULL AND v_win_end IS NOT NULL THEN
        IF p_start_time < v_win_start OR p_end_time > v_win_end THEN
          RAISE EXCEPTION 'Selected slot is outside custom working hours (% - %).', v_win_start, v_win_end;
        END IF;
      END IF;
      FOR v_brk IN SELECT * FROM jsonb_array_elements(COALESCE(v_slot_override.break_periods, '[]'::jsonb)) LOOP
        v_brk_start := (v_brk ->> 'start')::TIME;
        v_brk_end   := (v_brk ->> 'end')::TIME;
        IF p_start_time < v_brk_end AND p_end_time > v_brk_start THEN
          RAISE EXCEPTION 'Selected slot overlaps with a scheduled break (% - %).', v_brk_start, v_brk_end;
        END IF;
      END LOOP;
    ELSE
      v_day_key := lower(trim(to_char(p_booking_date, 'FMDay')));
      v_day_cfg := v_avail_settings.working_hours -> v_day_key;
      IF v_day_cfg IS NULL OR COALESCE((v_day_cfg ->> 'enabled')::BOOLEAN, false) = false THEN
        RAISE EXCEPTION 'Selected day (%) is not open for bookings.', initcap(v_day_key);
      END IF;
      v_win_start := (v_day_cfg ->> 'start')::TIME;
      v_win_end   := (v_day_cfg ->> 'end')::TIME;
      v_max_bookings := v_avail_settings.max_bookings_per_day;
      IF p_start_time < v_win_start OR p_end_time > v_win_end THEN
        RAISE EXCEPTION 'Selected time is outside working hours (% - % IST).', v_win_start, v_win_end;
      END IF;
      FOR v_brk IN SELECT * FROM jsonb_array_elements(COALESCE(v_day_cfg -> 'breaks', '[]'::jsonb)) LOOP
        v_brk_start := (v_brk ->> 'start')::TIME;
        v_brk_end   := (v_brk ->> 'end')::TIME;
        IF p_start_time < v_brk_end AND p_end_time > v_brk_start THEN
          RAISE EXCEPTION 'Selected time overlaps with a scheduled break (% - %).', v_brk_start, v_brk_end;
        END IF;
      END LOOP;
    END IF;

    -- Max bookings per day check
    SELECT COUNT(*) INTO v_day_booking_count
    FROM public.bookings
    WHERE booking_date = p_booking_date
      AND status NOT IN ('Cancelled');

    IF v_day_booking_count >= COALESCE(v_max_bookings, 99) THEN
      RAISE EXCEPTION 'Maximum bookings limit (%) reached for %.', v_max_bookings, p_booking_date;
    END IF;
  END IF;

  -- 4. Double-booking overlap check (always enforced, even for admin unless manually cleared)
  SELECT COUNT(*) INTO v_conflict_count
  FROM public.bookings b
  WHERE b.status NOT IN ('Cancelled')
    AND b.start_at < v_end_at
    AND b.end_at > v_start_at;

  IF v_conflict_count > 0 THEN
    RAISE EXCEPTION 'SLOT_CONFLICT: This time slot has already been reserved. Please choose another time.';
  END IF;

  -- 5. Usage capacity check
  SELECT COALESCE(SUM(reserved_units), 0) INTO v_reserved_total
  FROM public.claude_usage_reservations
  WHERE status = 'ACTIVE';

  v_available_capacity := GREATEST(
    0,
    COALESCE(v_usage_settings.total_capacity, 0) - COALESCE(v_usage_settings.actual_consumed, 0) - v_reserved_total
  );

  IF NOT p_is_admin_override AND p_estimated_usage > v_available_capacity THEN
    RAISE EXCEPTION 'INSUFFICIENT_CAPACITY: Requested % % exceeds remaining available capacity (% %).',
      p_estimated_usage, v_usage_settings.unit_label, v_available_capacity, v_usage_settings.unit_label;
  END IF;

  -- 6. Create or link project
  IF p_project_id IS NOT NULL THEN
    SELECT id, project_code INTO v_project_id, v_project_code
    FROM public.projects
    WHERE id = p_project_id
      AND (client_id = p_client_id OR p_is_admin_override);

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Referenced project was not found or belongs to another client.';
    END IF;
    v_is_existing_project := true;

    UPDATE public.projects
    SET estimated_duration_minutes = estimated_duration_minutes + p_duration_minutes,
        estimated_usage = estimated_usage + p_estimated_usage,
        status = CASE WHEN status IN ('Completed', 'Cancelled') THEN 'Scheduled' ELSE status END
    WHERE id = v_project_id;
  ELSE
    IF trim(COALESCE(p_project_title, '')) = '' THEN
      RAISE EXCEPTION 'Project title is required.';
    END IF;
    INSERT INTO public.projects (
      client_id,
      category_id,
      title,
      description,
      status,
      estimated_duration_minutes,
      estimated_usage
    )
    VALUES (
      p_client_id,
      p_category_id,
      trim(p_project_title),
      COALESCE(NULLIF(trim(p_project_description), ''), 'Session requirements submitted via booking.'),
      'Confirmed',
      p_duration_minutes,
      p_estimated_usage
    )
    RETURNING id, project_code INTO v_project_id, v_project_code;
  END IF;

  -- 7. Insert booking
  INSERT INTO public.bookings (
    project_id,
    client_id,
    category_id,
    booking_date,
    start_time,
    end_time,
    start_at,
    end_at,
    duration_minutes,
    estimated_usage,
    status,
    requirements_summary,
    client_notes,
    is_manual_admin_booking
  )
  VALUES (
    v_project_id,
    p_client_id,
    p_category_id,
    p_booking_date,
    p_start_time,
    p_end_time,
    v_start_at,
    v_end_at,
    p_duration_minutes,
    p_estimated_usage,
    'Confirmed',
    p_requirements_summary,
    p_client_notes,
    p_is_admin_override
  )
  RETURNING id, booking_code INTO v_booking_id, v_booking_code;

  -- 8. Reserve Claude capacity + immutable usage ledger transaction
  INSERT INTO public.claude_usage_reservations (booking_id, project_id, client_id, reserved_units, status)
  VALUES (v_booking_id, v_project_id, p_client_id, p_estimated_usage, 'ACTIVE');

  INSERT INTO public.claude_usage_transactions (
    booking_id,
    project_id,
    transaction_type,
    metric_affected,
    previous_value,
    new_value,
    amount_changed,
    reason,
    admin_id,
    admin_name
  )
  VALUES (
    v_booking_id,
    v_project_id,
    CASE WHEN p_is_admin_override AND p_estimated_usage > v_available_capacity THEN 'OVERRIDE' ELSE 'RESERVATION' END,
    'RESERVED',
    v_reserved_total,
    v_reserved_total + p_estimated_usage,
    p_estimated_usage,
    format('Reserved for booking %s (%s)', v_booking_code, v_project_code),
    CASE WHEN p_is_admin_override THEN v_actor ELSE NULL END,
    CASE WHEN p_is_admin_override THEN COALESCE(v_client_profile.full_name, 'Administrator') ELSE 'System' END
  );

  -- 9. Record immutable project activity logs
  v_actor_name := COALESCE(NULLIF(v_client_profile.full_name, ''), v_client_profile.email, 'Client');

  IF NOT v_is_existing_project THEN
    INSERT INTO public.project_activity_logs (
      project_id, booking_id, activity_type, title, description, actor_id, actor_name, actor_role, is_client_visible
    ) VALUES (
      v_project_id, v_booking_id, 'PROJECT_CREATED',
      'Project Created',
      format('Project %s (%s) created under %s.', v_project_code, trim(p_project_title), v_category.name),
      v_actor, v_actor_name, CASE WHEN p_is_admin_override THEN 'admin' ELSE 'client' END, true
    );
  END IF;

  INSERT INTO public.project_activity_logs (
    project_id, booking_id, activity_type, title, description, actor_id, actor_name, actor_role, is_client_visible
  ) VALUES (
    v_project_id, v_booking_id, 'BOOKING_CONFIRMED',
    'Session Confirmed',
    format('Booking %s confirmed for %s (%s – %s IST), %s %s reserved.',
      v_booking_code, p_booking_date, to_char(p_start_time, 'HH24:MI'), to_char(p_end_time, 'HH24:MI'),
      p_estimated_usage, COALESCE(v_usage_settings.unit_label, 'units')),
    v_actor, v_actor_name, CASE WHEN p_is_admin_override THEN 'admin' ELSE 'client' END, true
  );

  -- 10. Create notifications for client and administrator
  INSERT INTO public.cw_notifications (
    recipient_user_id, recipient_role, type, title, message, link_url, project_id, booking_id
  ) VALUES
  (
    p_client_id, 'client', 'BOOKING_CONFIRMED',
    format('Booking %s Confirmed', v_booking_code),
    format('Your %s session on %s (%s – %s IST) is confirmed.', v_category.name, p_booking_date, to_char(p_start_time, 'HH24:MI'), to_char(p_end_time, 'HH24:MI')),
    '/workspace/portal/bookings', v_project_id, v_booking_id
  ),
  (
    NULL, 'admin', 'NEW_BOOKING',
    format('New Booking: %s', v_booking_code),
    format('%s booked %s on %s (%s – %s IST) · %s %s.', v_actor_name, v_category.name, p_booking_date, to_char(p_start_time, 'HH24:MI'), to_char(p_end_time, 'HH24:MI'), p_estimated_usage, COALESCE(v_usage_settings.unit_label, 'units')),
    '/workspace/admin/bookings', v_project_id, v_booking_id
  );

  -- Low capacity alert notification if remaining capacity drops below threshold
  IF (v_available_capacity - p_estimated_usage) <= (COALESCE(v_usage_settings.total_capacity, 0) * (100 - COALESCE(v_usage_settings.low_threshold_pct, 90)) / 100.0) THEN
    INSERT INTO public.cw_notifications (
      recipient_user_id, recipient_role, type, title, message, link_url, project_id, booking_id
    ) VALUES (
      NULL, 'admin', 'LOW_CAPACITY',
      'Claude Capacity Low',
      format('Remaining available capacity dropped to %s %s after booking %s.', GREATEST(0, v_available_capacity - p_estimated_usage), COALESCE(v_usage_settings.unit_label, 'units'), v_booking_code),
      '/workspace/admin/usage', v_project_id, v_booking_id
    );
  END IF;

  -- 11. Security audit log
  INSERT INTO public.cw_audit_logs (actor_id, actor_role, action, entity_table, entity_id, new_values)
  VALUES (
    v_actor, CASE WHEN p_is_admin_override THEN 'admin' ELSE 'client' END,
    'BOOKING_CREATED', 'bookings', v_booking_id,
    jsonb_build_object('booking_code', v_booking_code, 'project_code', v_project_code, 'date', p_booking_date, 'estimated_usage', p_estimated_usage)
  );

  RETURN jsonb_build_object(
    'success', true,
    'booking_id', v_booking_id,
    'booking_code', v_booking_code,
    'project_id', v_project_id,
    'project_code', v_project_code,
    'remaining_capacity', GREATEST(0, v_available_capacity - p_estimated_usage)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.cw_create_booking_atomic(
  UUID, UUID, UUID, TEXT, TEXT, DATE, TIME, TIME, INTEGER, NUMERIC, TEXT, TEXT, BOOLEAN, UUID
) TO authenticated;

-- 11d. Atomic Booking Cancellation (Releases active Claude reservation + logs activity)
CREATE OR REPLACE FUNCTION public.cw_cancel_booking_atomic(
  p_booking_id UUID,
  p_actor_id UUID,
  p_reason TEXT,
  p_is_admin BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking public.bookings%ROWTYPE;
  v_res public.claude_usage_reservations%ROWTYPE;
  v_reserved_total NUMERIC(12,2);
  v_actor_name TEXT;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('cw_booking_global_lock'));

  SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found.';
  END IF;

  IF NOT p_is_admin AND v_booking.client_id <> p_actor_id THEN
    RAISE EXCEPTION 'Forbidden: You can only cancel your own bookings.';
  END IF;

  IF v_booking.status = 'Cancelled' THEN
    RETURN jsonb_build_object('success', true, 'already_cancelled', true);
  END IF;

  SELECT COALESCE(NULLIF(full_name, ''), email, 'User') INTO v_actor_name
  FROM public.profiles WHERE id = p_actor_id;

  UPDATE public.bookings
  SET status = 'Cancelled',
      cancellation_reason = COALESCE(NULLIF(trim(p_reason), ''), 'Cancelled'),
      cancelled_at = now(),
      cancelled_by = p_actor_id
  WHERE id = p_booking_id;

  SELECT COALESCE(SUM(reserved_units), 0) INTO v_reserved_total
  FROM public.claude_usage_reservations WHERE status = 'ACTIVE';

  SELECT * INTO v_res FROM public.claude_usage_reservations
  WHERE booking_id = p_booking_id AND status = 'ACTIVE';

  IF FOUND THEN
    UPDATE public.claude_usage_reservations
    SET status = 'RELEASED', released_at = now()
    WHERE id = v_res.id;

    INSERT INTO public.claude_usage_transactions (
      booking_id, project_id, transaction_type, metric_affected,
      previous_value, new_value, amount_changed, reason, admin_id, admin_name
    ) VALUES (
      p_booking_id, v_booking.project_id, 'RELEASE', 'RESERVED',
      v_reserved_total, GREATEST(0, v_reserved_total - v_res.reserved_units), -v_res.reserved_units,
      format('Released reservation on cancellation of %s: %s', v_booking.booking_code, COALESCE(p_reason, 'Cancelled')),
      p_actor_id, v_actor_name
    );
  END IF;

  INSERT INTO public.project_activity_logs (
    project_id, booking_id, activity_type, title, description, actor_id, actor_name, actor_role, is_client_visible
  ) VALUES (
    v_booking.project_id, p_booking_id, 'BOOKING_CANCELLED',
    'Booking Cancelled',
    format('Booking %s cancelled (%s). Reserved Claude capacity released.', v_booking.booking_code, COALESCE(NULLIF(trim(p_reason), ''), 'No reason specified')),
    p_actor_id, v_actor_name, CASE WHEN p_is_admin THEN 'admin' ELSE 'client' END, true
  );

  INSERT INTO public.cw_notifications (
    recipient_user_id, recipient_role, type, title, message, link_url, project_id, booking_id
  ) VALUES (
    v_booking.client_id, 'client', 'BOOKING_CANCELLED',
    format('Booking %s Cancelled', v_booking.booking_code),
    format('Your session scheduled on %s has been cancelled.', v_booking.booking_date),
    '/workspace/portal/bookings', v_booking.project_id, p_booking_id
  );

  INSERT INTO public.cw_audit_logs (actor_id, actor_role, action, entity_table, entity_id, new_values)
  VALUES (
    p_actor_id, CASE WHEN p_is_admin THEN 'admin' ELSE 'client' END,
    'BOOKING_CANCELLED', 'bookings', p_booking_id,
    jsonb_build_object('booking_code', v_booking.booking_code, 'reason', p_reason)
  );

  RETURN jsonb_build_object('success', true, 'booking_code', v_booking.booking_code);
END;
$$;

GRANT EXECUTE ON FUNCTION public.cw_cancel_booking_atomic(UUID, UUID, TEXT, BOOLEAN) TO authenticated;

-- 11e. Atomic Booking Completion & Usage Reconciliation (Admin only)
CREATE OR REPLACE FUNCTION public.cw_reconcile_booking_atomic(
  p_booking_id UUID,
  p_admin_id UUID,
  p_actual_usage NUMERIC,
  p_actual_duration_minutes INTEGER DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking public.bookings%ROWTYPE;
  v_res public.claude_usage_reservations%ROWTYPE;
  v_usage public.claude_usage_settings%ROWTYPE;
  v_reserved_total NUMERIC(12,2);
  v_admin_name TEXT;
  v_new_actual NUMERIC(12,2);
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('cw_booking_global_lock'));

  IF NOT public.cw_is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Only administrators can reconcile booking usage.';
  END IF;

  SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found.';
  END IF;

  IF p_actual_usage < 0 THEN
    RAISE EXCEPTION 'Actual usage cannot be negative.';
  END IF;

  SELECT COALESCE(NULLIF(full_name, ''), email, 'Administrator') INTO v_admin_name
  FROM public.profiles WHERE id = p_admin_id;

  SELECT * INTO v_usage FROM public.claude_usage_settings WHERE id = 'default';
  SELECT COALESCE(SUM(reserved_units), 0) INTO v_reserved_total
  FROM public.claude_usage_reservations WHERE status = 'ACTIVE';

  SELECT * INTO v_res FROM public.claude_usage_reservations WHERE booking_id = p_booking_id;

  IF FOUND AND v_res.status = 'ACTIVE' THEN
    UPDATE public.claude_usage_reservations
    SET status = 'RECONCILED', reconciled_at = now()
    WHERE id = v_res.id;

    INSERT INTO public.claude_usage_transactions (
      booking_id, project_id, transaction_type, metric_affected,
      previous_value, new_value, amount_changed, reason, admin_id, admin_name
    ) VALUES (
      p_booking_id, v_booking.project_id, 'RECONCILE', 'RESERVED',
      v_reserved_total, GREATEST(0, v_reserved_total - v_res.reserved_units), -v_res.reserved_units,
      format('Reservation closed upon completion of %s', v_booking.booking_code),
      p_admin_id, v_admin_name
    );
  END IF;

  -- Reconcile actual consumption (adjusting delta if already reconciled before)
  v_new_actual := GREATEST(0, COALESCE(v_usage.actual_consumed, 0) - COALESCE(v_booking.actual_usage, 0) + p_actual_usage);

  UPDATE public.claude_usage_settings
  SET actual_consumed = v_new_actual,
      updated_by = p_admin_id
  WHERE id = 'default';

  INSERT INTO public.claude_usage_transactions (
    booking_id, project_id, transaction_type, metric_affected,
    previous_value, new_value, amount_changed, reason, admin_id, admin_name
  ) VALUES (
    p_booking_id, v_booking.project_id, 'RECONCILE', 'ACTUAL',
    COALESCE(v_usage.actual_consumed, 0), v_new_actual, v_new_actual - COALESCE(v_usage.actual_consumed, 0),
    COALESCE(NULLIF(trim(p_notes), ''), format('Reconciled actual Claude usage for %s (estimated %s, actual %s)', v_booking.booking_code, v_booking.estimated_usage, p_actual_usage)),
    p_admin_id, v_admin_name
  );

  UPDATE public.bookings
  SET status = 'Completed',
      actual_usage = p_actual_usage
  WHERE id = p_booking_id;

  UPDATE public.projects
  SET actual_usage = GREATEST(0, actual_usage - COALESCE(v_booking.actual_usage, 0) + p_actual_usage),
      actual_duration_minutes = actual_duration_minutes - CASE WHEN v_booking.status = 'Completed' THEN v_booking.duration_minutes ELSE 0 END + COALESCE(p_actual_duration_minutes, v_booking.duration_minutes)
  WHERE id = v_booking.project_id;

  INSERT INTO public.project_activity_logs (
    project_id, booking_id, activity_type, title, description, actor_id, actor_name, actor_role, is_client_visible
  ) VALUES (
    v_booking.project_id, p_booking_id, 'SESSION_COMPLETED',
    'Session Completed',
    format('Session %s completed. Actual Claude usage recorded: %s %s.', v_booking.booking_code, p_actual_usage, v_usage.unit_label),
    p_admin_id, v_admin_name, 'admin', true
  );

  RETURN jsonb_build_object(
    'success', true,
    'booking_code', v_booking.booking_code,
    'actual_consumed', v_new_actual
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.cw_reconcile_booking_atomic(UUID, UUID, NUMERIC, INTEGER, TEXT) TO authenticated;
