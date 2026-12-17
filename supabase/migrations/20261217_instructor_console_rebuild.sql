-- ==========================================================================
-- Instructor console rebuild on Argus-suite (2026-12-17)
-- The old "sid-lms" Supabase project was deleted. The mentor-OS / attendance /
-- marks / schedules / ticker / tasks / bug-report migrations (20260915–
-- 20261001) were re-applied to Argus-suite; this file covers the remaining
-- ground-school pieces (subjects + notes library) and seeds the class cohort.
-- Idempotent; never drops existing tables or data.
-- ==========================================================================

-- Ground school subjects ---------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "subjects_read" ON public.subjects;
CREATE POLICY "subjects_read" ON public.subjects FOR SELECT USING (true);
DROP POLICY IF EXISTS "subjects_faculty_write" ON public.subjects;
CREATE POLICY "subjects_faculty_write" ON public.subjects
  FOR ALL TO authenticated
  USING (public.is_faculty()) WITH CHECK (public.is_faculty());

-- Notes library columns (existing public.notes table predates ground school;
-- keep its columns, add the ones lib/lms.js uses) --------------------------
ALTER TABLE public.notes
  ADD COLUMN IF NOT EXISTS subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS filename TEXT,
  ADD COLUMN IF NOT EXISTS path TEXT,
  ADD COLUMN IF NOT EXISTS size BIGINT;
CREATE INDEX IF NOT EXISTS idx_notes_subject ON public.notes(subject_id);

-- Notes are a public library (students read without login); writes faculty.
DROP POLICY IF EXISTS "notes_public_read" ON public.notes;
CREATE POLICY "notes_public_read" ON public.notes FOR SELECT USING (true);

-- Notes storage bucket: public reads (getPublicUrl), faculty writes.
INSERT INTO storage.buckets (id, name, public)
VALUES ('notes', 'notes', true)
ON CONFLICT (id) DO UPDATE SET public = true;
DROP POLICY IF EXISTS "notes_obj_public_read" ON storage.objects;
CREATE POLICY "notes_obj_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'notes');

-- Class cohort for attendance / marks / mentor OS --------------------------
INSERT INTO public.cohorts (code, name, programme, academic_year, current_year_of_study, section)
VALUES ('AERO-2025-28', 'B.Sc Aeronautical Science II Year - A (2025-2028)',
        'B.Sc. Aeronautical Science', '2026-2027', '2nd Year', 'A')
ON CONFLICT (code) DO NOTHING;
