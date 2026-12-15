import type { ReactNode } from "react";
import { requireCwAdmin } from "@/lib/workspace/auth";
import { ADMIN_NAV, PageTitle, PortalShell, SetupNotice } from "@/components/workspace/ui";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await requireCwAdmin();
  return (
    <PortalShell
      title="Admin Portal"
      nav={ADMIN_NAV}
      userLabel={session.profile?.full_name ?? session.user?.email ?? "Argus Workspace admin"}
    >
      {session.configured ? (
        children
      ) : (
        <>
          <PageTitle title="Admin Portal" subtitle="Bookings, usage, clients and reports for Argus Workspace." />
          <SetupNotice />
        </>
      )}
    </PortalShell>
  );
}
