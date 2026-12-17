-- ==========================================================================
-- Instructor console: absentee email completion (2026-12-17)
-- Parent email field, per-record sent marker, and an audit log of every
-- absentee email attempt (sent/failed) for dedupe + per-student status.
-- Faculty-only via is_faculty(). Idempotent.
-- ==========================================================================

ALTER TABLE public.student_profiles
    ADD COLUMN IF NOT EXISTS parent_email TEXT;

ALTER TABLE public.attendance_records
    ADD COLUMN IF NOT EXISTS absentee_email_sent_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS absentee_email_recipient TEXT;

CREATE TABLE IF NOT EXISTS public.absentee_email_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    day DATE NOT NULL,
    recipient_type TEXT NOT NULL DEFAULT 'student'
        CHECK (recipient_type IN ('student', 'parent')),
    recipient_email TEXT NOT NULL,
    category TEXT,
    reason TEXT,
    status TEXT NOT NULL CHECK (status IN ('sent', 'failed')),
    error TEXT,
    sent_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_absentee_email_log_day
    ON public.absentee_email_log(day);
CREATE INDEX IF NOT EXISTS idx_absentee_email_log_student_day
    ON public.absentee_email_log(student_id, day);

ALTER TABLE public.absentee_email_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Faculty manage absentee email log" ON public.absentee_email_log;
CREATE POLICY "Faculty manage absentee email log" ON public.absentee_email_log
    FOR ALL TO authenticated
    USING (public.is_faculty()) WITH CHECK (public.is_faculty());
