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
import BookingsClient, { type BookingRow } from "./bookings-client";
import { VerifyBanner } from "../book/client-shared";

export const dynamic = "force-dynamic";

export default async function WorkspaceBookingsPage() {
  const session = await requireCwUser("/workspace/bookings");
  const data = await getPublicWorkspaceData();
  const userLabel = session.profile?.full_name || session.user?.email || undefined;

  const header = (
    <PageTitle
      title="My Bookings"
      subtitle={`All times IST. Direct cancellation is available until ${data.settings.cancel_cutoff_hours} hours before a session; after that you can request cancellation for admin review.`}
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

  const supabase = createClient();
  const { data: rows, error } = await supabase
    .from("cw_bookings")
    .select("*, cw_categories(name), cw_projects(title)")
    .eq("client_id", session.user.id)
    .order("starts_at", { ascending: false });

  const bookings: BookingRow[] = (rows ?? []).map((r: any) => ({
    id: r.id,
    booking_code: r.booking_code,
    project_id: r.project_id,
    projectTitle: r.cw_projects?.title ?? "Project",
    categoryName: r.cw_categories?.name ?? null,
    starts_at: r.starts_at,
    ends_at: r.ends_at,
    duration_minutes: r.duration_minutes,
    status: r.status,
    estimated_usage: r.estimated_usage,
    actual_usage: r.actual_usage,
    requirements: r.requirements,
    reschedule_requested_start: r.reschedule_requested_start,
    cancel_reason: r.cancel_reason,
  }));
  // Upcoming first within each group reads better ascending for future rows.
  bookings.sort((a, b) => {
    const aFuture = new Date(a.starts_at).getTime() >= Date.now();
    const bFuture = new Date(b.starts_at).getTime() >= Date.now();
    if (aFuture && bFuture) return a.starts_at.localeCompare(b.starts_at);
    return b.starts_at.localeCompare(a.starts_at);
  });

  return (
    <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
      {header}
      {!session.user.emailConfirmed ? <VerifyBanner email={session.user.email} /> : null}
      {error ? (
        <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Your bookings could not be loaded: {error.message}
        </p>
      ) : (
        <BookingsClient
          bookings={bookings}
          settings={data.settings}
          bookedRanges={data.bookedRanges}
          blockedPeriods={data.blockedPeriods}
          overrides={data.overrides}
        />
      )}
    </PortalShell>
  );
}
