import Link from "next/link";
import { requireCwUser } from "@/lib/workspace/auth";
import { getPublicWorkspaceData } from "@/lib/workspace/data";
import { createClient } from "@/lib/supabase/server";
import {
  CLIENT_NAV,
  PageTitle,
  PortalShell,
  SetupNotice,
  btnPrimary,
} from "@/components/workspace/ui";
import CalendarClient, { type CalendarBooking } from "./calendar-client";
import { VerifyBanner } from "../book/client-shared";

export const dynamic = "force-dynamic";

export default async function WorkspaceCalendarPage() {
  const session = await requireCwUser("/workspace/calendar");
  const data = await getPublicWorkspaceData();
  const userLabel = session.profile?.full_name || session.user?.email || undefined;

  const header = (
    <PageTitle
      title="Calendar"
      subtitle="Your sessions alongside open availability (IST). Other clients' bookings show only as “Booked”."
      action={
        <Link href="/workspace/book" className={btnPrimary}>
          Book a Session
        </Link>
      }
    />
  );

  if (!session.configured || !session.user) {
    return (
      <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
        {header}
        <SetupNotice />
      </PortalShell>
    );
  }

  let bookings: CalendarBooking[] = [];
  let loadError: string | null = null;
  const supabase = createClient();
  const { data: rows, error } = await supabase
    .from("cw_bookings")
    .select("id, booking_code, starts_at, ends_at, status, cw_categories(name), cw_projects(title)")
    .eq("client_id", session.user.id)
    .order("starts_at", { ascending: true });
  if (error) loadError = error.message;
  else
    bookings = (rows ?? []).map((r: any) => ({
      id: r.id,
      booking_code: r.booking_code,
      title: r.cw_projects?.title ?? "Project",
      categoryName: r.cw_categories?.name ?? null,
      starts_at: r.starts_at,
      ends_at: r.ends_at,
      status: r.status,
    }));

  return (
    <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
      {header}
      {!session.user.emailConfirmed ? <VerifyBanner email={session.user.email} /> : null}
      {loadError ? (
        <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Your bookings could not be loaded: {loadError}
        </p>
      ) : null}
      <CalendarClient
        settings={data.settings}
        capacity={data.capacity}
        bookings={bookings}
        bookedRanges={data.bookedRanges}
        blockedPeriods={data.blockedPeriods}
        overrides={data.overrides}
      />
    </PortalShell>
  );
}
