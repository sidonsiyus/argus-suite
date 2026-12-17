-- ==========================================================================
-- Instructor Console: Tasks tab + Settings tab (2026-12-17)
-- tasks: add priority/category/notes (day column remains the due date, so
-- Calendar tab feed via lib/calendar.js getTasksRange keeps working).
-- console_settings: key/value store for class/semester config + signature.
-- Faculty-only via is_faculty(). Idempotent.
-- ==========================================================================

ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'normal';
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS public.console_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_by UUID REFERENCES auth.users(id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.console_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Faculty manage console settings" ON public.console_settings;
CREATE POLICY "Faculty manage console settings" ON public.console_settings
    FOR ALL TO authenticated
    USING (public.is_faculty()) WITH CHECK (public.is_faculty());

INSERT INTO public.console_settings (key, value) VALUES
  ('class_config', '{"programme":"B.Sc Aeronautical Science","classLabel":"II-A","semester":"Sem IV","term":"Even Semester","academicYear":"2026–27","classIncharge":"Siddarth J","cohortCode":"AERO-2025-28"}'::jsonb)
ON CONFLICT (key) DO NOTHING;
