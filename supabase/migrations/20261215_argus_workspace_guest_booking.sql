-- ==========================================================================
-- ARGUS WORKSPACE: guest booking (no client login; admin login only)
-- Migration: 20261215_argus_workspace_guest_booking.sql
-- Apply AFTER 20261215_argus_workspace.sql. Idempotent / safe to re-run.
--
-- Guests book with name + email only. A guest gets a cw_profiles row with
-- is_guest = true and a generated id (no auth.users row), so all existing
-- booking/project/reservation machinery works unchanged. Each guest
-- booking carries a random manage token; only its SHA-256 hash is stored.
-- The plain token is returned once to the booker (and emailed as a
-- manage link) and authorises viewing/cancelling that one booking.
-- ==========================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- --------------------------------------------------------------------------
-- 1. Schema changes
-- --------------------------------------------------------------------------

-- Guest profiles have no auth user, so cw_profiles.id can no longer FK
-- auth.users. The admin profile id remains the admin's auth user id.
DO $$
DECLARE
    v_constraint TEXT;
BEGIN
    SELECT con.conname INTO v_constraint
    FROM pg_constraint con
    WHERE con.conrelid = 'public.cw_profiles'::regclass
      AND con.contype = 'f'
      AND con.confrelid = 'auth.users'::regclass
    LIMIT 1;
    IF v_constraint IS NOT NULL THEN
        EXECUTE format('ALTER TABLE public.cw_profiles DROP CONSTRAINT %I', v_constraint);
    END IF;
END $$;

ALTER TABLE public.cw_profiles
    ADD COLUMN IF NOT EXISTS is_guest BOOLEAN NOT NULL DEFAULT false;

-- One guest profile per email address.
CREATE UNIQUE INDEX IF NOT EXISTS cw_profiles_guest_email_uidx
    ON public.cw_profiles (lower(email))
    WHERE is_guest;

ALTER TABLE public.cw_bookings
    ADD COLUMN IF NOT EXISTS guest_token_hash TEXT;

-- --------------------------------------------------------------------------
-- 2. Guest booking creation
-- --------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.cw_create_guest_booking(
    p_name             TEXT,
    p_email            TEXT,
    p_phone            TEXT,
    p_category_id      UUID,
    p_title            TEXT,
    p_description      TEXT,
    p_starts_at        TIMESTAMPTZ,
    p_duration_minutes INT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_name       TEXT := trim(COALESCE(p_name, ''));
    v_email      TEXT := lower(trim(COALESCE(p_email, '')));
    v_phone      TEXT := NULLIF(trim(COALESCE(p_phone, '')), '');
    v_guest      public.cw_profiles%ROWTYPE;
    v_active     INT;
    v_recent     INT;
    v_token      TEXT;
    v_result     JSONB;
    v_booking    public.cw_bookings%ROWTYPE;
    v_category   public.cw_categories%ROWTYPE;
BEGIN
    IF char_length(v_name) < 2 OR char_length(v_name) > 120 THEN
        RAISE EXCEPTION 'Please enter your name (2-120 characters).';
    END IF;
    IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR char_length(v_email) > 254 THEN
        RAISE EXCEPTION 'Please enter a valid email address.';
    END IF;
    IF v_phone IS NOT NULL AND char_length(v_phone) > 32 THEN
        RAISE EXCEPTION 'Please enter a valid phone number.';
    END IF;
    -- The admin address (and any registered account address) can never be
    -- claimed through the guest flow.
    IF v_email = 'sgsjawah@gmail.com' THEN
        RAISE EXCEPTION 'This email address cannot be used for guest booking. Please use a different email.';
    END IF;
    IF EXISTS (
        SELECT 1 FROM public.cw_profiles
        WHERE lower(email) = v_email AND NOT is_guest
    ) THEN
        RAISE EXCEPTION 'This email address cannot be used for guest booking. Please use a different email.';
    END IF;

    -- Serialise concurrent bookings for the same guest email so the
    -- find-or-create and the anti-spam counts below cannot race.
    PERFORM pg_advisory_xact_lock(hashtext('cw_guest:' || v_email));

    SELECT * INTO v_guest FROM public.cw_profiles
    WHERE is_guest AND lower(email) = v_email
    FOR UPDATE;
    IF NOT FOUND THEN
        INSERT INTO public.cw_profiles (id, email, full_name, phone, role, is_guest)
        VALUES (gen_random_uuid(), v_email, v_name, v_phone, 'client', true)
        RETURNING * INTO v_guest;
    ELSE
        UPDATE public.cw_profiles
        SET full_name = v_name,
            phone = COALESCE(v_phone, phone)
        WHERE id = v_guest.id
        RETURNING * INTO v_guest;
    END IF;

    IF v_guest.suspended THEN
        RAISE EXCEPTION 'Bookings from this email address are currently suspended. Please contact the workspace admin.';
    END IF;

    SELECT count(*) INTO v_active
    FROM public.cw_bookings
    WHERE client_id = v_guest.id
      AND status IN ('confirmed', 'reschedule_requested', 'cancel_requested')
      AND ends_at > now();
    IF v_active >= 3 THEN
        RAISE EXCEPTION 'You already have 3 upcoming sessions booked. Please wait until one is completed or cancel one before booking more.';
    END IF;

    SELECT count(*) INTO v_recent
    FROM public.cw_bookings
    WHERE client_id = v_guest.id
      AND created_at > now() - INTERVAL '24 hours';
    IF v_recent >= 2 THEN
        RAISE EXCEPTION 'You have already made 2 bookings in the last 24 hours. Please try again tomorrow.';
    END IF;

    v_token := encode(extensions.gen_random_bytes(32), 'hex');

    -- Shared atomic core: slot, capacity, project, reservation, logs,
    -- notifications. Advance-notice and max-per-day rules apply.
    v_result := public.cw__create_booking(
        v_guest.id, v_guest.id, p_category_id, p_title, p_description,
        p_starts_at, p_duration_minutes, NULL, NULL, true, true);

    UPDATE public.cw_bookings
    SET guest_token_hash = encode(extensions.digest(v_token, 'sha256'), 'hex')
    WHERE id = (v_result ->> 'booking_id')::uuid
    RETURNING * INTO v_booking;

    SELECT * INTO v_category FROM public.cw_categories WHERE id = p_category_id;

    RETURN v_result || jsonb_build_object(
        'starts_at', v_booking.starts_at,
        'ends_at', v_booking.ends_at,
        'duration_minutes', v_booking.duration_minutes,
        'category_name', v_category.name,
        'guest_name', v_guest.full_name,
        'guest_email', v_guest.email,
        'manage_token', v_token);
END;
$$;

-- --------------------------------------------------------------------------
-- 3. Guest booking view / cancel (manage-token authorised)
-- --------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.cw_guest_booking(
    p_booking_code TEXT,
    p_token        TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_row RECORD;
BEGIN
    SELECT b.*, c.name AS category_name,
           pr.title AS project_title, pr.status AS project_status,
           g.full_name AS guest_name, g.email AS guest_email,
           s.cancel_cutoff_hours, s.contact_email, s.timezone
    INTO v_row
    FROM public.cw_bookings b
    JOIN public.cw_categories c ON c.id = b.category_id
    JOIN public.cw_projects pr ON pr.id = b.project_id
    JOIN public.cw_profiles g ON g.id = b.client_id
    CROSS JOIN public.cw_settings s
    WHERE b.booking_code = upper(trim(COALESCE(p_booking_code, '')))
      AND s.id = 1
      AND b.guest_token_hash IS NOT NULL
      AND b.guest_token_hash = encode(extensions.digest(COALESCE(p_token, ''), 'sha256'), 'hex');
    IF NOT FOUND THEN
        RAISE EXCEPTION 'That booking link is not valid. Please check the link in your confirmation email.';
    END IF;

    RETURN jsonb_build_object(
        'booking_id', v_row.id,
        'booking_code', v_row.booking_code,
        'status', v_row.status,
        'starts_at', v_row.starts_at,
        'ends_at', v_row.ends_at,
        'duration_minutes', v_row.duration_minutes,
        'estimated_usage', v_row.estimated_usage,
        'requirements', v_row.requirements,
        'category_name', v_row.category_name,
        'project_title', v_row.project_title,
        'project_status', v_row.project_status,
        'guest_name', v_row.guest_name,
        'guest_email', v_row.guest_email,
        'cancel_cutoff_hours', v_row.cancel_cutoff_hours,
        'contact_email', v_row.contact_email,
        'timezone', COALESCE(NULLIF(v_row.timezone, ''), 'Asia/Kolkata'));
END;
$$;

CREATE OR REPLACE FUNCTION public.cw_guest_cancel_booking(
    p_booking_code TEXT,
    p_token        TEXT,
    p_reason       TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_booking  public.cw_bookings%ROWTYPE;
    v_settings public.cw_settings%ROWTYPE;
    v_released NUMERIC;
BEGIN
    -- Lock order: usage settings first (as in booking creation/cancel).
    PERFORM 1 FROM public.cw_usage_settings WHERE id = 1 FOR UPDATE;

    SELECT * INTO v_booking FROM public.cw_bookings
    WHERE booking_code = upper(trim(COALESCE(p_booking_code, '')))
      AND guest_token_hash IS NOT NULL
      AND guest_token_hash = encode(extensions.digest(COALESCE(p_token, ''), 'sha256'), 'hex')
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'That booking link is not valid. Please check the link in your confirmation email.';
    END IF;
    IF v_booking.status = 'cancelled' THEN
        RAISE EXCEPTION 'That booking is already cancelled.';
    END IF;
    IF v_booking.status IN ('completed', 'no_show') THEN
        RAISE EXCEPTION 'That session has already taken place and cannot be cancelled.';
    END IF;

    SELECT * INTO v_settings FROM public.cw_settings WHERE id = 1;
    IF FOUND AND now() > v_booking.starts_at
            - (v_settings.cancel_cutoff_hours::double precision
               * INTERVAL '1 hour') THEN
        RAISE EXCEPTION 'Sessions can only be cancelled at least % hours before they start. Please contact the workspace admin to cancel.',
            trim_scale(v_settings.cancel_cutoff_hours);
    END IF;

    UPDATE public.cw_bookings
    SET status = 'cancelled',
        cancelled_at = now(),
        cancel_reason = COALESCE(NULLIF(trim(COALESCE(p_reason, '')), ''),
                                 cancel_reason),
        reschedule_requested_start = NULL
    WHERE id = v_booking.id;

    UPDATE public.cw_usage_reservations
    SET status = 'released', released_at = now()
    WHERE booking_id = v_booking.id AND status = 'active'
    RETURNING amount INTO v_released;
    IF v_released IS NOT NULL THEN
        INSERT INTO public.cw_usage_transactions
            (booking_id, type, amount, reason, actor_id)
        VALUES (v_booking.id, 'release', -v_released,
                COALESCE(NULLIF(trim(COALESCE(p_reason, '')), ''),
                         'Guest booking ' || v_booking.booking_code || ' cancelled'),
                v_booking.client_id);
    END IF;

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
    VALUES (v_booking.project_id, v_booking.id, v_booking.client_id,
            v_booking.client_id, 'booking_cancelled',
            'Session ' || v_booking.booking_code || ' was cancelled by the guest.',
            'client');

    INSERT INTO public.cw_notifications (user_id, type, title, body, link)
    VALUES (v_booking.client_id, 'booking_cancelled', 'Booking cancelled',
            'Your session ' || v_booking.booking_code || ' has been cancelled.',
            '/workspace');
    PERFORM public.cw__notify_admins(
        'booking_cancelled', 'Guest booking cancelled',
        'Guest session ' || v_booking.booking_code || ' has been cancelled.',
        '/workspace', v_booking.client_id);

    INSERT INTO public.cw_audit_logs (actor_id, action, entity, entity_id, details)
    VALUES (v_booking.client_id, 'guest_booking_cancelled', 'cw_bookings',
            v_booking.id::text,
            jsonb_build_object('booking_code', v_booking.booking_code,
                               'reason', p_reason,
                               'released_usage', v_released));

    RETURN jsonb_build_object('booking_id', v_booking.id,
                              'booking_code', v_booking.booking_code,
                              'status', 'cancelled',
                              'released_usage', COALESCE(v_released, 0));
END;
$$;

-- --------------------------------------------------------------------------
-- 4. Guests can never be promoted to admin (they have no login)
-- --------------------------------------------------------------------------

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
    IF v_profile.is_guest AND p_role = 'admin' THEN
        RAISE EXCEPTION 'Guest profiles cannot be made admin. Only the admin login account can be admin.';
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

-- --------------------------------------------------------------------------
-- 5. Grants: guest RPCs are the only anon-callable write path.
--    RLS is unchanged — anon still cannot read cw_bookings/cw_profiles.
-- --------------------------------------------------------------------------

REVOKE ALL ON FUNCTION public.cw_create_guest_booking(TEXT, TEXT, TEXT, UUID, TEXT, TEXT, TIMESTAMPTZ, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cw_create_guest_booking(TEXT, TEXT, TEXT, UUID, TEXT, TEXT, TIMESTAMPTZ, INT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.cw_guest_booking(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cw_guest_booking(TEXT, TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.cw_guest_cancel_booking(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cw_guest_cancel_booking(TEXT, TEXT, TEXT) TO anon, authenticated;
