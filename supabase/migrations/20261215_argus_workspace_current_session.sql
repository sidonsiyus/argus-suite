-- Expose estimated usage on public booked ranges so the landing page can
-- show current-session usage. Times + estimate only, no client details.
CREATE OR REPLACE VIEW public.cw_public_booked_ranges
WITH (security_invoker = false) AS
SELECT b.starts_at, b.ends_at, b.estimated_usage, b.duration_minutes
FROM public.cw_bookings b
WHERE b.status IN ('confirmed', 'reschedule_requested', 'cancel_requested');

GRANT SELECT ON public.cw_public_booked_ranges TO anon, authenticated;
