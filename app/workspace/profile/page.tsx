import { requireCwUser } from "@/lib/workspace/auth";
import {
  CLIENT_NAV,
  PageTitle,
  PortalShell,
  SetupNotice,
} from "@/components/workspace/ui";
import ProfileClient from "./profile-client";
import { VerifyBanner } from "../book/client-shared";

export const dynamic = "force-dynamic";

export default async function WorkspaceProfilePage() {
  const session = await requireCwUser("/workspace/profile");
  const userLabel = session.profile?.full_name || session.user?.email || undefined;
  const header = (
    <PageTitle title="Profile" subtitle="Your account details for Argus Workspace." />
  );

  if (!session.configured || !session.user) {
    return (
      <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
        {header}
        <SetupNotice />
      </PortalShell>
    );
  }

  return (
    <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
      {header}
      {!session.user.emailConfirmed ? <VerifyBanner email={session.user.email} /> : null}
      {!session.profile ? (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Your profile record has not been created yet. Saving your details below may fail until it exists —
          if it does, sign out and back in, or contact the workspace admin.
        </p>
      ) : null}
      <ProfileClient
        userId={session.user.id}
        email={session.user.email}
        emailConfirmed={session.user.emailConfirmed}
        initialName={session.profile?.full_name ?? ""}
        initialPhone={session.profile?.phone ?? ""}
        role={session.profile?.role ?? null}
        suspended={Boolean(session.profile?.suspended)}
      />
    </PortalShell>
  );
}
