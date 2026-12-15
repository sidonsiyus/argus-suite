import { requireCwUser } from "@/lib/workspace/auth";
import { createClient } from "@/lib/supabase/server";
import type { CwNotification } from "@/lib/workspace/types";
import {
  CLIENT_NAV,
  PageTitle,
  PortalShell,
  SetupNotice,
} from "@/components/workspace/ui";
import NotificationsClient from "./notifications-client";
import { VerifyBanner } from "../book/client-shared";

export const dynamic = "force-dynamic";

export default async function WorkspaceNotificationsPage() {
  const session = await requireCwUser("/workspace/notifications");
  const userLabel = session.profile?.full_name || session.user?.email || undefined;
  const header = (
    <PageTitle title="Notifications" subtitle="Updates on your bookings, projects and deliverables." />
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
  const { data, error } = await supabase
    .from("cw_notifications")
    .select("*")
    .eq("user_id", session.user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
      {header}
      {!session.user.emailConfirmed ? <VerifyBanner email={session.user.email} /> : null}
      {error ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Notifications could not be loaded: {error.message}
        </p>
      ) : (
        <NotificationsClient initial={(data ?? []) as CwNotification[]} userId={session.user.id} />
      )}
    </PortalShell>
  );
}
