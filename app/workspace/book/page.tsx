import Link from "next/link";
import { LogIn, UserPlus } from "lucide-react";
import { getCwSession } from "@/lib/workspace/auth";
import { getPublicWorkspaceData } from "@/lib/workspace/data";
import { createClient } from "@/lib/supabase/server";
import {
  CLIENT_NAV,
  Card,
  PageTitle,
  PortalShell,
  SetupNotice,
  btnPrimary,
  btnSecondary,
} from "@/components/workspace/ui";
import BookClient, { type BookProjectOption } from "./book-client";
import { VerifyBanner } from "./client-shared";

export const dynamic = "force-dynamic";

export default async function WorkspaceBookPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; project?: string; date?: string }>;
}) {
  const params = await searchParams;
  const [session, data] = await Promise.all([getCwSession(), getPublicWorkspaceData()]);
  const { configured, settings, categories, capacity, bookedRanges, blockedPeriods, overrides } = data;

  const intent = new URLSearchParams();
  if (params.category) intent.set("category", params.category);
  if (params.project) intent.set("project", params.project);
  if (params.date) intent.set("date", params.date);
  const bookPath = `/workspace/book${intent.toString() ? `?${intent.toString()}` : ""}`;

  const header = (
    <PageTitle
      title="Book a Session"
      subtitle="Choose your work type, describe it, and reserve a dedicated Claude-assisted session (IST)."
    />
  );

  if (!configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        {header}
        <SetupNotice />
        <Card className="mt-4">
          <p className="text-sm text-ink-muted">
            Booking opens once Argus Workspace is connected to its database. Meanwhile you can{" "}
            <Link href="/workspace/services" className="font-semibold text-aviation-800 hover:underline">
              explore services
            </Link>{" "}
            and{" "}
            <Link href="/workspace/availability" className="font-semibold text-aviation-800 hover:underline">
              preview availability
            </Link>
            .
          </p>
        </Card>
      </div>
    );
  }

  if (!session.user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        {header}
        <Card className="text-center">
          <h2 className="text-lg font-bold text-aviation-950">Sign in to book your session</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
            Booking needs an account so your projects, files and deliverables stay private to you. Sign in —
            we will bring you straight back here.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href={`/workspace/login?next=${encodeURIComponent(bookPath)}`} className={btnPrimary}>
              <LogIn className="h-4 w-4" /> Login to Book
            </Link>
            <Link href={`/workspace/register?next=${encodeURIComponent(bookPath)}`} className={btnSecondary}>
              <UserPlus className="h-4 w-4" /> Create Account
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const userLabel = session.profile?.full_name || session.user.email;

  if (!session.user.emailConfirmed) {
    return (
      <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
        {header}
        <VerifyBanner email={session.user.email} />
        <Card>
          <p className="text-sm text-ink-muted">
            Once your email is verified, reload this page to book. If the verification link has expired, sign
            out and use “Forgot password” or register again with the same email to get a fresh link.
          </p>
        </Card>
      </PortalShell>
    );
  }

  if (session.profile?.suspended) {
    return (
      <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
        {header}
        <Card>
          <p className="text-sm font-medium text-rose-700">
            Your account is currently suspended, so new bookings are disabled. Please contact the workspace
            admin{settings.contact_email ? ` at ${settings.contact_email}` : ""}.
          </p>
        </Card>
      </PortalShell>
    );
  }

  let projects: BookProjectOption[] = [];
  let loadError: string | null = null;
  try {
    const supabase = createClient();
    const { data: rows, error } = await supabase
      .from("cw_projects")
      .select("id, title, category_id, status, cw_categories(name)")
      .eq("client_id", session.user.id)
      .not("status", "in", "(completed,cancelled)")
      .order("updated_at", { ascending: false });
    if (error) loadError = error.message;
    else
      projects = (rows ?? []).map((r: any) => ({
        id: r.id,
        title: r.title,
        category_id: r.category_id,
        status: r.status,
        categoryName: r.cw_categories?.name ?? null,
      }));
  } catch (e: any) {
    loadError = e?.message ?? "Could not load your existing projects.";
  }

  return (
    <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
      {header}
      {loadError ? (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Your existing projects could not be loaded ({loadError}). You can still book a new project below.
        </p>
      ) : null}
      <BookClient
        settings={settings}
        categories={categories}
        capacity={capacity}
        bookedRanges={bookedRanges}
        blockedPeriods={blockedPeriods}
        overrides={overrides}
        projects={projects}
        clientId={session.user.id}
        initialCategorySlug={params.category ?? null}
        initialProjectId={params.project ?? null}
        initialDate={params.date ?? null}
      />
    </PortalShell>
  );
}
