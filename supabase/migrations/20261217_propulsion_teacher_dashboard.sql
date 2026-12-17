-- ==========================================================================
-- Aerospace Propulsion (24DBAR41) — teacher dashboard: student identity +
-- activity tracking. Idempotent: safe to re-run.
--
-- Students have NO accounts. They identify on-device with name + register
-- number + section (no password) and the site fire-and-forgets activity
-- events to /api/propulsion/track, which calls prop_track() below.
--
-- Privacy model:
--   * prop_students / prop_events have RLS enabled and NO policies, and all
--     table privileges are revoked from anon/authenticated — direct
--     PostgREST access is denied for everyone.
--   * The only doors are two SECURITY DEFINER RPCs:
--       prop_track(...)   — write-only, validates everything in SQL,
--                           executable by anon (students are anonymous;
--                           the Next API route adds its own validation +
--                           rate limiting in front).
--       prop_dashboard()  — read-only, raises unless cw_is_admin()
--                           (Argus Workspace admin), executable by
--                           authenticated only.
--   * No service-role key is involved anywhere.
-- ==========================================================================

-- --------------------------------------------------------------------------
-- 1. Tables
-- --------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.prop_students (
    reg_no      TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    section     TEXT NOT NULL DEFAULT '',
    first_seen  TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_active TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.prop_events (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reg_no       TEXT NOT NULL REFERENCES public.prop_students(reg_no) ON DELETE CASCADE,
    type         TEXT NOT NULL,
    session_id   TEXT,
    score        INT,
    total        INT,
    duration_sec INT,
    detail       TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS prop_events_reg_created_idx
    ON public.prop_events (reg_no, created_at DESC);
CREATE INDEX IF NOT EXISTS prop_events_type_created_idx
    ON public.prop_events (type, created_at DESC);
CREATE INDEX IF NOT EXISTS prop_events_session_idx
    ON public.prop_events (session_id, type);

-- RLS on, no policies: nobody reads/writes these tables directly.
ALTER TABLE public.prop_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prop_events   ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.prop_students FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.prop_events   FROM PUBLIC, anon, authenticated;

-- --------------------------------------------------------------------------
-- 2. prop_track — validated write path for student activity
--    p_events: JSON array of {type, session_id?, score?, total?,
--                             duration_sec?, detail?}
--    Returns the number of events actually stored (invalid ones skipped).
-- --------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.prop_track(
    p_reg_no  TEXT,
    p_name    TEXT,
    p_section TEXT,
    p_events  JSONB
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_reg     TEXT := upper(btrim(coalesce(p_reg_no, '')));
    v_name    TEXT := btrim(coalesce(p_name, ''));
    v_section TEXT := btrim(coalesce(p_section, ''));
    v_ev      JSONB;
    v_type    TEXT;
    v_session TEXT;
    v_score   INT;
    v_total   INT;
    v_dur     INT;
    v_detail  TEXT;
    v_count   INT := 0;
    v_recent  INT;
BEGIN
    -- Identity validation (loose, but bounded).
    IF v_reg !~ '^[A-Z0-9][A-Z0-9/_-]{2,31}$' THEN
        RAISE EXCEPTION 'invalid register number' USING ERRCODE = '22023';
    END IF;
    IF length(v_name) < 1 OR length(v_name) > 80 THEN
        RAISE EXCEPTION 'invalid name' USING ERRCODE = '22023';
    END IF;
    IF length(v_section) > 40 THEN
        RAISE EXCEPTION 'invalid section' USING ERRCODE = '22023';
    END IF;
    IF p_events IS NULL OR jsonb_typeof(p_events) <> 'array'
       OR jsonb_array_length(p_events) < 1
       OR jsonb_array_length(p_events) > 50 THEN
        RAISE EXCEPTION 'invalid events payload' USING ERRCODE = '22023';
    END IF;

    -- Per-student flood guard: heartbeats are ~120/hour at most, so
    -- 1200 events/hour is far above any honest use.
    SELECT count(*) INTO v_recent
    FROM public.prop_events
    WHERE reg_no = v_reg AND created_at > now() - interval '1 hour';
    IF v_recent > 1200 THEN
        RAISE EXCEPTION 'rate limited' USING ERRCODE = '54000';
    END IF;

    INSERT INTO public.prop_students (reg_no, name, section)
    VALUES (v_reg, v_name, v_section)
    ON CONFLICT (reg_no) DO UPDATE
        SET name        = EXCLUDED.name,
            section     = CASE WHEN EXCLUDED.section <> '' THEN EXCLUDED.section
                               ELSE public.prop_students.section END,
            last_active = now();

    FOR v_ev IN SELECT * FROM jsonb_array_elements(p_events)
    LOOP
        v_type    := v_ev ->> 'type';
        v_session := nullif(btrim(coalesce(v_ev ->> 'session_id', '')), '');
        v_detail  := nullif(left(coalesce(v_ev ->> 'detail', ''), 2000), '');
        BEGIN
            v_score := (v_ev ->> 'score')::INT;
            v_total := (v_ev ->> 'total')::INT;
            v_dur   := (v_ev ->> 'duration_sec')::INT;
        EXCEPTION WHEN OTHERS THEN
            CONTINUE; -- non-numeric score/total/duration: drop the event
        END;

        -- Event-type allowlist.
        IF v_type NOT IN ('identify', 'session_open', 'heartbeat',
                          'session_complete', 'quiz', 'exam',
                          'tutor_question', 'lab_open', 'pdf_download') THEN
            CONTINUE;
        END IF;
        -- Session ids are exactly the 60 curriculum sessions (1.1 … 5.12).
        IF v_session IS NOT NULL
           AND v_session !~ '^[1-5]\.(1[0-2]|[1-9])$' THEN
            CONTINUE;
        END IF;
        -- Session-scoped events must name a session.
        IF v_type IN ('session_open', 'heartbeat', 'session_complete', 'quiz')
           AND v_session IS NULL THEN
            CONTINUE;
        END IF;
        -- Score sanity.
        IF v_score IS NOT NULL AND (v_score < 0 OR v_score > 500) THEN
            CONTINUE;
        END IF;
        IF v_total IS NOT NULL AND (v_total < 0 OR v_total > 500) THEN
            CONTINUE;
        END IF;
        IF v_score IS NOT NULL AND v_total IS NOT NULL AND v_score > v_total THEN
            CONTINUE;
        END IF;
        -- Duration is capped: one heartbeat can claim at most 5 minutes.
        IF v_dur IS NOT NULL THEN
            v_dur := least(greatest(v_dur, 0), 300);
        END IF;

        INSERT INTO public.prop_events
            (reg_no, type, session_id, score, total, duration_sec, detail)
        VALUES
            (v_reg, v_type, v_session, v_score, v_total, v_dur, v_detail);
        v_count := v_count + 1;
    END LOOP;

    RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.prop_track(TEXT, TEXT, TEXT, JSONB)
    FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.prop_track(TEXT, TEXT, TEXT, JSONB)
    TO anon, authenticated;

-- --------------------------------------------------------------------------
-- 3. prop_dashboard — admin-only read path
--    Returns students, recent non-heartbeat events (newest first, capped),
--    and per-student/session time+opens aggregated from heartbeats so the
--    payload stays small no matter how long students study.
-- --------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.prop_dashboard()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_result JSONB;
BEGIN
    IF NOT public.cw_is_admin() THEN
        RAISE EXCEPTION 'admin access required' USING ERRCODE = '42501';
    END IF;

    SELECT jsonb_build_object(
        'generated_at', now(),
        'students', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
                       'reg_no', s.reg_no,
                       'name', s.name,
                       'section', s.section,
                       'first_seen', s.first_seen,
                       'last_active', s.last_active)
                   ORDER BY s.name, s.reg_no)
            FROM public.prop_students s
        ), '[]'::jsonb),
        'events', coalesce((
            SELECT jsonb_agg(e ORDER BY e.created_at DESC)
            FROM (
                SELECT ev.reg_no, ev.type, ev.session_id, ev.score,
                       ev.total, ev.duration_sec, ev.detail, ev.created_at
                FROM public.prop_events ev
                WHERE ev.type <> 'heartbeat'
                ORDER BY ev.created_at DESC
                LIMIT 20000
            ) e
        ), '[]'::jsonb),
        'session_time', coalesce((
            SELECT jsonb_agg(jsonb_build_object(
                       'reg_no', t.reg_no,
                       'session_id', t.session_id,
                       'seconds', t.seconds,
                       'opens', t.opens))
            FROM (
                SELECT reg_no,
                       session_id,
                       coalesce(sum(duration_sec) FILTER (WHERE type = 'heartbeat'), 0) AS seconds,
                       count(*) FILTER (WHERE type = 'session_open') AS opens
                FROM public.prop_events
                WHERE session_id IS NOT NULL
                  AND type IN ('heartbeat', 'session_open')
                GROUP BY reg_no, session_id
            ) t
        ), '[]'::jsonb),
        'events_total', (SELECT count(*) FROM public.prop_events)
    ) INTO v_result;

    RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.prop_dashboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.prop_dashboard() TO authenticated;
