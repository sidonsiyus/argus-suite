-- ==========================================================================
-- ARGUS WORKSPACE: admin on-spot guest booking injection
-- Migration: 20261215_argus_workspace_admin_onspot.sql
-- Apply AFTER 20261215_argus_workspace.sql and
-- 20261215_argus_workspace_guest_booking.sql. Idempotent / safe to re-run.
--
-- Lets the admin inject a booking on the spot for someone standing in
-- front of them (name + email, no account), including a session starting
-- right now or earlier today. Advance-notice, max-per-day and the public
-- guest anti-spam caps do not apply; working hours, blocked periods,
-- conflicts and capacity are still validated by the shared atomic core.
-- ==========================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- --------------------------------------------------------------------------
-- 1. Allow past/immediate starts when advance checks are off (admin path)
--
-- cw__validate_slot rejects any start <= now() unconditionally, which
-- blocks on-spot injection. Public/client/guest creation always passes
-- p_check_advance = true, so tying the past-start rejection to that flag
-- keeps the public behaviour identical while letting admin creation
-- (p_check_advance = false) book for right now / earlier today.
-- Patched in place from the live definition so the rest of the function
-- (working hours, overrides, blocked periods, conflicts, max-per-day)
-- is preserved exactly. No-op if already patched.
-- --------------------------------------------------------------------------

DO $$
DECLARE
    v_def TEXT;
BEGIN
    SELECT pg_get_functiondef(p.oid) INTO v_def
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'cw__validate_slot'
      AND pg_get_function_identity_arguments(p.oid) =
          'p_starts_at timestamp with time zone, p_duration_minutes integer, p_exclude_booking_id uuid, p_check_advance boolean, p_check_max_per_day boolean';
    IF v_def IS NULL THEN
        RAISE EXCEPTION 'cw__validate_slot not found — apply 20261215_argus_workspace.sql first.';
    END IF;
    IF position('IF p_check_advance AND p_starts_at <= now() THEN' IN v_def) = 0 THEN
        IF position('IF p_starts_at <= now() THEN' IN v_def) = 0 THEN
            RAISE EXCEPTION 'cw__validate_slot past-start check not recognised; refusing to patch.';
        END IF;
        v_def := replace(v_def,
            'IF p_starts_at <= now() THEN',
            'IF p_check_advance AND p_starts_at <= now() THEN');
        EXECUTE v_def;
    END IF;
END $$;

-- --------------------------------------------------------------------------
-- 2. Admin on-spot guest booking
-- --------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.cw_admin_create_guest_booking(
    p_name             TEXT,
    p_email            TEXT,
    p_phone            TEXT,
    p_category_id      UUID,
    p_title            TEXT,
    p_description      TEXT,
    p_starts_at        TIMESTAMPTZ,
    p_duration_minutes INT,
    p_estimated_usage  NUMERIC DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_name     TEXT := trim(COALESCE(p_name, ''));
    v_email    TEXT := lower(trim(COALESCE(p_email, '')));
    v_phone    TEXT := NULLIF(trim(COALESCE(p_phone, '')), '');
    v_guest    public.cw_profiles%ROWTYPE;
    v_token    TEXT;
    v_result   JSONB;
    v_booking  public.cw_bookings%ROWTYPE;
    v_category public.cw_categories%ROWTYPE;
BEGIN
    IF NOT public.cw_is_admin() THEN
        RAISE EXCEPTION 'Admin access required.';
    END IF;
    IF char_length(v_name) < 2 OR char_length(v_name) > 120 THEN
        RAISE EXCEPTION 'Please enter the guest name (2-120 characters).';
    END IF;
    IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR char_length(v_email) > 254 THEN
        RAISE EXCEPTION 'Please enter a valid guest email address.';
    END IF;
    IF v_phone IS NOT NULL AND char_length(v_phone) > 32 THEN
        RAISE EXCEPTION 'Please enter a valid phone number.';
    END IF;
    IF p_estimated_usage IS NOT NULL AND p_estimated_usage < 0 THEN
        RAISE EXCEPTION 'Estimated usage cannot be negative.';
    END IF;
    -- Same guard as the public guest flow: the admin address (and any
    -- registered account address) can never become a guest profile.
    IF v_email = 'sgsjawah@gmail.com' THEN
        RAISE EXCEPTION 'This email address cannot be used for guest booking. Please use a different email.';
    END IF;
    IF EXISTS (
        SELECT 1 FROM public.cw_profiles
        WHERE lower(email) = v_email AND NOT is_guest
    ) THEN
        RAISE EXCEPTION 'This email address belongs to a registered account. Use the existing-client option instead.';
    END IF;

    -- Serialise with the public guest flow for the same email so the
    -- find-or-create cannot race it.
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
        RAISE EXCEPTION 'Bookings from this email address are currently suspended.';
    END IF;

    v_token := encode(extensions.gen_random_bytes(32), 'hex');

    -- Shared atomic core: slot, capacity, project, reservation, logs,
    -- notifications. Admin on-spot: no advance-notice or max-per-day
    -- rules, and the public guest anti-spam caps do not apply.
    v_result := public.cw__create_booking(
        auth.uid(), v_guest.id, p_category_id, p_title, p_description,
        p_starts_at, p_duration_minutes, NULL, p_estimated_usage,
        false, false);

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

-- Admin-only: authenticated role may call it, cw_is_admin() inside is the
-- real gate. Never grant to anon.
REVOKE ALL ON FUNCTION public.cw_admin_create_guest_booking(TEXT, TEXT, TEXT, UUID, TEXT, TEXT, TIMESTAMPTZ, INT, NUMERIC) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cw_admin_create_guest_booking(TEXT, TEXT, TEXT, UUID, TEXT, TEXT, TIMESTAMPTZ, INT, NUMERIC) TO authenticated;
