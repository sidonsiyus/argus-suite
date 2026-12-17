-- ==========================================================================
-- Aerospace Propulsion (24DBAR41) — anonymous usage analytics + activity
-- visibility. Idempotent: safe to re-run.
--
-- Why: students who skip the name + register-number prompt previously
-- generated NO events at all, and the dashboard leaned on completions.
-- Sid wants to see that students have done *something* — views count,
-- not only completions — including before they identify.
--
-- Privacy model (unchanged in spirit):
--   * prop_anon_events stores ONLY type + session_id + (for PDF downloads)
--     the file name + timestamp. No name, no register number, no IP,
--     no device/fingerprint identifier of any kind. Tutor questions are
--     counted, never stored with their text. Exam attempts are counted,
--     never stored with a score.
--   * RLS enabled, no policies, table privileges revoked — direct
--     PostgREST access denied for everyone, exactly like prop_students /
--     prop_events.
--   * Doors: prop_track_anon(...) write-only validated RPC (anon), and
--     prop_dashboard() which now also returns anonymous AGGREGATES only
--     (counts by type for today / 7 days / all time, most-viewed sessions
--     including anonymous opens). Raw anonymous rows are never exposed.
--   * Identified tracking is unchanged, except 'overview_view' joins the
--     event allowlist so identified students' overview visits also show
--     in the activity feed. Anonymous events recorded before a student
--     identifies stay anonymous aggregates (no retroactive linking).
-- ==========================================================================

-- --------------------------------------------------------------------------
-- 1. Anonymous events table
-- --------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.prop_anon_events (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    type       TEXT NOT NULL,
    session_id TEXT,
    detail     TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS prop_anon_events_type_created_idx
    ON public.prop_anon_events (type, created_at DESC);
CREATE INDEX IF NOT EXISTS prop_anon_events_session_idx
    ON public.prop_anon_events (session_id, type);

ALTER TABLE public.prop_anon_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.prop_anon_events FROM PUBLIC, anon, authenticated;

-- --------------------------------------------------------------------------
-- 2. prop_track_anon — validated write path for anonymous usage counts
--    p_events: JSON array of {type, session_id?, detail?}
--    Allowlist is deliberately small; anything identity-shaped or
--    content-shaped (tutor text, scores, durations) is stripped here in
--    SQL even if a client sends it.
-- --------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.prop_track_anon(p_events JSONB)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_ev      JSONB;
    v_type    TEXT;
    v_session TEXT;
    v_detail  TEXT;
    v_count   INT := 0;
    v_recent  INT;
BEGIN
    IF p_events IS NULL OR jsonb_typeof(p_events) <> 'array'
       OR jsonb_array_length(p_events) < 1
       OR jsonb_array_length(p_events) > 50 THEN
        RAISE EXCEPTION 'invalid events payload' USING ERRCODE = '22023';
    END IF;

    -- Global flood guard: a whole class browsing honestly produces far
    -- fewer than 5000 anonymous events/hour.
    SELECT count(*) INTO v_recent
    FROM public.prop_anon_events
    WHERE created_at > now() - interval '1 hour';
    IF v_recent > 5000 THEN
        RAISE EXCEPTION 'rate limited' USING ERRCODE = '54000';
    END IF;

    FOR v_ev IN SELECT * FROM jsonb_array_elements(p_events)
    LOOP
        v_type    := v_ev ->> 'type';
        v_session := nullif(btrim(coalesce(v_ev ->> 'session_id', '')), '');

        -- Anonymous allowlist: usage counts only.
        IF v_type NOT IN ('overview_view', 'session_open', 'tutor_question',
                          'pdf_download', 'exam') THEN
            CONTINUE;
        END IF;
        IF v_session IS NOT NULL
           AND v_session !~ '^[1-5]\.(1[0-2]|[1-9])$' THEN
            CONTINUE;
        END IF;
        IF v_type = 'session_open' AND v_session IS NULL THEN
            CONTINUE;
        END IF;
        -- Detail survives only for PDF downloads (the file name, which is
        -- the same for every student). Tutor text / exam titles never do.
        v_detail := CASE WHEN v_type = 'pdf_download'
                         THEN nullif(left(coalesce(v_ev ->> 'detail', ''), 200), '')
                         ELSE NULL END;

        INSERT INTO public.prop_anon_events (type, session_id, detail)
        VALUES (v_type, v_session, v_detail);
        v_count := v_count + 1;
    END LOOP;

    RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.prop_track_anon(JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.prop_track_anon(JSONB) TO anon, authenticated;

-- --------------------------------------------------------------------------
-- 3. prop_track — same as 20261217_propulsion_teacher_dashboard.sql,
--    with 'overview_view' added to the identified allowlist.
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
            CONTINUE;
        END;

        IF v_type NOT IN ('identify', 'overview_view', 'session_open',
                          'heartbeat', 'session_complete', 'quiz', 'exam',
                          'tutor_question', 'lab_open', 'pdf_download') THEN
            CONTINUE;
        END IF;
        IF v_session IS NOT NULL
           AND v_session !~ '^[1-5]\.(1[0-2]|[1-9])$' THEN
            CONTINUE;
        END IF;
        IF v_type IN ('session_open', 'heartbeat', 'session_complete', 'quiz')
           AND v_session IS NULL THEN
            CONTINUE;
        END IF;
        IF v_score IS NOT NULL AND (v_score < 0 OR v_score > 500) THEN
            CONTINUE;
        END IF;
        IF v_total IS NOT NULL AND (v_total < 0 OR v_total > 500) THEN
            CONTINUE;
        END IF;
        IF v_score IS NOT NULL AND v_total IS NOT NULL AND v_score > v_total THEN
            CONTINUE;
        END IF;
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

REVOKE ALL ON FUNCTION public.prop_track(TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.prop_track(TEXT, TEXT, TEXT, JSONB)
    TO anon, authenticated;

-- --------------------------------------------------------------------------
-- 4. prop_dashboard — previous payload plus 'anon' aggregates:
--      by_type:     [{type, today, week, total}]  (today = IST calendar
--                   day; week = last 7 days, matching dashboard wording)
--      most_viewed: [{session_id, opens, anon_opens, identified_opens,
--                     viewers}] — session opens from BOTH identified and
--                   anonymous students; viewers = distinct identified.
--    Raw anonymous rows are never returned.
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
        'events_total', (SELECT count(*) FROM public.prop_events),
        'anon', jsonb_build_object(
            'by_type', coalesce((
                SELECT jsonb_agg(jsonb_build_object(
                           'type', t.type,
                           'today', coalesce(c.today, 0),
                           'week', coalesce(c.week, 0),
                           'total', coalesce(c.total, 0))
                       ORDER BY t.ord)
                FROM (VALUES ('overview_view', 1), ('session_open', 2),
                             ('tutor_question', 3), ('pdf_download', 4),
                             ('exam', 5)) AS t(type, ord)
                LEFT JOIN (
                    SELECT type,
                           count(*) FILTER (
                               WHERE (created_at AT TIME ZONE 'Asia/Kolkata')::date
                                   = (now() AT TIME ZONE 'Asia/Kolkata')::date
                           ) AS today,
                           count(*) FILTER (
                               WHERE created_at > now() - interval '7 days'
                           ) AS week,
                           count(*) AS total
                    FROM public.prop_anon_events
                    GROUP BY type
                ) c ON c.type = t.type
            ), '[]'::jsonb),
            'most_viewed', coalesce((
                SELECT jsonb_agg(jsonb_build_object(
                           'session_id', m.session_id,
                           'opens', m.opens,
                           'anon_opens', m.anon_opens,
                           'identified_opens', m.identified_opens,
                           'viewers', m.viewers)
                       ORDER BY m.opens DESC)
                FROM (
                    SELECT session_id,
                           sum(opens) AS opens,
                           sum(anon_opens) AS anon_opens,
                           sum(identified_opens) AS identified_opens,
                           max(viewers) AS viewers
                    FROM (
                        SELECT session_id,
                               count(*) AS opens,
                               0 AS anon_opens,
                               count(*) AS identified_opens,
                               count(DISTINCT reg_no) AS viewers
                        FROM public.prop_events
                        WHERE type = 'session_open' AND session_id IS NOT NULL
                        GROUP BY session_id
                        UNION ALL
                        SELECT session_id,
                               count(*) AS opens,
                               count(*) AS anon_opens,
                               0 AS identified_opens,
                               0 AS viewers
                        FROM public.prop_anon_events
                        WHERE type = 'session_open' AND session_id IS NOT NULL
                        GROUP BY session_id
                    ) parts
                    GROUP BY session_id
                    ORDER BY sum(opens) DESC
                    LIMIT 10
                ) m
            ), '[]'::jsonb),
            'events_total', (SELECT count(*) FROM public.prop_anon_events)
        )
    ) INTO v_result;

    RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.prop_dashboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.prop_dashboard() TO authenticated;
