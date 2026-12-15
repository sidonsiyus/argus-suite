import { createClient } from "@/lib/supabase/server";
import { requireCwAdmin } from "@/lib/workspace/auth";
import { PageTitle } from "@/components/workspace/ui";
import NotificationsClient from "./notifications-client";
import { ErrorBanner } from "../shared";

export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  const session = await requireCwAdmin();
  let error: string | null = null;
  let notifications: any[] = [];
  try {
    const supabase = createClient();
    const { data, error: qError } = await supabase
      .from("cw_notifications")
      .select("*")
      .eq("user_id", session.user?.id ?? "")
      .order("created_at", { ascending: false })
      .limit(200);
    error = qError?.message ?? null;
    notifications = data ?? [];
  } catch (e: any) {
    error = e?.message ?? "Could not load notifications.";
  }

  const unread = notifications.filter((n) => !n.is_read).length;
  return (
    <div>
      <PageTitle
        title="Notifications"
        subtitle={unread ? `${unread} unread notification${unread === 1 ? "" : "s"}.` : "You're all caught up."}
      />
      <ErrorBanner message={error} />
      <NotificationsClient notifications={notifications} adminId={session.user?.id ?? null} />
    </div>
  );
}
