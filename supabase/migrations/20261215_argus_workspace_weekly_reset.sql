-- Weekly Claude allowance resets Sunday 14:30 IST (Sid, 2026-12-15).
-- Also make the reset automatic: previously next_reset_at was display-only
-- and actual_usage only reset when admin pressed the button. Now a lazy
-- reset runs whenever capacity is read or a booking is created/completed
-- after the reset instant: actual_usage -> 0, transaction logged,
-- next_reset_at advanced. Active reservations are kept (they belong to
-- upcoming bookings in the new week).

UPDATE public.cw_usage_settings
SET reset_period = 'weekly',
    reset_weekday = 0,          -- Sunday (0 = Sunday .. 6 = Saturday)
    reset_time = TIME '14:30',
    next_reset_at = public.cw__compute_next_reset('weekly', 0, TIME '14:30', 'Asia/Kolkata')
WHERE id = 1;

CREATE OR REPLACE FUNCTION public.cw__maybe_reset_usage()
RETURNS VOID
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
    SELECT * INTO v_usage FROM public.cw_usage_settings WHERE id = 1 FOR UPDATE;
    IF NOT FOUND OR v_usage.next_reset_at IS NULL OR now() < v_usage.next_reset_at THEN
        RETURN;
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
        next_reset_at = v_next
    WHERE id = 1;
    INSERT INTO public.cw_usage_transactions
        (type, amount, previous_actual, new_actual, reason, actor_id)
    VALUES ('reset', -v_previous, v_previous, 0,
            'Automatic weekly reset (Sunday 2:30 PM IST)', NULL);
END;
$$;

REVOKE ALL ON FUNCTION public.cw__maybe_reset_usage() FROM PUBLIC, anon, authenticated;

-- Capacity reads trigger the lazy reset (function becomes VOLATILE).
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
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_reserved NUMERIC;
BEGIN
    PERFORM public.cw__maybe_reset_usage();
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

GRANT EXECUTE ON FUNCTION public.cw_public_capacity() TO anon, authenticated;

-- Booking creation/completion also trigger the lazy reset, so capacity
-- maths is correct even if nobody loaded the landing page first.
DO $$
DECLARE
    v_name TEXT;
    v_def  TEXT;
BEGIN
    FOREACH v_name IN ARRAY ARRAY[
        'cw_create_guest_booking',
        'cw_admin_create_guest_booking',
        'cw_admin_create_booking',
        'cw_complete_booking'
    ] LOOP
        SELECT pg_get_functiondef(p.oid) INTO v_def
        FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public' AND p.proname = v_name
        LIMIT 1;
        IF v_def IS NULL THEN
            RAISE NOTICE 'skip %: not found', v_name;
            CONTINUE;
        END IF;
        IF position('cw__maybe_reset_usage' IN v_def) > 0 THEN
            CONTINUE;  -- already patched
        END IF;
        -- Insert right after the first BEGIN of the function body.
        v_def := regexp_replace(v_def, '(\nBEGIN\n)', E'\\1    PERFORM public.cw__maybe_reset_usage();\n', 1);
        IF position('cw__maybe_reset_usage' IN v_def) = 0 THEN
            RAISE EXCEPTION 'Could not patch % for automatic weekly reset', v_name;
        END IF;
        EXECUTE v_def;
    END LOOP;
END;
$$;
