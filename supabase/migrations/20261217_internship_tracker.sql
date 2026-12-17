-- Instructor Console internship tracker (2026-12-17).
-- internships table already exists (mentor OS rebuild) with status,
-- applied_date, mentor_notes. Add guide/mentor name + remarks columns
-- for the console tracker. Idempotent; RLS faculty policy already in place.
ALTER TABLE public.internships
    ADD COLUMN IF NOT EXISTS guide_name TEXT,
    ADD COLUMN IF NOT EXISTS remarks TEXT;

ALTER TABLE public.internships ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Faculty manage internships" ON public.internships;
CREATE POLICY "Faculty manage internships" ON public.internships
    FOR ALL TO authenticated
    USING (public.is_faculty())
    WITH CHECK (public.is_faculty());
