import { createClient } from "@/lib/supabase/server";
import { PageTitle } from "@/components/workspace/ui";
import CalendarClient from "./calendar-client";
import { ErrorBanner } from "../shared";

export const dynamic = "force-dynamic";

export default async function AdminCalendarPage() {
  let error: string | null = null;
  let bookings: any[] = [];
  let blockedPeriods: any[] = [];
  let overrides: any[] = [];
  try {
    const supabase = createClient();
    const from = new Date(Date.now() - 62 * 24 * 3600_000).toISOString();
    const to = new Date(Date.now() + 186 * 24 * 3600_000).toISOString();
    const [b, blocked, ov] = await Promise.all([
      supabase
        .from("cw_bookings")
        .select("*, cw_categories(name), cw_projects(title,status), cw_profiles(full_name,email)")
        .gte("starts_at", from)
        .lte("starts_at", to)
        .order("starts_at"),
      supabase.from("cw_blocked_periods").select("*").gte("ends_at", from).lte("starts_at", to),
      supabase.from("cw_availability_overrides").select("*").gte("date", from.slice(0, 10)),
    ]);
    error = [b, blocked, ov].find((r) => r.error)?.error?.message ?? null;
    bookings = b.data ?? [];
    blockedPeriods = blocked.data ?? [];
    overrides = ov.data ?? [];
  } catch (e: any) {
    error = e?.message ?? "Could not load the calendar.";
  }

  return (
    <div>
      <PageTitle title="Booking Calendar" subtitle="All client sessions, blocked periods and holidays (IST)." />
      <ErrorBanner message={error} />
      <CalendarClient bookings={bookings} blockedPeriods={blockedPeriods} overrides={overrides} />
    </div>
  );
}
