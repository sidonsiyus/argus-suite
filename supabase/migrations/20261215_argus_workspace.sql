-- ==========================================================================
-- ARGUS WORKSPACE: Claude work-session booking portal (madebysid.space/workspace)
-- Migration: 20261215_argus_workspace.sql
-- ==========================================================================
--
-- APPLY ORDER
--   Apply after the existing mentor-os migrations (20260915_* onwards).
--   This migration is otherwise standalone: it only reads auth.users and
--   public.profiles, and creates cw_-prefixed tables/functions. It does NOT
--   touch appointments / faculty / notifications (which have no migrations
--   in this repo). Safe to re-run: IF NOT EXISTS / ON CONFLICT /
--   DROP POLICY IF EXISTS / CREATE OR REPLACE throughout.
--
-- PREREQUISITES
--   * btree_gist  (exclusion constraint preventing overlapping bookings)
--   * pgcrypto    (gen_random_uuid(); built into Postgres 13+, Supabase ok)
--   Both are created below with CREATE EXTENSION IF NOT EXISTS.
--
-- ADMIN PROVISIONING
--   sgsjawah@gmail.com is provisioned as the Argus Workspace admin:
--   existing auth.users are backfilled at the end of this migration, and
--   the cw_handle_new_user() trigger grants 'admin' to that email on any
--   future signup. Every other user is a 'client'. Roles can only be
--   changed afterwards by an admin via cw_set_client_role().
--
-- SECURITY FIX (existing site)
--   public.handle_new_user() previously copied `role` from
--   raw_user_meta_data, so anyone signing up could self-assign
--   'instructor' or 'admin' on the mentor-os profiles table. It now
--   FORCES role='student' and ignores metadata role entirely.
--   NOTE: this does not demote existing profiles (legit instructors/admins
--   cannot be distinguished from escalated ones automatically). Audit with:
--     SELECT p.id, p.full_name, p.role, u.email, u.created_at
--     FROM public.profiles p JOIN auth.users u ON u.id = p.id
--     WHERE p.role <> 'student' ORDER BY u.created_at;
--
-- CONVENTIONS
--   * All timestamps stored UTC (timestamptz); working-hours logic converts
--     to cw_settings.timezone (default 'Asia/Kolkata'). Weekdays use the JS
--     convention 0=Sunday .. 6=Saturday (same as Postgres extract(dow)).
--   * Clients never INSERT/UPDATE cw_projects or cw_bookings directly
--     (RLS: admin-only writes); all client mutations go through the
--     SECURITY DEFINER RPCs below, which validate slot, capacity and
--     cutoffs atomically.
--   * cw_usage_transactions.amount is a SIGNED delta: for
--     actual_update/adjustment/reset/reconciliation it is the change to
--     cw_usage_settings.actual_usage (previous_actual/new_actual recorded);
--     for allocation it is the change to the booking's reserved amount;
--     for release it is negative (reserved capacity freed).
--   * Storage bucket 'cw-files' is private. Upload paths MUST start with
--     the owning client's user id as the first folder, e.g.
--       <client_id>/<project_id>/<filename>
--     Storage RLS allows access only when folder[1] = auth.uid() or the
--     caller is an admin (so admins upload deliverables into the client's
--     folder). cw_project_files rows mirror the same ownership.
--   * Monthly usage reset = 1st of the month at reset_time (there is no
--     reset-day setting); weekly reset uses reset_weekday + reset_time.
-- ==========================================================================

CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Live-DB reconciliation (2026-12-15): the production project already had
-- empty cw_notifications / cw_audit_logs tables from an earlier parallel
-- schema attempt, with different columns. Preserve them under legacy names
-- (no rows are deleted) so the tables below are created with the schema
-- the app expects. No-op on a fresh database or on re-run.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables
               WHERE table_schema = 'public' AND table_name = 'cw_notifications')
       AND NOT EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = 'public' AND table_name = 'cw_notifications'
                 AND column_name = 'user_id') THEN
        ALTER TABLE public.cw_notifications
            RENAME TO cw_notifications_legacy_20261215;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.tables
               WHERE table_schema = 'public' AND table_name = 'cw_audit_logs')
       AND NOT EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = 'public' AND table_name = 'cw_audit_logs'
                 AND column_name = 'entity') THEN
        ALTER TABLE public.cw_audit_logs
            RENAME TO cw_audit_logs_legacy_20261215;
    END IF;
END $$;

-- --------------------------------------------------------------------------
-- 1. Tables (all cw_-prefixed)
-- --------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.cw_profiles (
    id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email      TEXT NOT NULL,
    full_name  TEXT,
    phone      TEXT,
    role       TEXT NOT NULL DEFAULT 'client' CHECK (role IN ('client', 'admin')),
    suspended  BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cw_categories (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug             TEXT NOT NULL UNIQUE,
    name             TEXT NOT NULL,
    description      TEXT,
    examples         TEXT[] NOT NULL DEFAULT '{}',
    sort_order       INT NOT NULL DEFAULT 0,
    is_active        BOOLEAN NOT NULL DEFAULT true,
    usage_per_30min  NUMERIC NOT NULL DEFAULT 5 CHECK (usage_per_30min >= 0),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cw_settings (
    id                       INT PRIMARY KEY CHECK (id = 1),
    portal_name              TEXT NOT NULL DEFAULT 'Argus Workspace',
    timezone                 TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    contact_email            TEXT,
    working_days             INT[] NOT NULL DEFAULT '{1,2,3,4,5,6}',
    work_start               TIME NOT NULL DEFAULT '17:00',
    work_end                 TIME NOT NULL DEFAULT '21:00',
    durations                INT[] NOT NULL DEFAULT '{30,60,90}',
    default_duration         INT NOT NULL DEFAULT 60,
    slot_interval_minutes    INT NOT NULL DEFAULT 30 CHECK (slot_interval_minutes > 0),
    max_bookings_per_day     INT NOT NULL DEFAULT 4 CHECK (max_bookings_per_day >= 0),
    min_advance_hours        NUMERIC NOT NULL DEFAULT 12 CHECK (min_advance_hours >= 0),
    cancel_cutoff_hours      NUMERIC NOT NULL DEFAULT 12 CHECK (cancel_cutoff_hours >= 0),
    reschedule_cutoff_hours  NUMERIC NOT NULL DEFAULT 12 CHECK (reschedule_cutoff_hours >= 0),
    updated_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_by               UUID
);

CREATE TABLE IF NOT EXISTS public.cw_availability_overrides (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    date       DATE NOT NULL UNIQUE,
    is_open    BOOLEAN NOT NULL DEFAULT true,
    work_start TIME,
    work_end   TIME,
    note       TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cw_blocked_periods (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    starts_at  TIMESTAMPTZ NOT NULL,
    ends_at    TIMESTAMPTZ NOT NULL CHECK (ends_at > starts_at),
    kind       TEXT NOT NULL DEFAULT 'blocked'
               CHECK (kind IN ('break', 'holiday', 'blocked')),
    reason     TEXT,
    created_by UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cw_usage_settings (
    id                       INT PRIMARY KEY CHECK (id = 1),
    total_capacity           NUMERIC NOT NULL DEFAULT 100 CHECK (total_capacity >= 0),
    actual_usage             NUMERIC NOT NULL DEFAULT 0 CHECK (actual_usage >= 0),
    unit_label               TEXT NOT NULL DEFAULT '% of weekly Claude allowance',
    reset_period             TEXT NOT NULL DEFAULT 'weekly'
                             CHECK (reset_period IN ('daily', 'weekly', 'monthly', 'none')),
    reset_weekday            INT NOT NULL DEFAULT 1 CHECK (reset_weekday BETWEEN 0 AND 6),
    reset_time               TIME NOT NULL DEFAULT '00:00',
    next_reset_at            TIMESTAMPTZ,
    warn_threshold_pct       NUMERIC NOT NULL DEFAULT 70 CHECK (warn_threshold_pct >= 0),
    low_threshold_pct        NUMERIC NOT NULL DEFAULT 90 CHECK (low_threshold_pct >= 0),
    last_recorded_actual_pct NUMERIC,
    last_recorded_at         TIMESTAMPTZ,
    notes                    TEXT,
    updated_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_by               UUID
);

CREATE TABLE IF NOT EXISTS public.cw_projects (
    id                         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id                  UUID NOT NULL REFERENCES public.cw_profiles(id) ON DELETE CASCADE,
    category_id                UUID NOT NULL REFERENCES public.cw_categories(id) ON DELETE RESTRICT,
    title                      TEXT NOT NULL,
    description                TEXT,
    status                     TEXT NOT NULL DEFAULT 'requested'
                               CHECK (status IN ('requested', 'confirmed', 'scheduled',
                                                 'in_progress', 'awaiting_client',
                                                 'under_review', 'completed', 'cancelled')),
    estimated_duration_minutes INT CHECK (estimated_duration_minutes IS NULL
                                          OR estimated_duration_minutes > 0),
    actual_duration_minutes    INT CHECK (actual_duration_minutes IS NULL
                                          OR actual_duration_minutes >= 0),
    estimated_usage            NUMERIC CHECK (estimated_usage IS NULL OR estimated_usage >= 0),
    actual_usage               NUMERIC CHECK (actual_usage IS NULL OR actual_usage >= 0),
    created_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at               TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.cw_bookings (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_code                TEXT NOT NULL UNIQUE,
    project_id                  UUID NOT NULL REFERENCES public.cw_projects(id) ON DELETE CASCADE,
    client_id                   UUID NOT NULL REFERENCES public.cw_profiles(id) ON DELETE CASCADE,
    category_id                 UUID NOT NULL REFERENCES public.cw_categories(id) ON DELETE RESTRICT,
    starts_at                   TIMESTAMPTZ NOT NULL,
    ends_at                     TIMESTAMPTZ NOT NULL CHECK (ends_at > starts_at),
    duration_minutes            INT NOT NULL CHECK (duration_minutes > 0),
    status                      TEXT NOT NULL DEFAULT 'confirmed'
                                CHECK (status IN ('confirmed', 'completed', 'cancelled',
                                                  'reschedule_requested', 'cancel_requested',
                                                  'no_show')),
    estimated_usage             NUMERIC CHECK (estimated_usage IS NULL OR estimated_usage >= 0),
    actual_usage                NUMERIC CHECK (actual_usage IS NULL OR actual_usage >= 0),
    requirements                TEXT,
    reschedule_requested_start  TIMESTAMPTZ,
    cancel_reason               TEXT,
    created_by                  UUID,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    cancelled_at                TIMESTAMPTZ,
    -- No two active bookings may overlap (back-to-back is allowed: [) range).
    CONSTRAINT cw_bookings_no_overlap
        EXCLUDE USING gist (tstzrange(starts_at, ends_at) WITH &&)
        WHERE (status IN ('confirmed', 'reschedule_requested', 'cancel_requested'))
);

-- If cw_bookings already existed from a partial run without the constraint,
-- add it now (fails loudly if overlapping active bookings already exist).
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'cw_bookings_no_overlap'
          AND conrelid = 'public.cw_bookings'::regclass
    ) THEN
        ALTER TABLE public.cw_bookings
            ADD CONSTRAINT cw_bookings_no_overlap
            EXCLUDE USING gist (tstzrange(starts_at, ends_at) WITH &&)
            WHERE (status IN ('confirmed', 'reschedule_requested', 'cancel_requested'));
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.cw_usage_reservations (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id  UUID NOT NULL UNIQUE REFERENCES public.cw_bookings(id) ON DELETE CASCADE,
    client_id   UUID NOT NULL REFERENCES public.cw_profiles(id) ON DELETE CASCADE,
    amount      NUMERIC NOT NULL CHECK (amount >= 0),
    status      TEXT NOT NULL DEFAULT 'active'
                CHECK (status IN ('active', 'released', 'reconciled')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    released_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.cw_usage_transactions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id      UUID REFERENCES public.cw_bookings(id) ON DELETE SET NULL,
    type            TEXT NOT NULL
                    CHECK (type IN ('adjustment', 'allocation', 'release',
                                    'reconciliation', 'reset', 'actual_update')),
    amount          NUMERIC NOT NULL DEFAULT 0,
    previous_actual NUMERIC,
    new_actual      NUMERIC,
    reason          TEXT,
    actor_id        UUID,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cw_project_files (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id   UUID NOT NULL REFERENCES public.cw_projects(id) ON DELETE CASCADE,
    booking_id   UUID REFERENCES public.cw_bookings(id) ON DELETE SET NULL,
    client_id    UUID NOT NULL REFERENCES public.cw_profiles(id) ON DELETE CASCADE,
    uploaded_by  UUID,
    kind         TEXT NOT NULL DEFAULT 'submission'
                 CHECK (kind IN ('submission', 'deliverable', 'draft')),
    file_name    TEXT NOT NULL,
    storage_path TEXT NOT NULL UNIQUE,
    mime_type    TEXT,
    size_bytes   BIGINT CHECK (size_bytes IS NULL OR size_bytes >= 0),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cw_activity_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id  UUID REFERENCES public.cw_projects(id) ON DELETE SET NULL,
    booking_id  UUID REFERENCES public.cw_bookings(id) ON DELETE SET NULL,
    client_id   UUID REFERENCES public.cw_profiles(id) ON DELETE SET NULL,
    actor_id    UUID,
    type        TEXT NOT NULL,
    description TEXT NOT NULL,
    visibility  TEXT NOT NULL DEFAULT 'client' CHECK (visibility IN ('client', 'private')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cw_admin_notes (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.cw_projects(id) ON DELETE SET NULL,
    booking_id UUID REFERENCES public.cw_bookings(id) ON DELETE SET NULL,
    client_id  UUID REFERENCES public.cw_profiles(id) ON DELETE SET NULL,
    author_id  UUID,
    body       TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cw_notifications (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES public.cw_profiles(id) ON DELETE CASCADE,
    type       TEXT NOT NULL,
    title      TEXT NOT NULL,
    body       TEXT,
    link       TEXT,
    is_read    BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cw_audit_logs (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id   UUID,
    action     TEXT NOT NULL,
    entity     TEXT NOT NULL,
    entity_id  TEXT,
    details    JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- --------------------------------------------------------------------------
-- 2. Indexes
-- --------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS cw_profiles_email_idx
    ON public.cw_profiles (lower(email));
CREATE INDEX IF NOT EXISTS cw_bookings_client_starts_idx
    ON public.cw_bookings (client_id, starts_at);
CREATE INDEX IF NOT EXISTS cw_bookings_starts_idx
    ON public.cw_bookings (starts_at);
CREATE INDEX IF NOT EXISTS cw_bookings_project_idx
    ON public.cw_bookings (project_id);
CREATE INDEX IF NOT EXISTS cw_projects_client_status_idx
    ON public.cw_projects (client_id, status);
CREATE INDEX IF NOT EXISTS cw_project_files_project_idx
    ON public.cw_project_files (project_id);
CREATE INDEX IF NOT EXISTS cw_project_files_client_idx
    ON public.cw_project_files (client_id);
CREATE INDEX IF NOT EXISTS cw_activity_logs_project_created_idx
    ON public.cw_activity_logs (project_id, created_at);
CREATE INDEX IF NOT EXISTS cw_activity_logs_client_created_idx
    ON public.cw_activity_logs (client_id, created_at);
CREATE INDEX IF NOT EXISTS cw_notifications_user_read_idx
    ON public.cw_notifications (user_id, is_read);
CREATE INDEX IF NOT EXISTS cw_notifications_user_created_idx
    ON public.cw_notifications (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS cw_usage_transactions_created_idx
    ON public.cw_usage_transactions (created_at);
CREATE INDEX IF NOT EXISTS cw_usage_transactions_booking_idx
    ON public.cw_usage_transactions (booking_id);
CREATE INDEX IF NOT EXISTS cw_usage_reservations_status_idx
    ON public.cw_usage_reservations (status);
CREATE INDEX IF NOT EXISTS cw_blocked_periods_range_idx
    ON public.cw_blocked_periods (starts_at, ends_at);
CREATE INDEX IF NOT EXISTS cw_admin_notes_project_idx
    ON public.cw_admin_notes (project_id);
CREATE INDEX IF NOT EXISTS cw_audit_logs_created_idx
    ON public.cw_audit_logs (created_at);

-- --------------------------------------------------------------------------
-- 3. Core helpers: admin check, updated_at touch, update guards
-- --------------------------------------------------------------------------

-- True when the caller is a non-suspended Argus Workspace admin.
-- SECURITY DEFINER so RLS policies can call it without recursing into
-- cw_profiles policies. Returns false for anon (auth.uid() IS NULL).
CREATE OR REPLACE FUNCTION public.cw_is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN false;
    END IF;
    IF EXISTS (
        SELECT 1 FROM public.cw_profiles p
        WHERE p.id = auth.uid() AND p.role = 'admin' AND NOT p.suspended
    ) THEN
        RETURN true;
    END IF;
    -- The production DB also has a user_roles table from an earlier
    -- parallel schema; honour an admin grant there too so its RLS
    -- policies (which call cw_is_admin) keep working. No-op if absent.
    BEGIN
        RETURN EXISTS (
            SELECT 1 FROM public.user_roles r
            WHERE r.user_id = auth.uid() AND r.role = 'admin'
        );
    EXCEPTION WHEN undefined_table THEN
        RETURN false;
    END;
END;
$$;

CREATE OR REPLACE FUNCTION public.cw_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS cw_profiles_touch ON public.cw_profiles;
CREATE TRIGGER cw_profiles_touch BEFORE UPDATE ON public.cw_profiles
    FOR EACH ROW EXECUTE FUNCTION public.cw_touch_updated_at();

DROP TRIGGER IF EXISTS cw_categories_touch ON public.cw_categories;
CREATE TRIGGER cw_categories_touch BEFORE UPDATE ON public.cw_categories
    FOR EACH ROW EXECUTE FUNCTION public.cw_touch_updated_at();

DROP TRIGGER IF EXISTS cw_settings_touch ON public.cw_settings;
CREATE TRIGGER cw_settings_touch BEFORE UPDATE ON public.cw_settings
    FOR EACH ROW EXECUTE FUNCTION public.cw_touch_updated_at();

DROP TRIGGER IF EXISTS cw_availability_overrides_touch ON public.cw_availability_overrides;
CREATE TRIGGER cw_availability_overrides_touch BEFORE UPDATE ON public.cw_availability_overrides
    FOR EACH ROW EXECUTE FUNCTION public.cw_touch_updated_at();

DROP TRIGGER IF EXISTS cw_usage_settings_touch ON public.cw_usage_settings;
CREATE TRIGGER cw_usage_settings_touch BEFORE UPDATE ON public.cw_usage_settings
    FOR EACH ROW EXECUTE FUNCTION public.cw_touch_updated_at();

DROP TRIGGER IF EXISTS cw_projects_touch ON public.cw_projects;
CREATE TRIGGER cw_projects_touch BEFORE UPDATE ON public.cw_projects
    FOR EACH ROW EXECUTE FUNCTION public.cw_touch_updated_at();

DROP TRIGGER IF EXISTS cw_bookings_touch ON public.cw_bookings;
CREATE TRIGGER cw_bookings_touch BEFORE UPDATE ON public.cw_bookings
    FOR EACH ROW EXECUTE FUNCTION public.cw_touch_updated_at();

DROP TRIGGER IF EXISTS cw_admin_notes_touch ON public.cw_admin_notes;
CREATE TRIGGER cw_admin_notes_touch BEFORE UPDATE ON public.cw_admin_notes
    FOR EACH ROW EXECUTE FUNCTION public.cw_touch_updated_at();

-- Privilege-escalation guard: a signed-in non-admin can never change their
-- own role/suspended flag, even though RLS lets them update their profile
-- row. Admin RPCs pass (caller is admin); service-role / direct SQL pass
-- (auth.uid() IS NULL).
CREATE OR REPLACE FUNCTION public.cw_guard_profile_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF (NEW.role IS DISTINCT FROM OLD.role
        OR NEW.suspended IS DISTINCT FROM OLD.suspended)
       AND auth.uid() IS NOT NULL
       AND NOT public.cw_is_admin() THEN
        RAISE EXCEPTION 'Only an admin can change a role or suspension status.';
    END IF;
    -- Email mirrors auth.users and drives admin provisioning on re-runs;
    -- clients must never rewrite it.
    IF NEW.email IS DISTINCT FROM OLD.email
       AND auth.uid() IS NOT NULL
       AND NOT public.cw_is_admin() THEN
        RAISE EXCEPTION 'Only an admin can change the account email.';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS cw_profiles_guard ON public.cw_profiles;
CREATE TRIGGER cw_profiles_guard BEFORE UPDATE ON public.cw_profiles
    FOR EACH ROW EXECUTE FUNCTION public.cw_guard_profile_update();

-- Clients may mark their own notifications read, nothing more.
CREATE OR REPLACE FUNCTION public.cw_guard_notification_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF auth.uid() IS NOT NULL AND NOT public.cw_is_admin() THEN
        IF NEW.user_id IS DISTINCT FROM OLD.user_id
           OR NEW.type IS DISTINCT FROM OLD.type
           OR NEW.title IS DISTINCT FROM OLD.title
           OR NEW.body IS DISTINCT FROM OLD.body
           OR NEW.link IS DISTINCT FROM OLD.link
           OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
            RAISE EXCEPTION 'Notifications can only be marked as read.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS cw_notifications_guard ON public.cw_notifications;
CREATE TRIGGER cw_notifications_guard BEFORE UPDATE ON public.cw_notifications
    FOR EACH ROW EXECUTE FUNCTION public.cw_guard_notification_update();

-- Next usage-reset instant for a reset schedule, computed in local time.
CREATE OR REPLACE FUNCTION public.cw__compute_next_reset(
    p_period  TEXT,
    p_weekday INT,
    p_time    TIME,
    p_timezone TEXT
)
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
DECLARE
    v_tz        TEXT := COALESCE(NULLIF(p_timezone, ''), 'Asia/Kolkata');
    v_time      TIME := COALESCE(p_time, TIME '00:00');
    v_now_local TIMESTAMP := now() AT TIME ZONE v_tz;
    v_candidate TIMESTAMP;
    v_days      INT;
BEGIN
    IF p_period IS NULL OR p_period = 'none' THEN
        RETURN NULL;
    ELSIF p_period = 'daily' THEN
        v_candidate := v_now_local::date + v_time;
        IF v_candidate <= v_now_local THEN
            v_candidate := v_candidate + INTERVAL '1 day';
        END IF;
    ELSIF p_period = 'weekly' THEN
        v_days := (COALESCE(p_weekday, 1) - EXTRACT(dow FROM v_now_local)::int + 7) % 7;
        v_candidate := (v_now_local::date + v_days) + v_time;
        IF v_candidate <= v_now_local THEN
            v_candidate := v_candidate + INTERVAL '7 days';
        END IF;
    ELSIF p_period = 'monthly' THEN
        v_candidate := date_trunc('month', v_now_local)::date + v_time;
        IF v_candidate <= v_now_local THEN
            v_candidate := (date_trunc('month', v_now_local) + INTERVAL '1 month')::date + v_time;
        END IF;
    ELSE
        RETURN NULL;
    END IF;
    RETURN v_candidate AT TIME ZONE v_tz;
END;
$$;

-- --------------------------------------------------------------------------
-- 4. Seeds (ON CONFLICT DO NOTHING: re-runs never clobber admin edits)
-- --------------------------------------------------------------------------

INSERT INTO public.cw_categories (slug, name, description, examples, sort_order, usage_per_30min)
VALUES
    ('coursework', 'Coursework',
     'Assignments, lab reports and other coursework submissions, worked on with Claude during your booked session.',
     ARRAY['Assignments', 'Lab reports', 'Coursework submissions'], 1, 5),
    ('book-work', 'Book Work',
     'Textbook chapters, book content drafting and editing support.',
     ARRAY['Textbook chapters', 'Chapter drafting', 'Editing'], 2, 5),
    ('presentations', 'PowerPoint Presentations',
     'Academic slide decks, redesigns and presentation polish.',
     ARRAY['Academic slides', 'Slide redesign', 'Presentation polish'], 3, 5),
    ('other-work', 'Other Work',
     'Reports, spreadsheets and custom academic or professional work.',
     ARRAY['Reports', 'Excel workbooks', 'Custom requests'], 4, 5)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.cw_settings (id, contact_email)
VALUES (1, 'sgsjawah@gmail.com')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.cw_usage_settings (id, next_reset_at)
VALUES (1, public.cw__compute_next_reset('weekly', 1, TIME '00:00', 'Asia/Kolkata'))
ON CONFLICT (id) DO NOTHING;

-- --------------------------------------------------------------------------
-- 5. Internal helpers (execute revoked from anon/authenticated in §10;
--    only the SECURITY DEFINER RPCs below call them)
-- --------------------------------------------------------------------------

-- Notify every non-suspended admin except p_exclude_user_id (usually actor).
CREATE OR REPLACE FUNCTION public.cw__notify_admins(
    p_type TEXT,
    p_title TEXT,
    p_body TEXT,
    p_link TEXT,
    p_exclude_user_id UUID DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.cw_notifications (user_id, type, title, body, link)
    SELECT p.id, p_type, p_title, p_body, p_link
    FROM public.cw_profiles p
    WHERE p.role = 'admin' AND NOT p.suspended
      AND (p_exclude_user_id IS NULL OR p.id <> p_exclude_user_id);
END;
$$;

-- Validate a proposed session slot against settings, overrides, blocked
-- periods and existing active bookings. Returns the session end instant.
-- Raises a client-friendly exception on the first problem found.
CREATE OR REPLACE FUNCTION public.cw__validate_slot(
    p_starts_at          TIMESTAMPTZ,
    p_duration_minutes   INT,
    p_exclude_booking_id UUID,
    p_check_advance      BOOLEAN,
    p_check_max_per_day  BOOLEAN
)
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_settings     public.cw_settings%ROWTYPE;
    v_override     public.cw_availability_overrides%ROWTYPE;
    v_has_override BOOLEAN;
    v_tz           TEXT;
    v_ends_at      TIMESTAMPTZ;
    v_start_local  TIMESTAMP;
    v_end_local    TIMESTAMP;
    v_date         DATE;
    v_weekday      INT;
    v_work_start   TIME;
    v_work_end     TIME;
    v_end_time     TIME;
    v_count        INT;
BEGIN
    IF p_starts_at IS NULL THEN
        RAISE EXCEPTION 'A session start time is required.';
    END IF;
    IF p_duration_minutes IS NULL OR p_duration_minutes <= 0 THEN
        RAISE EXCEPTION 'A valid session duration is required.';
    END IF;

    SELECT * INTO v_settings FROM public.cw_settings WHERE id = 1;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Argus Workspace settings are not configured yet.';
    END IF;

    IF NOT (p_duration_minutes = ANY (v_settings.durations)) THEN
        RAISE EXCEPTION 'Sessions must be one of the available durations (% minutes).',
            array_to_string(v_settings.durations, ', ');
    END IF;

    v_ends_at := p_starts_at + make_interval(mins => p_duration_minutes);

    IF p_starts_at <= now() THEN
        RAISE EXCEPTION 'That session time has already passed. Please pick a future slot.';
    END IF;
    IF p_check_advance
       AND p_starts_at < now() + (v_settings.min_advance_hours::double precision
                                  * INTERVAL '1 hour') THEN
        RAISE EXCEPTION 'Sessions must be booked at least % hours in advance.',
            trim_scale(v_settings.min_advance_hours);
    END IF;

    v_tz          := COALESCE(NULLIF(v_settings.timezone, ''), 'Asia/Kolkata');
    v_start_local := p_starts_at AT TIME ZONE v_tz;
    v_end_local   := v_ends_at AT TIME ZONE v_tz;
    v_date        := v_start_local::date;
    v_weekday     := EXTRACT(dow FROM v_start_local)::int;

    SELECT * INTO v_override
    FROM public.cw_availability_overrides WHERE date = v_date;
    v_has_override := FOUND;

    IF v_has_override THEN
        IF NOT v_override.is_open THEN
            RAISE EXCEPTION 'Argus Workspace is closed on %.',
                to_char(v_date, 'DD Mon YYYY');
        END IF;
        v_work_start := COALESCE(v_override.work_start, v_settings.work_start);
        v_work_end   := COALESCE(v_override.work_end, v_settings.work_end);
    ELSE
        IF NOT (v_weekday = ANY (v_settings.working_days)) THEN
            RAISE EXCEPTION 'Argus Workspace is not open on that day. Please pick another date.';
        END IF;
        v_work_start := v_settings.work_start;
        v_work_end   := v_settings.work_end;
    END IF;

    v_end_time := v_end_local::time;
    IF v_end_local::date = v_date + 1 AND v_end_time = TIME '00:00' THEN
        v_end_time := TIME '24:00';
    ELSIF v_end_local::date <> v_date THEN
        RAISE EXCEPTION 'Sessions must start and finish on the same day.';
    END IF;

    IF v_start_local::time < v_work_start OR v_end_time > v_work_end THEN
        RAISE EXCEPTION 'Sessions run between % and % (%). Please pick a time within working hours.',
            to_char(v_work_start, 'HH12:MI AM'),
            to_char(v_work_end, 'HH12:MI AM'),
            v_tz;
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.cw_blocked_periods b
        WHERE b.starts_at < v_ends_at AND b.ends_at > p_starts_at
    ) THEN
        RAISE EXCEPTION 'That time is unavailable (break, holiday or blocked period). Please pick another slot.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.cw_bookings b
        WHERE b.status IN ('confirmed', 'reschedule_requested', 'cancel_requested')
          AND b.starts_at < v_ends_at AND b.ends_at > p_starts_at
          AND (p_exclude_booking_id IS NULL OR b.id <> p_exclude_booking_id)
    ) THEN
        RAISE EXCEPTION 'That time slot is already booked. Please pick another slot.';
    END IF;

    IF p_check_max_per_day THEN
        SELECT count(*) INTO v_count
        FROM public.cw_bookings b
        WHERE b.status IN ('confirmed', 'reschedule_requested', 'cancel_requested')
          AND (b.starts_at AT TIME ZONE v_tz)::date = v_date;
        IF v_count >= v_settings.max_bookings_per_day THEN
            RAISE EXCEPTION 'All % session slots for that day are already taken. Please pick another date.',
                v_settings.max_bookings_per_day;
        END IF;
    END IF;

    RETURN v_ends_at;
END;
$$;

-- --------------------------------------------------------------------------
-- 6. Public capacity + public slot views (safe for anon: aggregates only)
-- --------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.cw_public_capacity()
RETURNS TABLE (
    total_capacity     NUMERIC,
    actual_usage       NUMERIC,
    reserved_capacity  NUMERIC,
    available_capacity NUMERIC,
    unit_label         TEXT,
    reset_period       TEXT,
    next_reset_at      TIMESTAMPTZ,
    warn_threshold_pct NUMERIC,
    low_threshold_pct  NUMERIC
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_reserved NUMERIC;
BEGIN
    SELECT COALESCE(sum(r.amount), 0) INTO v_reserved
    FROM public.cw_usage_reservations r
    WHERE r.status = 'active';

    RETURN QUERY
    SELECT s.total_capacity,
           s.actual_usage,
           v_reserved,
           s.total_capacity - s.actual_usage - v_reserved,
           s.unit_label,
           s.reset_period,
           s.next_reset_at,
           s.warn_threshold_pct,
           s.low_threshold_pct
    FROM public.cw_usage_settings s
    WHERE s.id = 1;
END;
$$;

-- Aggregate-only views. Owned by postgres with security_invoker = false
-- (the default), so they read past the underlying tables' RLS by design;
-- they expose times/kind only, never client or reason details.
CREATE OR REPLACE VIEW public.cw_public_booked_ranges
WITH (security_invoker = false) AS
SELECT b.starts_at, b.ends_at
FROM public.cw_bookings b
WHERE b.status IN ('confirmed', 'reschedule_requested', 'cancel_requested');

CREATE OR REPLACE VIEW public.cw_public_blocked_periods
WITH (security_invoker = false) AS
SELECT b.id, b.starts_at, b.ends_at, b.kind
FROM public.cw_blocked_periods b;

-- --------------------------------------------------------------------------
-- 7. Booking creation (shared core + client RPC + admin RPC)
-- --------------------------------------------------------------------------

-- Shared booking-creation core. Callers perform auth checks; this function
-- re-validates client/category/slot/capacity and writes project, booking,
-- reservation, activity, notifications and audit rows atomically.
-- The cw_usage_settings row is locked FOR UPDATE first, serialising all
-- capacity checks (and, via the exclusion constraint, slot conflicts).
CREATE OR REPLACE FUNCTION public.cw__create_booking(
    p_actor_id                 UUID,
    p_client_id                UUID,
    p_category_id              UUID,
    p_title                    TEXT,
    p_description              TEXT,
    p_starts_at                TIMESTAMPTZ,
    p_duration_minutes         INT,
    p_project_id               UUID,
    p_estimated_usage_override NUMERIC,
    p_check_advance            BOOLEAN,
    p_check_max_per_day        BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_usage       public.cw_usage_settings%ROWTYPE;
    v_client      public.cw_profiles%ROWTYPE;
    v_category    public.cw_categories%ROWTYPE;
    v_project     public.cw_projects%ROWTYPE;
    v_tz          TEXT;
    v_ends_at     TIMESTAMPTZ;
    v_estimate    NUMERIC;
    v_reserved    NUMERIC;
    v_available   NUMERIC;
    v_project_id  UUID;
    v_new_project BOOLEAN := false;
    v_booking_id  UUID := gen_random_uuid();
    v_code        TEXT;
    v_attempt     INT := 0;
    v_when        TEXT;
BEGIN
    SELECT * INTO v_usage FROM public.cw_usage_settings WHERE id = 1 FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Argus Workspace usage settings are not configured yet.';
    END IF;

    SELECT * INTO v_client FROM public.cw_profiles WHERE id = p_client_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'No Argus Workspace profile exists for this account yet.';
    END IF;
    IF v_client.suspended THEN
        RAISE EXCEPTION 'This account is suspended and cannot book sessions.';
    END IF;

    SELECT * INTO v_category FROM public.cw_categories WHERE id = p_category_id;
    IF NOT FOUND OR NOT v_category.is_active THEN
        RAISE EXCEPTION 'That work category is not available.';
    END IF;

    v_ends_at := public.cw__validate_slot(
        p_starts_at, p_duration_minutes, NULL,
        p_check_advance, p_check_max_per_day);

    IF p_estimated_usage_override IS NOT NULL AND p_estimated_usage_override < 0 THEN
        RAISE EXCEPTION 'Estimated usage cannot be negative.';
    END IF;
    v_estimate := COALESCE(
        p_estimated_usage_override,
        ceil(v_category.usage_per_30min * p_duration_minutes / 30.0));

    SELECT COALESCE(sum(r.amount), 0) INTO v_reserved
    FROM public.cw_usage_reservations r
    WHERE r.status = 'active';
    v_available := v_usage.total_capacity - v_usage.actual_usage - v_reserved;
    IF v_estimate > v_available THEN
        RAISE EXCEPTION 'Not enough Claude usage capacity remaining for this session (needs %, % available).',
            trim_scale(v_estimate), trim_scale(GREATEST(v_available, 0));
    END IF;

    -- Project: create, or reuse an existing one as a continuation session.
    IF p_project_id IS NULL THEN
        IF NULLIF(trim(COALESCE(p_title, '')), '') IS NULL THEN
            RAISE EXCEPTION 'A project title is required.';
        END IF;
        INSERT INTO public.cw_projects (
            client_id, category_id, title, description, status,
            estimated_duration_minutes, estimated_usage)
        VALUES (
            p_client_id, p_category_id, trim(p_title),
            NULLIF(trim(COALESCE(p_description, '')), ''), 'scheduled',
            p_duration_minutes, v_estimate)
        RETURNING id INTO v_project_id;
        v_new_project := true;
    ELSE
        SELECT * INTO v_project FROM public.cw_projects
        WHERE id = p_project_id FOR UPDATE;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'That project does not exist.';
        END IF;
        IF v_project.client_id <> p_client_id THEN
            RAISE EXCEPTION 'That project belongs to another client.';
        END IF;
        IF v_project.status = 'cancelled' THEN
            RAISE EXCEPTION 'That project was cancelled and cannot be booked again.';
        END IF;
        v_project_id := v_project.id;
        UPDATE public.cw_projects
        SET estimated_duration_minutes =
                COALESCE(estimated_duration_minutes, 0) + p_duration_minutes,
            estimated_usage = COALESCE(estimated_usage, 0) + v_estimate,
            status = CASE WHEN status = 'in_progress' THEN status
                          ELSE 'scheduled' END,
            completed_at = CASE WHEN status = 'completed' THEN NULL
                                ELSE completed_at END
        WHERE id = v_project_id;
    END IF;

    -- Booking row, retrying on booking_code collisions. The exclusion
    -- constraint is the backstop against a slot taken concurrently.
    LOOP
        v_attempt := v_attempt + 1;
        v_code := 'AW-' || upper(substr(
            md5(random()::text || clock_timestamp()::text || v_booking_id::text),
            1, 8));
        BEGIN
            INSERT INTO public.cw_bookings (
                id, booking_code, project_id, client_id, category_id,
                starts_at, ends_at, duration_minutes, status,
                estimated_usage, requirements, created_by)
            VALUES (
                v_booking_id, v_code, v_project_id, p_client_id, p_category_id,
                p_starts_at, v_ends_at, p_duration_minutes, 'confirmed',
                v_estimate,
                NULLIF(trim(COALESCE(p_description, '')), ''),
                p_actor_id);
            EXIT;
        EXCEPTION
            WHEN exclusion_violation THEN
                RAISE EXCEPTION 'That time slot is already booked. Please pick another slot.';
            WHEN unique_violation THEN
                IF v_attempt >= 10 THEN
                    RAISE EXCEPTION 'Could not generate a unique booking code. Please try again.';
                END IF;
        END;
    END LOOP;

    INSERT INTO public.cw_usage_reservations (booking_id, client_id, amount, status)
    VALUES (v_booking_id, p_client_id, v_estimate, 'active');

    SELECT COALESCE(NULLIF(timezone, ''), 'Asia/Kolkata') INTO v_tz
    FROM public.cw_settings WHERE id = 1;
    v_tz := COALESCE(v_tz, 'Asia/Kolkata');
    v_when := to_char(p_starts_at AT TIME ZONE v_tz, 'DD Mon YYYY, HH12:MI AM')
              || ' (' || v_tz || ')';

    IF v_new_project THEN
        INSERT INTO public.cw_activity_logs
            (project_id, booking_id, client_id, actor_id, type, description, visibility)
        VALUES (v_project_id, v_booking_id, p_client_id, p_actor_id,
                'project_created',
                'Project "' || trim(p_title) || '" created.', 'client');
    END IF;
    INSERT INTO public.cw_activity_logs
        (project_id, booking_id, client_id, actor_id, type, description, visibility)
    VALUES (v_project_id, v_booking_id, p_client_id, p_actor_id,
            'booking_confirmed',
            'Session ' || v_code || ' confirmed for ' || v_when
                || ' (' || p_duration_minutes || ' minutes).', 'client');

    INSERT INTO public.cw_notifications (user_id, type, title, body, link)
    VALUES (p_client_id, 'booking_confirmed', 'Booking confirmed',
            'Your session ' || v_code || ' is confirmed for ' || v_when || '.',
            '/workspace');
    PERFORM public.cw__notify_admins(
        'booking_created', 'New booking',
        COALESCE(v_client.full_name, v_client.email) || ' booked session '
            || v_code || ' for ' || v_when || '.',
        '/workspace', p_client_id);

    INSERT INTO public.cw_audit_logs (actor_id, action, entity, entity_id, details)
    VALUES (p_actor_id, 'booking_created', 'cw_bookings', v_booking_id::text,
            jsonb_build_object('booking_code', v_code,
                               'project_id', v_project_id,
                               'client_id', p_client_id,
                               'starts_at', p_starts_at,
                               'duration_minutes', p_duration_minutes,
                               'estimated_usage', v_estimate));

    RETURN jsonb_build_object(
        'booking_id', v_booking_id,
        'booking_code', v_code,
        'project_id', v_project_id,
        'estimated_usage', v_estimate,
        'available_after', v_available - v_estimate);
END;
$$;

-- Client self-service booking. Verified email required (admin exempt);
-- advance-notice and max-per-day rules always apply on this RPC.
CREATE OR REPLACE FUNCTION public.cw_create_booking(
    p_category_id      UUID,
    p_title            TEXT,
    p_description      TEXT,
    p_starts_at        TIMESTAMPTZ,
    p_duration_minutes INT,
    p_project_id       UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_is_admin BOOLEAN;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'You must be signed in to book a session.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.cw_profiles WHERE id = auth.uid()) THEN
        RAISE EXCEPTION 'No Argus Workspace profile exists for this account yet.';
    END IF;
    v_is_admin := public.cw_is_admin();
    IF NOT v_is_admin AND NOT EXISTS (
        SELECT 1 FROM auth.users u
        WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL
    ) THEN
        RAISE EXCEPTION 'Please verify your email address before booking a session.';
    END IF;

    RETURN public.cw__create_booking(
        auth.uid(), auth.uid(), p_category_id, p_title, p_description,
        p_starts_at, p_duration_minutes, p_project_id,
        NULL, NOT v_is_admin, true);
END;
$$;

-- Admin manual booking for any client. Exempt from advance-notice,
-- max-per-day and email-verification rules; slot/blocked/capacity checks
-- still apply, and the usage estimate may be overridden.
CREATE OR REPLACE FUNCTION public.cw_admin_create_booking(
    p_client_id        UUID,
    p_category_id      UUID,
    p_title            TEXT,
    p_description      TEXT,
    p_starts_at        TIMESTAMPTZ,
    p_duration_minutes INT,
    p_project_id       UUID DEFAULT NULL,
    p_estimated_usage  NUMERIC DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT public.cw_is_admin() THEN
        RAISE EXCEPTION 'Admin access required.';
    END IF;
    RETURN public.cw__create_booking(
        auth.uid(), p_client_id, p_category_id, p_title, p_description,
        p_starts_at, p_duration_minutes, p_project_id,
        p_estimated_usage, false, false);
END;
$$;

-- --------------------------------------------------------------------------
-- 8. Booking lifecycle RPCs
-- --------------------------------------------------------------------------

-- Cancel a booking (owner before the cancel cutoff, or admin anytime).
-- Releases the usage reservation; cancels the project when no other
-- active/completed sessions remain on it.
CREATE OR REPLACE FUNCTION public.cw_cancel_booking(
    p_booking_id UUID,
    p_reason     TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_booking  public.cw_bookings%ROWTYPE;
    v_settings public.cw_settings%ROWTYPE;
    v_is_admin BOOLEAN := public.cw_is_admin();
    v_released NUMERIC;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'You must be signed in to cancel a booking.';
    END IF;
    -- Lock order: usage settings first (as in booking creation).
    PERFORM 1 FROM public.cw_usage_settings WHERE id = 1 FOR UPDATE;

    SELECT * INTO v_booking FROM public.cw_bookings
    WHERE id = p_booking_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'That booking does not exist.';
    END IF;
    IF v_booking.client_id <> auth.uid() AND NOT v_is_admin THEN
        RAISE EXCEPTION 'You can only cancel your own bookings.';
    END IF;
    IF v_booking.status = 'cancelled' THEN
        RAISE EXCEPTION 'That booking is already cancelled.';
    END IF;
    IF v_booking.status IN ('completed', 'no_show') THEN
        RAISE EXCEPTION 'That session has already taken place and cannot be cancelled.';
    END IF;

    IF NOT v_is_admin THEN
        SELECT * INTO v_settings FROM public.cw_settings WHERE id = 1;
        IF FOUND AND now() > v_booking.starts_at
                - (v_settings.cancel_cutoff_hours::double precision
                   * INTERVAL '1 hour') THEN
            RAISE EXCEPTION 'Sessions can only be cancelled at least % hours before they start. Please request a cancellation instead.',
                trim_scale(v_settings.cancel_cutoff_hours);
        END IF;
    END IF;

    UPDATE public.cw_bookings
    SET status = 'cancelled',
        cancelled_at = now(),
        cancel_reason = COALESCE(NULLIF(trim(COALESCE(p_reason, '')), ''),
                                 cancel_reason),
        reschedule_requested_start = NULL
    WHERE id = p_booking_id;

    UPDATE public.cw_usage_reservations
    SET status = 'released', released_at = now()
    WHERE booking_id = p_booking_id AND status = 'active'
    RETURNING amount INTO v_released;
    IF v_released IS NOT NULL THEN
        INSERT INTO public.cw_usage_transactions
            (booking_id, type, amount, reason, actor_id)
        VALUES (p_booking_id, 'release', -v_released,
                COALESCE(NULLIF(trim(COALESCE(p_reason, '')), ''),
                         'Booking ' || v_booking.booking_code || ' cancelled'),
                auth.uid());
    END IF;

    -- Cancel the project only if nothing else is active on it, it is not
    -- completed, and no session was ever completed for it.
    UPDATE public.cw_projects p
    SET status = 'cancelled'
    WHERE p.id = v_booking.project_id
      AND p.status <> 'completed'
      AND NOT EXISTS (
          SELECT 1 FROM public.cw_bookings b
          WHERE b.project_id = p.id
            AND b.status IN ('confirmed', 'reschedule_requested',
                             'cancel_requested', 'completed'));

    INSERT INTO public.cw_activity_logs
        (project_id, booking_id, client_id, actor_id, type, description, visibility)
    VALUES (v_booking.project_id, p_booking_id, v_booking.client_id, auth.uid(),
            'booking_cancelled',
            'Session ' || v_booking.booking_code || ' was cancelled.', 'client');

    INSERT INTO public.cw_notifications (user_id, type, title, body, link)
    VALUES (v_booking.client_id, 'booking_cancelled', 'Booking cancelled',
            'Your session ' || v_booking.booking_code || ' has been cancelled.',
            '/workspace');
    PERFORM public.cw__notify_admins(
        'booking_cancelled', 'Booking cancelled',
        'Session ' || v_booking.booking_code || ' has been cancelled.',
        '/workspace', auth.uid());

    INSERT INTO public.cw_audit_logs (actor_id, action, entity, entity_id, details)
    VALUES (auth.uid(), 'booking_cancelled', 'cw_bookings', p_booking_id::text,
            jsonb_build_object('booking_code', v_booking.booking_code,
                               'reason', p_reason,
                               'released_usage', v_released));

    RETURN jsonb_build_object('booking_id', p_booking_id,
                              'booking_code', v_booking.booking_code,
                              'status', 'cancelled',
                              'released_usage', COALESCE(v_released, 0));
END;
$$;

-- Inside-cutoff cancellation request: slot and reservation stay held
-- until an admin approves via cw_cancel_booking().
CREATE OR REPLACE FUNCTION public.cw_request_cancel(
    p_booking_id UUID,
    p_reason     TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_booking public.cw_bookings%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'You must be signed in to request a cancellation.';
    END IF;
    SELECT * INTO v_booking FROM public.cw_bookings
    WHERE id = p_booking_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'That booking does not exist.';
    END IF;
    IF v_booking.client_id <> auth.uid() AND NOT public.cw_is_admin() THEN
        RAISE EXCEPTION 'You can only request cancellation of your own bookings.';
    END IF;
    IF v_booking.status = 'cancel_requested' THEN
        RAISE EXCEPTION 'A cancellation has already been requested for this booking.';
    END IF;
    IF v_booking.status NOT IN ('confirmed', 'reschedule_requested') THEN
        RAISE EXCEPTION 'This booking cannot be cancelled.';
    END IF;

    UPDATE public.cw_bookings
    SET status = 'cancel_requested',
        cancel_reason = NULLIF(trim(COALESCE(p_reason, '')), '')
    WHERE id = p_booking_id;

    INSERT INTO public.cw_activity_logs
        (project_id, booking_id, client_id, actor_id, type, description, visibility)
    VALUES (v_booking.project_id, p_booking_id, v_booking.client_id, auth.uid(),
            'cancel_requested',
            'Cancellation requested for session ' || v_booking.booking_code || '.',
            'client');
    PERFORM public.cw__notify_admins(
        'cancel_requested', 'Cancellation requested',
        'Cancellation requested for session ' || v_booking.booking_code
            || COALESCE(': ' || NULLIF(trim(COALESCE(p_reason, '')), ''), '.'),
        '/workspace', auth.uid());
    INSERT INTO public.cw_audit_logs (actor_id, action, entity, entity_id, details)
    VALUES (auth.uid(), 'cancel_requested', 'cw_bookings', p_booking_id::text,
            jsonb_build_object('booking_code', v_booking.booking_code,
                               'reason', p_reason));

    RETURN jsonb_build_object('booking_id', p_booking_id,
                              'booking_code', v_booking.booking_code,
                              'status', 'cancel_requested');
END;
$$;

-- Reschedule request: original slot stays held until an admin moves the
-- booking with cw_reschedule_booking().
CREATE OR REPLACE FUNCTION public.cw_request_reschedule(
    p_booking_id UUID,
    p_new_start  TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_booking public.cw_bookings%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'You must be signed in to request a reschedule.';
    END IF;
    IF p_new_start IS NULL OR p_new_start <= now() THEN
        RAISE EXCEPTION 'Please choose a future time for the rescheduled session.';
    END IF;
    SELECT * INTO v_booking FROM public.cw_bookings
    WHERE id = p_booking_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'That booking does not exist.';
    END IF;
    IF v_booking.client_id <> auth.uid() AND NOT public.cw_is_admin() THEN
        RAISE EXCEPTION 'You can only request rescheduling of your own bookings.';
    END IF;
    IF v_booking.status NOT IN ('confirmed', 'reschedule_requested') THEN
        RAISE EXCEPTION 'This booking cannot be rescheduled.';
    END IF;

    UPDATE public.cw_bookings
    SET status = 'reschedule_requested',
        reschedule_requested_start = p_new_start
    WHERE id = p_booking_id;

    INSERT INTO public.cw_activity_logs
        (project_id, booking_id, client_id, actor_id, type, description, visibility)
    VALUES (v_booking.project_id, p_booking_id, v_booking.client_id, auth.uid(),
            'reschedule_requested',
            'Reschedule requested for session ' || v_booking.booking_code || '.',
            'client');
    PERFORM public.cw__notify_admins(
        'reschedule_requested', 'Reschedule requested',
        'Reschedule requested for session ' || v_booking.booking_code || '.',
        '/workspace', auth.uid());
    INSERT INTO public.cw_audit_logs (actor_id, action, entity, entity_id, details)
    VALUES (auth.uid(), 'reschedule_requested', 'cw_bookings', p_booking_id::text,
            jsonb_build_object('booking_code', v_booking.booking_code,
                               'requested_start', p_new_start));

    RETURN jsonb_build_object('booking_id', p_booking_id,
                              'booking_code', v_booking.booking_code,
                              'status', 'reschedule_requested',
                              'reschedule_requested_start', p_new_start);
END;
$$;

-- Move a booking to a new start time. Admin anytime; owner only before
-- the reschedule cutoff (and the new time must satisfy advance notice).
CREATE OR REPLACE FUNCTION public.cw_reschedule_booking(
    p_booking_id UUID,
    p_new_start  TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_booking  public.cw_bookings%ROWTYPE;
    v_settings public.cw_settings%ROWTYPE;
    v_is_admin BOOLEAN := public.cw_is_admin();
    v_ends_at  TIMESTAMPTZ;
    v_tz       TEXT;
    v_when     TEXT;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'You must be signed in to reschedule a booking.';
    END IF;
    SELECT * INTO v_booking FROM public.cw_bookings
    WHERE id = p_booking_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'That booking does not exist.';
    END IF;
    IF v_booking.client_id <> auth.uid() AND NOT v_is_admin THEN
        RAISE EXCEPTION 'You can only reschedule your own bookings.';
    END IF;
    IF v_booking.status NOT IN ('confirmed', 'reschedule_requested') THEN
        RAISE EXCEPTION 'This booking cannot be rescheduled.';
    END IF;

    IF NOT v_is_admin THEN
        SELECT * INTO v_settings FROM public.cw_settings WHERE id = 1;
        IF FOUND AND now() > v_booking.starts_at
                - (v_settings.reschedule_cutoff_hours::double precision
                   * INTERVAL '1 hour') THEN
            RAISE EXCEPTION 'Sessions can only be rescheduled at least % hours before they start. Please request a reschedule instead.',
                trim_scale(v_settings.reschedule_cutoff_hours);
        END IF;
    END IF;

    -- Revalidate working hours / blocked periods / conflicts (excluding
    -- self); advance notice applies to clients only; max-per-day does not
    -- apply to moves.
    v_ends_at := public.cw__validate_slot(
        p_new_start, v_booking.duration_minutes, p_booking_id,
        NOT v_is_admin, false);

    BEGIN
        UPDATE public.cw_bookings
        SET starts_at = p_new_start,
            ends_at = v_ends_at,
            status = 'confirmed',
            reschedule_requested_start = NULL
        WHERE id = p_booking_id;
    EXCEPTION
        WHEN exclusion_violation THEN
            RAISE EXCEPTION 'That time slot is already booked. Please pick another slot.';
    END;

    UPDATE public.cw_projects
    SET status = 'scheduled'
    WHERE id = v_booking.project_id
      AND status NOT IN ('completed', 'in_progress', 'cancelled');

    SELECT COALESCE(NULLIF(timezone, ''), 'Asia/Kolkata') INTO v_tz
    FROM public.cw_settings WHERE id = 1;
    v_when := to_char(p_new_start AT TIME ZONE COALESCE(v_tz, 'Asia/Kolkata'),
                      'DD Mon YYYY, HH12:MI AM');

    INSERT INTO public.cw_activity_logs
        (project_id, booking_id, client_id, actor_id, type, description, visibility)
    VALUES (v_booking.project_id, p_booking_id, v_booking.client_id, auth.uid(),
            'booking_rescheduled',
            'Session ' || v_booking.booking_code || ' rescheduled to '
                || v_when || '.', 'client');
    INSERT INTO public.cw_notifications (user_id, type, title, body, link)
    VALUES (v_booking.client_id, 'booking_rescheduled', 'Booking rescheduled',
            'Your session ' || v_booking.booking_code
                || ' has been rescheduled to ' || v_when || '.',
            '/workspace');
    PERFORM public.cw__notify_admins(
        'booking_rescheduled', 'Booking rescheduled',
        'Session ' || v_booking.booking_code || ' rescheduled to '
            || v_when || '.',
        '/workspace', auth.uid());
    INSERT INTO public.cw_audit_logs (actor_id, action, entity, entity_id, details)
    VALUES (auth.uid(), 'booking_rescheduled', 'cw_bookings', p_booking_id::text,
            jsonb_build_object('booking_code', v_booking.booking_code,
                               'old_start', v_booking.starts_at,
                               'new_start', p_new_start));

    RETURN jsonb_build_object('booking_id', p_booking_id,
                              'booking_code', v_booking.booking_code,
                              'status', 'confirmed',
                              'starts_at', p_new_start,
                              'ends_at', v_ends_at);
END;
$$;

-- Admin completes a session: reconciles the reservation into actual usage
-- and moves the project to under_review (admin marks it completed after
-- delivering files).
CREATE OR REPLACE FUNCTION public.cw_complete_booking(
    p_booking_id              UUID,
    p_actual_usage            NUMERIC,
    p_actual_duration_minutes INT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_booking  public.cw_bookings%ROWTYPE;
    v_usage    public.cw_usage_settings%ROWTYPE;
    v_previous NUMERIC;
    v_new      NUMERIC;
    v_duration INT;
BEGIN
    IF NOT public.cw_is_admin() THEN
        RAISE EXCEPTION 'Admin access required.';
    END IF;
    IF p_actual_usage IS NULL OR p_actual_usage < 0 THEN
        RAISE EXCEPTION 'Actual usage must be zero or more.';
    END IF;
    IF p_actual_duration_minutes IS NOT NULL AND p_actual_duration_minutes < 0 THEN
        RAISE EXCEPTION 'Actual duration cannot be negative.';
    END IF;

    SELECT * INTO v_usage FROM public.cw_usage_settings WHERE id = 1 FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Argus Workspace usage settings are not configured yet.';
    END IF;

    SELECT * INTO v_booking FROM public.cw_bookings
    WHERE id = p_booking_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'That booking does not exist.';
    END IF;
    IF v_booking.status = 'completed' THEN
        RAISE EXCEPTION 'That booking is already completed.';
    END IF;
    IF v_booking.status NOT IN ('confirmed', 'reschedule_requested',
                                'cancel_requested') THEN
        RAISE EXCEPTION 'Only an active booking can be completed.';
    END IF;

    v_duration := COALESCE(p_actual_duration_minutes, v_booking.duration_minutes);
    v_previous := v_usage.actual_usage;
    v_new      := v_previous + p_actual_usage;

    UPDATE public.cw_bookings
    SET status = 'completed',
        actual_usage = p_actual_usage,
        reschedule_requested_start = NULL
    WHERE id = p_booking_id;

    UPDATE public.cw_usage_reservations
    SET status = 'reconciled'
    WHERE booking_id = p_booking_id AND status = 'active';

    UPDATE public.cw_usage_settings
    SET actual_usage = v_new, updated_by = auth.uid()
    WHERE id = 1;

    INSERT INTO public.cw_usage_transactions
        (booking_id, type, amount, previous_actual, new_actual, reason, actor_id)
    VALUES (p_booking_id, 'reconciliation', p_actual_usage,
            v_previous, v_new,
            'Session ' || v_booking.booking_code || ' completed', auth.uid());

    UPDATE public.cw_projects
    SET actual_duration_minutes =
            COALESCE(actual_duration_minutes, 0) + v_duration,
        actual_usage = COALESCE(actual_usage, 0) + p_actual_usage,
        status = CASE WHEN status = 'completed' THEN status
                      ELSE 'under_review' END
    WHERE id = v_booking.project_id;

    INSERT INTO public.cw_activity_logs
        (project_id, booking_id, client_id, actor_id, type, description, visibility)
    VALUES (v_booking.project_id, p_booking_id, v_booking.client_id, auth.uid(),
            'booking_completed',
            'Session ' || v_booking.booking_code || ' completed.', 'client');
    INSERT INTO public.cw_notifications (user_id, type, title, body, link)
    VALUES (v_booking.client_id, 'booking_completed', 'Session completed',
            'Your session ' || v_booking.booking_code
                || ' is complete and under review.',
            '/workspace');
    INSERT INTO public.cw_audit_logs (actor_id, action, entity, entity_id, details)
    VALUES (auth.uid(), 'booking_completed', 'cw_bookings', p_booking_id::text,
            jsonb_build_object('booking_code', v_booking.booking_code,
                               'actual_usage', p_actual_usage,
                               'actual_duration_minutes', v_duration));

    RETURN jsonb_build_object('booking_id', p_booking_id,
                              'booking_code', v_booking.booking_code,
                              'status', 'completed',
                              'actual_usage', p_actual_usage,
                              'total_actual_usage', v_new);
END;
$$;

-- --------------------------------------------------------------------------
-- 9. Admin usage + client-management RPCs
-- --------------------------------------------------------------------------

-- Record the real Claude allowance usage seen on the dashboard.
CREATE OR REPLACE FUNCTION public.cw_adjust_usage(
    p_new_actual NUMERIC,
    p_reason     TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_usage    public.cw_usage_settings%ROWTYPE;
    v_previous NUMERIC;
BEGIN
    IF NOT public.cw_is_admin() THEN
        RAISE EXCEPTION 'Admin access required.';
    END IF;
    IF p_new_actual IS NULL OR p_new_actual < 0 THEN
        RAISE EXCEPTION 'Actual usage must be zero or more.';
    END IF;
    SELECT * INTO v_usage FROM public.cw_usage_settings WHERE id = 1 FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Argus Workspace usage settings are not configured yet.';
    END IF;
    v_previous := v_usage.actual_usage;

    UPDATE public.cw_usage_settings
    SET actual_usage = p_new_actual,
        last_recorded_actual_pct = p_new_actual,
        last_recorded_at = now(),
        updated_by = auth.uid()
    WHERE id = 1;

    INSERT INTO public.cw_usage_transactions
        (type, amount, previous_actual, new_actual, reason, actor_id)
    VALUES ('actual_update', p_new_actual - v_previous,
            v_previous, p_new_actual, p_reason, auth.uid());
    INSERT INTO public.cw_audit_logs (actor_id, action, entity, entity_id, details)
    VALUES (auth.uid(), 'usage_actual_update', 'cw_usage_settings', '1',
            jsonb_build_object('previous_actual', v_previous,
                               'new_actual', p_new_actual,
                               'reason', p_reason));

    RETURN jsonb_build_object('previous_actual', v_previous,
                              'actual_usage', p_new_actual);
END;
$$;

-- Add (or subtract, floored at zero) actual usage.
CREATE OR REPLACE FUNCTION public.cw_add_usage(
    p_delta  NUMERIC,
    p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_usage    public.cw_usage_settings%ROWTYPE;
    v_previous NUMERIC;
    v_new      NUMERIC;
BEGIN
    IF NOT public.cw_is_admin() THEN
        RAISE EXCEPTION 'Admin access required.';
    END IF;
    IF p_delta IS NULL THEN
        RAISE EXCEPTION 'A usage amount is required.';
    END IF;
    SELECT * INTO v_usage FROM public.cw_usage_settings WHERE id = 1 FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Argus Workspace usage settings are not configured yet.';
    END IF;
    v_previous := v_usage.actual_usage;
    v_new      := GREATEST(v_previous + p_delta, 0);

    UPDATE public.cw_usage_settings
    SET actual_usage = v_new, updated_by = auth.uid()
    WHERE id = 1;

    INSERT INTO public.cw_usage_transactions
        (type, amount, previous_actual, new_actual, reason, actor_id)
    VALUES ('adjustment', v_new - v_previous,
            v_previous, v_new, p_reason, auth.uid());
    INSERT INTO public.cw_audit_logs (actor_id, action, entity, entity_id, details)
    VALUES (auth.uid(), 'usage_adjustment', 'cw_usage_settings', '1',
            jsonb_build_object('delta', p_delta,
                               'previous_actual', v_previous,
                               'new_actual', v_new,
                               'reason', p_reason));

    RETURN jsonb_build_object('previous_actual', v_previous,
                              'actual_usage', v_new);
END;
$$;

-- Reset actual usage for a new allowance period. Active reservations for
-- upcoming bookings are kept: they now count against the fresh capacity.
CREATE OR REPLACE FUNCTION public.cw_reset_usage(
    p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_usage    public.cw_usage_settings%ROWTYPE;
    v_previous NUMERIC;
    v_next     TIMESTAMPTZ;
    v_tz       TEXT;
BEGIN
    IF NOT public.cw_is_admin() THEN
        RAISE EXCEPTION 'Admin access required.';
    END IF;
    SELECT * INTO v_usage FROM public.cw_usage_settings WHERE id = 1 FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Argus Workspace usage settings are not configured yet.';
    END IF;
    v_previous := v_usage.actual_usage;

    SELECT COALESCE(NULLIF(timezone, ''), 'Asia/Kolkata') INTO v_tz
    FROM public.cw_settings WHERE id = 1;
    v_next := public.cw__compute_next_reset(
        v_usage.reset_period, v_usage.reset_weekday, v_usage.reset_time,
        COALESCE(v_tz, 'Asia/Kolkata'));

    UPDATE public.cw_usage_settings
    SET actual_usage = 0,
        last_recorded_actual_pct = 0,
        last_recorded_at = now(),
        next_reset_at = v_next,
        updated_by = auth.uid()
    WHERE id = 1;

    INSERT INTO public.cw_usage_transactions
        (type, amount, previous_actual, new_actual, reason, actor_id)
    VALUES ('reset', -v_previous, v_previous, 0, p_reason, auth.uid());
    INSERT INTO public.cw_audit_logs (actor_id, action, entity, entity_id, details)
    VALUES (auth.uid(), 'usage_reset', 'cw_usage_settings', '1',
            jsonb_build_object('previous_actual', v_previous,
                               'next_reset_at', v_next,
                               'reason', p_reason));

    RETURN jsonb_build_object('previous_actual', v_previous,
                              'actual_usage', 0,
                              'next_reset_at', v_next);
END;
$$;

-- Change a booking's reserved usage allocation (capacity-checked).
CREATE OR REPLACE FUNCTION public.cw_update_allocation(
    p_booking_id UUID,
    p_amount     NUMERIC,
    p_reason     TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_usage       public.cw_usage_settings%ROWTYPE;
    v_booking     public.cw_bookings%ROWTYPE;
    v_old_amount  NUMERIC;
    v_reserved    NUMERIC;
    v_available   NUMERIC;
BEGIN
    IF NOT public.cw_is_admin() THEN
        RAISE EXCEPTION 'Admin access required.';
    END IF;
    IF p_amount IS NULL OR p_amount < 0 THEN
        RAISE EXCEPTION 'Allocation must be zero or more.';
    END IF;
    SELECT * INTO v_usage FROM public.cw_usage_settings WHERE id = 1 FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Argus Workspace usage settings are not configured yet.';
    END IF;

    SELECT * INTO v_booking FROM public.cw_bookings
    WHERE id = p_booking_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'That booking does not exist.';
    END IF;

    SELECT amount INTO v_old_amount FROM public.cw_usage_reservations
    WHERE booking_id = p_booking_id AND status = 'active' FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'That booking has no active usage reservation to update.';
    END IF;

    SELECT COALESCE(sum(r.amount), 0) INTO v_reserved
    FROM public.cw_usage_reservations r WHERE r.status = 'active';
    v_available := v_usage.total_capacity - v_usage.actual_usage
                   - v_reserved + v_old_amount;
    IF p_amount > v_available THEN
        RAISE EXCEPTION 'Not enough Claude usage capacity remaining (needs %, % available).',
            trim_scale(p_amount), trim_scale(GREATEST(v_available, 0));
    END IF;

    UPDATE public.cw_bookings SET estimated_usage = p_amount
    WHERE id = p_booking_id;
    UPDATE public.cw_usage_reservations SET amount = p_amount
    WHERE booking_id = p_booking_id AND status = 'active';

    INSERT INTO public.cw_usage_transactions
        (booking_id, type, amount, reason, actor_id)
    VALUES (p_booking_id, 'allocation', p_amount - v_old_amount,
            p_reason, auth.uid());
    INSERT INTO public.cw_activity_logs
        (project_id, booking_id, client_id, actor_id, type, description, visibility)
    VALUES (v_booking.project_id, p_booking_id, v_booking.client_id, auth.uid(),
            'usage_allocation_updated',
            'Usage allocation for session ' || v_booking.booking_code
                || ' changed from ' || trim_scale(v_old_amount)
                || ' to ' || trim_scale(p_amount) || '.', 'private');
    INSERT INTO public.cw_audit_logs (actor_id, action, entity, entity_id, details)
    VALUES (auth.uid(), 'usage_allocation_updated', 'cw_bookings',
            p_booking_id::text,
            jsonb_build_object('booking_code', v_booking.booking_code,
                               'old_amount', v_old_amount,
                               'new_amount', p_amount,
                               'reason', p_reason));

    RETURN jsonb_build_object('booking_id', p_booking_id,
                              'old_amount', v_old_amount,
                              'amount', p_amount);
END;
$$;

-- Release a booking's reservation without cancelling the booking.
CREATE OR REPLACE FUNCTION public.cw_release_reservation(
    p_booking_id UUID,
    p_reason     TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_booking  public.cw_bookings%ROWTYPE;
    v_released NUMERIC;
BEGIN
    IF NOT public.cw_is_admin() THEN
        RAISE EXCEPTION 'Admin access required.';
    END IF;
    PERFORM 1 FROM public.cw_usage_settings WHERE id = 1 FOR UPDATE;

    SELECT * INTO v_booking FROM public.cw_bookings
    WHERE id = p_booking_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'That booking does not exist.';
    END IF;

    UPDATE public.cw_usage_reservations
    SET status = 'released', released_at = now()
    WHERE booking_id = p_booking_id AND status = 'active'
    RETURNING amount INTO v_released;
    IF v_released IS NULL THEN
        RAISE EXCEPTION 'That booking has no active usage reservation to release.';
    END IF;

    INSERT INTO public.cw_usage_transactions
        (booking_id, type, amount, reason, actor_id)
    VALUES (p_booking_id, 'release', -v_released, p_reason, auth.uid());
    INSERT INTO public.cw_activity_logs
        (project_id, booking_id, client_id, actor_id, type, description, visibility)
    VALUES (v_booking.project_id, p_booking_id, v_booking.client_id, auth.uid(),
            'reservation_released',
            'Usage reservation for session ' || v_booking.booking_code
                || ' released.', 'private');
    INSERT INTO public.cw_audit_logs (actor_id, action, entity, entity_id, details)
    VALUES (auth.uid(), 'reservation_released', 'cw_bookings',
            p_booking_id::text,
            jsonb_build_object('booking_code', v_booking.booking_code,
                               'released_usage', v_released,
                               'reason', p_reason));

    RETURN jsonb_build_object('booking_id', p_booking_id,
                              'released_usage', v_released);
END;
$$;

-- Admin: change a client's role (cannot demote yourself).
CREATE OR REPLACE FUNCTION public.cw_set_client_role(
    p_user_id UUID,
    p_role    TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_profile public.cw_profiles%ROWTYPE;
BEGIN
    IF NOT public.cw_is_admin() THEN
        RAISE EXCEPTION 'Admin access required.';
    END IF;
    IF p_role NOT IN ('client', 'admin') THEN
        RAISE EXCEPTION 'Role must be client or admin.';
    END IF;
    IF p_user_id = auth.uid() AND p_role <> 'admin' THEN
        RAISE EXCEPTION 'You cannot demote your own admin account.';
    END IF;

    SELECT * INTO v_profile FROM public.cw_profiles
    WHERE id = p_user_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'That user does not exist.';
    END IF;

    UPDATE public.cw_profiles SET role = p_role WHERE id = p_user_id;

    INSERT INTO public.cw_notifications (user_id, type, title, body, link)
    VALUES (p_user_id, 'role_updated', 'Account role updated',
            'Your Argus Workspace role is now ' || p_role || '.', '/workspace');
    INSERT INTO public.cw_audit_logs (actor_id, action, entity, entity_id, details)
    VALUES (auth.uid(), 'client_role_updated', 'cw_profiles', p_user_id::text,
            jsonb_build_object('old_role', v_profile.role, 'new_role', p_role));

    RETURN jsonb_build_object('user_id', p_user_id, 'role', p_role);
END;
$$;

-- Admin: suspend / unsuspend a client (cannot suspend yourself).
CREATE OR REPLACE FUNCTION public.cw_set_client_suspended(
    p_user_id   UUID,
    p_suspended BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_profile public.cw_profiles%ROWTYPE;
BEGIN
    IF NOT public.cw_is_admin() THEN
        RAISE EXCEPTION 'Admin access required.';
    END IF;
    IF p_suspended IS NULL THEN
        RAISE EXCEPTION 'A suspension value is required.';
    END IF;
    IF p_user_id = auth.uid() AND p_suspended THEN
        RAISE EXCEPTION 'You cannot suspend your own admin account.';
    END IF;

    SELECT * INTO v_profile FROM public.cw_profiles
    WHERE id = p_user_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'That user does not exist.';
    END IF;

    UPDATE public.cw_profiles SET suspended = p_suspended WHERE id = p_user_id;

    INSERT INTO public.cw_notifications (user_id, type, title, body, link)
    VALUES (p_user_id,
            CASE WHEN p_suspended THEN 'account_suspended'
                 ELSE 'account_unsuspended' END,
            CASE WHEN p_suspended THEN 'Account suspended'
                 ELSE 'Account reactivated' END,
            CASE WHEN p_suspended
                 THEN 'Your Argus Workspace account has been suspended.'
                 ELSE 'Your Argus Workspace account has been reactivated.' END,
            '/workspace');
    INSERT INTO public.cw_audit_logs (actor_id, action, entity, entity_id, details)
    VALUES (auth.uid(), 'client_suspension_updated', 'cw_profiles',
            p_user_id::text,
            jsonb_build_object('old_suspended', v_profile.suspended,
                               'new_suspended', p_suspended));

    RETURN jsonb_build_object('user_id', p_user_id, 'suspended', p_suspended);
END;
$$;

-- --------------------------------------------------------------------------
-- 10. Auth triggers + backfill
-- --------------------------------------------------------------------------

-- SECURITY FIX: role is NEVER taken from raw_user_meta_data (previously
-- anyone could self-assign instructor/admin at signup). Role is derived
-- only from whether a reg_no was supplied: student (mentor-os) vs client
-- (Argus Workspace). This merged version also preserves the live DB's
-- email/phone capture and user_roles grant from the earlier parallel
-- schema, so existing signup behaviour does not regress.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
    CHECK (role IN ('client', 'student', 'instructor', 'admin'));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_reg_no TEXT := NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'reg_no', '')), '');
BEGIN
    INSERT INTO public.profiles (id, full_name, reg_no, role, email, phone)
    VALUES (
        NEW.id,
        trim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')),
        v_reg_no,
        CASE WHEN v_reg_no IS NOT NULL THEN 'student' ELSE 'client' END,
        NEW.email,
        NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'phone', '')), '')
    )
    ON CONFLICT (id) DO UPDATE
        SET email = COALESCE(EXCLUDED.email, public.profiles.email),
            full_name = CASE WHEN COALESCE(public.profiles.full_name, '') = ''
                             THEN EXCLUDED.full_name ELSE public.profiles.full_name END,
            phone = COALESCE(public.profiles.phone, EXCLUDED.phone);

    BEGIN
        INSERT INTO public.user_roles (user_id, role)
        VALUES (NEW.id, 'client')
        ON CONFLICT (user_id) DO NOTHING;
    EXCEPTION WHEN undefined_table THEN
        NULL;
    END;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Argus Workspace profile on signup. Only sgsjawah@gmail.com gets admin;
-- metadata can never influence the role.
CREATE OR REPLACE FUNCTION public.cw_handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.cw_profiles (id, email, full_name, phone, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.email, ''),
        COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''),
                 NULLIF(NEW.raw_user_meta_data ->> 'name', '')),
        COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'phone', ''), NEW.phone),
        CASE WHEN lower(COALESCE(NEW.email, '')) = 'sgsjawah@gmail.com'
             THEN 'admin' ELSE 'client' END
    )
    ON CONFLICT (id) DO NOTHING;

    -- Tell existing admins about the new registration (never the new user
    -- themselves, e.g. when the admin account is first created). A failure
    -- here must never block signup.
    BEGIN
        PERFORM public.cw__notify_admins(
            'new_registration', 'New registration',
            COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''),
                     NEW.email, 'A new user')
                || ' just registered for Argus Workspace.',
            '/workspace', NEW.id);
    EXCEPTION WHEN OTHERS THEN
        NULL;
    END;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS cw_on_auth_user_created ON auth.users;
CREATE TRIGGER cw_on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.cw_handle_new_user();

-- Backfill Argus Workspace profiles for every existing auth user, and
-- make sure the admin account really is an unsuspended admin.
INSERT INTO public.cw_profiles (id, email, full_name, phone, role)
SELECT u.id,
       COALESCE(u.email, ''),
       COALESCE(NULLIF(u.raw_user_meta_data ->> 'full_name', ''),
                NULLIF(u.raw_user_meta_data ->> 'name', '')),
       COALESCE(NULLIF(u.raw_user_meta_data ->> 'phone', ''), u.phone),
       CASE WHEN lower(COALESCE(u.email, '')) = 'sgsjawah@gmail.com'
            THEN 'admin' ELSE 'client' END
FROM auth.users u
ON CONFLICT (id) DO NOTHING;

UPDATE public.cw_profiles
SET role = 'admin', suspended = false
WHERE lower(email) = 'sgsjawah@gmail.com'
  AND (role <> 'admin' OR suspended);

-- --------------------------------------------------------------------------
-- 11. Row Level Security
-- --------------------------------------------------------------------------

ALTER TABLE public.cw_profiles              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_categories            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_settings              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_availability_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_blocked_periods       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_usage_settings        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_projects              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_bookings              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_usage_reservations    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_usage_transactions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_project_files         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_activity_logs         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_admin_notes           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_notifications         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cw_audit_logs            ENABLE ROW LEVEL SECURITY;

-- cw_profiles: own row or admin. Insert-own is a safe fallback if the app
-- ever creates the profile itself (role forced to client, not suspended);
-- the guard trigger blocks role/suspended self-escalation on update.
DROP POLICY IF EXISTS cw_profiles_select ON public.cw_profiles;
CREATE POLICY cw_profiles_select ON public.cw_profiles
    FOR SELECT TO authenticated
    USING (id = auth.uid() OR public.cw_is_admin());

DROP POLICY IF EXISTS cw_profiles_insert ON public.cw_profiles;
CREATE POLICY cw_profiles_insert ON public.cw_profiles
    FOR INSERT TO authenticated
    WITH CHECK ((id = auth.uid() AND role = 'client' AND NOT suspended
                 AND lower(email) <> 'sgsjawah@gmail.com')
                OR public.cw_is_admin());

DROP POLICY IF EXISTS cw_profiles_update ON public.cw_profiles;
CREATE POLICY cw_profiles_update ON public.cw_profiles
    FOR UPDATE TO authenticated
    USING (id = auth.uid() OR public.cw_is_admin())
    WITH CHECK (id = auth.uid() OR public.cw_is_admin());

DROP POLICY IF EXISTS cw_profiles_delete ON public.cw_profiles;
CREATE POLICY cw_profiles_delete ON public.cw_profiles
    FOR DELETE TO authenticated
    USING (public.cw_is_admin());

-- Public catalogue/config: readable by anyone, writable by admins only.
DROP POLICY IF EXISTS cw_categories_select ON public.cw_categories;
CREATE POLICY cw_categories_select ON public.cw_categories
    FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS cw_categories_insert ON public.cw_categories;
CREATE POLICY cw_categories_insert ON public.cw_categories
    FOR INSERT TO authenticated WITH CHECK (public.cw_is_admin());
DROP POLICY IF EXISTS cw_categories_update ON public.cw_categories;
CREATE POLICY cw_categories_update ON public.cw_categories
    FOR UPDATE TO authenticated
    USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());
DROP POLICY IF EXISTS cw_categories_delete ON public.cw_categories;
CREATE POLICY cw_categories_delete ON public.cw_categories
    FOR DELETE TO authenticated USING (public.cw_is_admin());

DROP POLICY IF EXISTS cw_settings_select ON public.cw_settings;
CREATE POLICY cw_settings_select ON public.cw_settings
    FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS cw_settings_insert ON public.cw_settings;
CREATE POLICY cw_settings_insert ON public.cw_settings
    FOR INSERT TO authenticated WITH CHECK (public.cw_is_admin());
DROP POLICY IF EXISTS cw_settings_update ON public.cw_settings;
CREATE POLICY cw_settings_update ON public.cw_settings
    FOR UPDATE TO authenticated
    USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());
DROP POLICY IF EXISTS cw_settings_delete ON public.cw_settings;
CREATE POLICY cw_settings_delete ON public.cw_settings
    FOR DELETE TO authenticated USING (public.cw_is_admin());

DROP POLICY IF EXISTS cw_availability_overrides_select ON public.cw_availability_overrides;
CREATE POLICY cw_availability_overrides_select ON public.cw_availability_overrides
    FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS cw_availability_overrides_insert ON public.cw_availability_overrides;
CREATE POLICY cw_availability_overrides_insert ON public.cw_availability_overrides
    FOR INSERT TO authenticated WITH CHECK (public.cw_is_admin());
DROP POLICY IF EXISTS cw_availability_overrides_update ON public.cw_availability_overrides;
CREATE POLICY cw_availability_overrides_update ON public.cw_availability_overrides
    FOR UPDATE TO authenticated
    USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());
DROP POLICY IF EXISTS cw_availability_overrides_delete ON public.cw_availability_overrides;
CREATE POLICY cw_availability_overrides_delete ON public.cw_availability_overrides
    FOR DELETE TO authenticated USING (public.cw_is_admin());

-- Admin-only tables (public sees blocked periods / capacity via the
-- aggregate views and cw_public_capacity() only).
DROP POLICY IF EXISTS cw_blocked_periods_admin ON public.cw_blocked_periods;
CREATE POLICY cw_blocked_periods_admin ON public.cw_blocked_periods
    FOR ALL TO authenticated
    USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

DROP POLICY IF EXISTS cw_usage_settings_admin ON public.cw_usage_settings;
CREATE POLICY cw_usage_settings_admin ON public.cw_usage_settings
    FOR ALL TO authenticated
    USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

DROP POLICY IF EXISTS cw_usage_transactions_admin ON public.cw_usage_transactions;
CREATE POLICY cw_usage_transactions_admin ON public.cw_usage_transactions
    FOR ALL TO authenticated
    USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

DROP POLICY IF EXISTS cw_audit_logs_admin ON public.cw_audit_logs;
CREATE POLICY cw_audit_logs_admin ON public.cw_audit_logs
    FOR ALL TO authenticated
    USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

DROP POLICY IF EXISTS cw_admin_notes_admin ON public.cw_admin_notes;
CREATE POLICY cw_admin_notes_admin ON public.cw_admin_notes
    FOR ALL TO authenticated
    USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());

-- Projects/bookings: clients read their own; all writes are admin-direct
-- or via the SECURITY DEFINER RPCs.
DROP POLICY IF EXISTS cw_projects_select ON public.cw_projects;
CREATE POLICY cw_projects_select ON public.cw_projects
    FOR SELECT TO authenticated
    USING (client_id = auth.uid() OR public.cw_is_admin());
DROP POLICY IF EXISTS cw_projects_insert ON public.cw_projects;
CREATE POLICY cw_projects_insert ON public.cw_projects
    FOR INSERT TO authenticated WITH CHECK (public.cw_is_admin());
DROP POLICY IF EXISTS cw_projects_update ON public.cw_projects;
CREATE POLICY cw_projects_update ON public.cw_projects
    FOR UPDATE TO authenticated
    USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());
DROP POLICY IF EXISTS cw_projects_delete ON public.cw_projects;
CREATE POLICY cw_projects_delete ON public.cw_projects
    FOR DELETE TO authenticated USING (public.cw_is_admin());

DROP POLICY IF EXISTS cw_bookings_select ON public.cw_bookings;
CREATE POLICY cw_bookings_select ON public.cw_bookings
    FOR SELECT TO authenticated
    USING (client_id = auth.uid() OR public.cw_is_admin());
DROP POLICY IF EXISTS cw_bookings_insert ON public.cw_bookings;
CREATE POLICY cw_bookings_insert ON public.cw_bookings
    FOR INSERT TO authenticated WITH CHECK (public.cw_is_admin());
DROP POLICY IF EXISTS cw_bookings_update ON public.cw_bookings;
CREATE POLICY cw_bookings_update ON public.cw_bookings
    FOR UPDATE TO authenticated
    USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());
DROP POLICY IF EXISTS cw_bookings_delete ON public.cw_bookings;
CREATE POLICY cw_bookings_delete ON public.cw_bookings
    FOR DELETE TO authenticated USING (public.cw_is_admin());

DROP POLICY IF EXISTS cw_usage_reservations_select ON public.cw_usage_reservations;
CREATE POLICY cw_usage_reservations_select ON public.cw_usage_reservations
    FOR SELECT TO authenticated
    USING (client_id = auth.uid() OR public.cw_is_admin());
DROP POLICY IF EXISTS cw_usage_reservations_insert ON public.cw_usage_reservations;
CREATE POLICY cw_usage_reservations_insert ON public.cw_usage_reservations
    FOR INSERT TO authenticated WITH CHECK (public.cw_is_admin());
DROP POLICY IF EXISTS cw_usage_reservations_update ON public.cw_usage_reservations;
CREATE POLICY cw_usage_reservations_update ON public.cw_usage_reservations
    FOR UPDATE TO authenticated
    USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());
DROP POLICY IF EXISTS cw_usage_reservations_delete ON public.cw_usage_reservations;
CREATE POLICY cw_usage_reservations_delete ON public.cw_usage_reservations
    FOR DELETE TO authenticated USING (public.cw_is_admin());

-- Files: clients manage their own submissions; admins manage everything
-- (deliverables carry the client's client_id, uploaded_by = admin).
DROP POLICY IF EXISTS cw_project_files_select ON public.cw_project_files;
CREATE POLICY cw_project_files_select ON public.cw_project_files
    FOR SELECT TO authenticated
    USING (client_id = auth.uid() OR public.cw_is_admin());
DROP POLICY IF EXISTS cw_project_files_insert ON public.cw_project_files;
CREATE POLICY cw_project_files_insert ON public.cw_project_files
    FOR INSERT TO authenticated
    WITH CHECK ((client_id = auth.uid() AND uploaded_by = auth.uid())
                OR public.cw_is_admin());
DROP POLICY IF EXISTS cw_project_files_update ON public.cw_project_files;
CREATE POLICY cw_project_files_update ON public.cw_project_files
    FOR UPDATE TO authenticated
    USING (public.cw_is_admin()) WITH CHECK (public.cw_is_admin());
DROP POLICY IF EXISTS cw_project_files_delete ON public.cw_project_files;
CREATE POLICY cw_project_files_delete ON public.cw_project_files
    FOR DELETE TO authenticated
    USING (client_id = auth.uid() OR public.cw_is_admin());

-- Activity log: clients see their client-visible entries and may append
-- their own (e.g. file-upload events). Immutable: no update/delete policy.
DROP POLICY IF EXISTS cw_activity_logs_select ON public.cw_activity_logs;
CREATE POLICY cw_activity_logs_select ON public.cw_activity_logs
    FOR SELECT TO authenticated
    USING ((client_id = auth.uid() AND visibility = 'client')
           OR public.cw_is_admin());
DROP POLICY IF EXISTS cw_activity_logs_insert ON public.cw_activity_logs;
CREATE POLICY cw_activity_logs_insert ON public.cw_activity_logs
    FOR INSERT TO authenticated
    WITH CHECK (public.cw_is_admin()
                OR (actor_id = auth.uid() AND client_id = auth.uid()
                    AND visibility = 'client'));

-- Notifications: own inbox; update = mark read (guard trigger enforces).
DROP POLICY IF EXISTS cw_notifications_select ON public.cw_notifications;
CREATE POLICY cw_notifications_select ON public.cw_notifications
    FOR SELECT TO authenticated
    USING (user_id = auth.uid() OR public.cw_is_admin());
DROP POLICY IF EXISTS cw_notifications_insert ON public.cw_notifications;
CREATE POLICY cw_notifications_insert ON public.cw_notifications
    FOR INSERT TO authenticated WITH CHECK (public.cw_is_admin());
DROP POLICY IF EXISTS cw_notifications_update ON public.cw_notifications;
CREATE POLICY cw_notifications_update ON public.cw_notifications
    FOR UPDATE TO authenticated
    USING (user_id = auth.uid() OR public.cw_is_admin())
    WITH CHECK (user_id = auth.uid() OR public.cw_is_admin());
DROP POLICY IF EXISTS cw_notifications_delete ON public.cw_notifications;
CREATE POLICY cw_notifications_delete ON public.cw_notifications
    FOR DELETE TO authenticated USING (public.cw_is_admin());

-- --------------------------------------------------------------------------
-- 12. Grants
-- --------------------------------------------------------------------------

-- Deterministic privileges regardless of Supabase default-privilege grants
-- on newly created public tables/views.
REVOKE ALL ON
    public.cw_profiles,
    public.cw_categories,
    public.cw_settings,
    public.cw_availability_overrides,
    public.cw_blocked_periods,
    public.cw_usage_settings,
    public.cw_projects,
    public.cw_bookings,
    public.cw_usage_reservations,
    public.cw_usage_transactions,
    public.cw_project_files,
    public.cw_activity_logs,
    public.cw_admin_notes,
    public.cw_notifications,
    public.cw_audit_logs,
    public.cw_public_booked_ranges,
    public.cw_public_blocked_periods
    FROM anon, authenticated;

GRANT SELECT ON public.cw_categories,
                public.cw_settings,
                public.cw_availability_overrides
    TO anon, authenticated;
GRANT SELECT ON public.cw_public_booked_ranges,
                public.cw_public_blocked_periods
    TO anon, authenticated;

-- RLS above is the real gate; authenticated gets table privileges so the
-- policies can allow/deny per row.
GRANT SELECT, INSERT, UPDATE, DELETE ON
    public.cw_profiles,
    public.cw_categories,
    public.cw_settings,
    public.cw_availability_overrides,
    public.cw_blocked_periods,
    public.cw_usage_settings,
    public.cw_projects,
    public.cw_bookings,
    public.cw_usage_reservations,
    public.cw_usage_transactions,
    public.cw_project_files,
    public.cw_activity_logs,
    public.cw_admin_notes,
    public.cw_notifications,
    public.cw_audit_logs
    TO authenticated;

GRANT ALL ON
    public.cw_profiles,
    public.cw_categories,
    public.cw_settings,
    public.cw_availability_overrides,
    public.cw_blocked_periods,
    public.cw_usage_settings,
    public.cw_projects,
    public.cw_bookings,
    public.cw_usage_reservations,
    public.cw_usage_transactions,
    public.cw_project_files,
    public.cw_activity_logs,
    public.cw_admin_notes,
    public.cw_notifications,
    public.cw_audit_logs
    TO service_role;
GRANT SELECT ON public.cw_public_booked_ranges,
                public.cw_public_blocked_periods
    TO service_role;

-- Functions: nothing is executable by PUBLIC. Internal helpers are
-- callable only from inside the SECURITY DEFINER RPCs (owner context).
REVOKE ALL ON FUNCTION public.cw__compute_next_reset(TEXT, INT, TIME, TEXT)
    FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cw__notify_admins(TEXT, TEXT, TEXT, TEXT, UUID)
    FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cw__validate_slot(TIMESTAMPTZ, INT, UUID, BOOLEAN, BOOLEAN)
    FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cw__create_booking(UUID, UUID, UUID, TEXT, TEXT, TIMESTAMPTZ, INT, UUID, NUMERIC, BOOLEAN, BOOLEAN)
    FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cw_touch_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cw_guard_profile_update() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cw_guard_notification_update() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cw_handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- cw_is_admin is referenced by RLS policies, so querying roles need it;
-- it only ever answers about the caller.
REVOKE ALL ON FUNCTION public.cw_is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cw_is_admin() TO anon, authenticated;

REVOKE ALL ON FUNCTION public.cw_public_capacity() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cw_public_capacity() TO anon, authenticated;

REVOKE ALL ON FUNCTION public.cw_create_booking(UUID, TEXT, TEXT, TIMESTAMPTZ, INT, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cw_create_booking(UUID, TEXT, TEXT, TIMESTAMPTZ, INT, UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.cw_admin_create_booking(UUID, UUID, TEXT, TEXT, TIMESTAMPTZ, INT, UUID, NUMERIC) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cw_admin_create_booking(UUID, UUID, TEXT, TEXT, TIMESTAMPTZ, INT, UUID, NUMERIC) TO authenticated;

REVOKE ALL ON FUNCTION public.cw_cancel_booking(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cw_cancel_booking(UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.cw_request_cancel(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cw_request_cancel(UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.cw_request_reschedule(UUID, TIMESTAMPTZ) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cw_request_reschedule(UUID, TIMESTAMPTZ) TO authenticated;

REVOKE ALL ON FUNCTION public.cw_reschedule_booking(UUID, TIMESTAMPTZ) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cw_reschedule_booking(UUID, TIMESTAMPTZ) TO authenticated;

REVOKE ALL ON FUNCTION public.cw_complete_booking(UUID, NUMERIC, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cw_complete_booking(UUID, NUMERIC, INT) TO authenticated;

REVOKE ALL ON FUNCTION public.cw_adjust_usage(NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cw_adjust_usage(NUMERIC, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.cw_add_usage(NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cw_add_usage(NUMERIC, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.cw_reset_usage(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cw_reset_usage(TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.cw_update_allocation(UUID, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cw_update_allocation(UUID, NUMERIC, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.cw_release_reservation(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cw_release_reservation(UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.cw_set_client_role(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cw_set_client_role(UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.cw_set_client_suspended(UUID, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cw_set_client_suspended(UUID, BOOLEAN) TO authenticated;

-- --------------------------------------------------------------------------
-- 13. Storage: private cw-files bucket (25 MB), owner-folder RLS
--     Path convention: <client_id>/<project_id>/<filename>
-- --------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'cw-files', 'cw-files', false, 26214400,
    ARRAY[
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/csv',
        'text/plain',
        'text/markdown',
        'image/png',
        'image/jpeg',
        'image/webp',
        'image/gif',
        'application/zip'
    ]
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS cw_files_select ON storage.objects;
CREATE POLICY cw_files_select ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'cw-files'
           AND ((storage.foldername(name))[1] = auth.uid()::text
                OR public.cw_is_admin()));

DROP POLICY IF EXISTS cw_files_insert ON storage.objects;
CREATE POLICY cw_files_insert ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'cw-files'
                AND ((storage.foldername(name))[1] = auth.uid()::text
                     OR public.cw_is_admin()));

DROP POLICY IF EXISTS cw_files_update ON storage.objects;
CREATE POLICY cw_files_update ON storage.objects
    FOR UPDATE TO authenticated
    USING (bucket_id = 'cw-files'
           AND ((storage.foldername(name))[1] = auth.uid()::text
                OR public.cw_is_admin()))
    WITH CHECK (bucket_id = 'cw-files'
                AND ((storage.foldername(name))[1] = auth.uid()::text
                     OR public.cw_is_admin()));

DROP POLICY IF EXISTS cw_files_delete ON storage.objects;
CREATE POLICY cw_files_delete ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id = 'cw-files'
           AND ((storage.foldername(name))[1] = auth.uid()::text
                OR public.cw_is_admin()));

-- ==========================================================================
-- End of 20261215_argus_workspace.sql
-- ==========================================================================
