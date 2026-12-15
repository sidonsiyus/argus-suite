import Link from "next/link";
import { ArrowRight, CalendarPlus, FolderOpen } from "lucide-react";
import { requireCwUser } from "@/lib/workspace/auth";
import { getPublicWorkspaceData } from "@/lib/workspace/data";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTimeIST, formatBytes } from "@/lib/workspace/format";
import type { CwActivity, CwBooking, CwProject, CwProjectFile } from "@/lib/workspace/types";
import {
  CLIENT_NAV,
  CapacityBar,
  Card,
  EmptyState,
  PageTitle,
  PortalShell,
  SetupNotice,
  StatCard,
  StatusBadge,
  btnPrimary,
  btnSecondary,
} from "@/components/workspace/ui";
import { DownloadButton, SignOutButton, VerifyBanner } from "../book/client-shared";

export const dynamic = "force-dynamic";

export default async function WorkspaceDashboardPage() {
  const session = await requireCwUser("/workspace/dashboard");
  const { capacity } = await getPublicWorkspaceData();
  const userLabel = session.profile?.full_name || session.user?.email || undefined;
  const firstName = session.profile?.full_name?.split(" ")[0];

  if (!session.configured || !session.user) {
    return (
      <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
        <PageTitle title="Dashboard" subtitle="Your bookings, projects and deliverables." />
        <SetupNotice />
      </PortalShell>
    );
  }

  const supabase = createClient();
  const uid = session.user.id;
  const nowISO = new Date().toISOString();
  const [bookingsRes, projectsRes, activityRes, deliverablesRes] = await Promise.all([
    supabase
      .from("cw_bookings")
      .select("*, cw_categories(name, slug), cw_projects(title, status)")
      .eq("client_id", uid)
      .order("starts_at", { ascending: true }),
    supabase
      .from("cw_projects")
      .select("*, cw_categories(name, slug)")
      .eq("client_id", uid)
      .order("updated_at", { ascending: false }),
    supabase
      .from("cw_activity_logs")
      .select("*")
      .eq("client_id", uid)
      .eq("visibility", "client")
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("cw_project_files")
      .select("*")
      .eq("client_id", uid)
      .eq("kind", "deliverable")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const loadError =
    bookingsRes.error?.message ?? projectsRes.error?.message ?? activityRes.error?.message ?? null;
  const bookings = (bookingsRes.data ?? []) as CwBooking[];
  const projects = (projectsRes.data ?? []) as CwProject[];
  const activity = (activityRes.data ?? []) as CwActivity[];
  const deliverables = (deliverablesRes.data ?? []) as CwProjectFile[];
  const projectTitle = (id: string) => projects.find((p) => p.id === id)?.title ?? "Project";

  const upcoming = bookings.filter(
    (b) => b.starts_at >= nowISO && ["confirmed", "reschedule_requested", "cancel_requested"].includes(b.status)
  );
  const nextBooking = upcoming[0] ?? null;
  const activeProjects = projects.filter((p) =>
    ["confirmed", "scheduled", "in_progress", "awaiting_client", "under_review"].includes(p.status)
  ).length;
  const pendingProjects = projects.filter((p) => p.status === "requested").length;
  const completedProjects = projects.filter((p) => p.status === "completed").length;

  return (
    <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
      <PageTitle
        title={firstName ? `Welcome, ${firstName}` : "Dashboard"}
        subtitle="Your bookings, projects and deliverables at a glance."
        action={
          <div className="flex gap-2">
            <Link href="/workspace/book" className={btnPrimary}>
              <CalendarPlus className="h-4 w-4" /> Book a Session
            </Link>
            <SignOutButton />
          </div>
        }
      />
      {!session.user.emailConfirmed ? <VerifyBanner email={session.user.email} /> : null}
      {loadError ? (
        <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Some of your data could not be loaded: {loadError}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total bookings" value={bookings.length} hint={`${upcoming.length} upcoming`} />
        <StatCard label="Active projects" value={activeProjects} />
        <StatCard label="Pending projects" value={pendingProjects} hint="Requested, awaiting scheduling" />
        <StatCard label="Completed projects" value={completedProjects} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-aviation-950">Next session</h2>
            <Link href="/workspace/bookings" className="text-sm font-semibold text-aviation-800 hover:underline">
              My Bookings →
            </Link>
          </div>
          {nextBooking ? (
            <div className="mt-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-bold text-aviation-950">{nextBooking.booking_code}</span>
                <StatusBadge status={nextBooking.status} />
              </div>
              <p className="mt-2 font-semibold text-aviation-950">
                {nextBooking.cw_projects?.title ?? "Project"}
                {nextBooking.cw_categories?.name ? (
                  <span className="font-normal text-ink-muted"> · {nextBooking.cw_categories.name}</span>
                ) : null}
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                {fmtDateTimeIST(nextBooking.starts_at)} · {nextBooking.duration_minutes} minutes · ~
                {nextBooking.estimated_usage} usage units reserved
              </p>
              {upcoming.length > 1 ? (
                <p className="mt-2 text-xs text-ink-muted">
                  +{upcoming.length - 1} more upcoming session{upcoming.length - 1 === 1 ? "" : "s"}.
                </p>
              ) : null}
            </div>
          ) : (
            <div className="mt-3">
              <p className="text-sm text-ink-muted">No upcoming sessions booked.</p>
              <Link href="/workspace/book" className={`${btnPrimary} mt-3`}>
                Book a Session <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}

          <h3 className="mt-6 text-sm font-bold uppercase tracking-wide text-ink-muted">Quick actions</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            <Link href="/workspace/calendar" className={btnSecondary}>Calendar</Link>
            <Link href="/workspace/projects" className={btnSecondary}>
              <FolderOpen className="h-4 w-4" /> My Projects
            </Link>
            <Link href="/workspace/files" className={btnSecondary}>Files & Deliverables</Link>
            <Link href="/workspace/availability" className={btnSecondary}>Availability</Link>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="text-lg font-bold text-aviation-950">Claude capacity</h2>
          <p className="mt-1 text-xs text-ink-muted">Shared weekly allowance for all sessions.</p>
          <div className="mt-4">
            <CapacityBar capacity={capacity} />
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold text-aviation-950">Recent activity</h2>
          {activity.length ? (
            <ul className="mt-3 space-y-3">
              {activity.map((a) => (
                <li key={a.id} className="border-l-2 border-aviation-200 pl-3">
                  <p className="text-sm text-ink-secondary">{a.description}</p>
                  <p className="text-xs text-ink-muted">{fmtDateTimeIST(a.created_at)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-ink-muted">
              Nothing yet — activity on your projects will appear here.
            </p>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-aviation-950">Recent deliverables</h2>
            <Link href="/workspace/files" className="text-sm font-semibold text-aviation-800 hover:underline">
              All files →
            </Link>
          </div>
          {deliverables.length ? (
            <ul className="mt-3 divide-y divide-surface-border">
              {deliverables.map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-aviation-950">{f.file_name}</p>
                    <p className="text-xs text-ink-muted">
                      {projectTitle(f.project_id)} · {formatBytes(f.size_bytes)} ·{" "}
                      {fmtDateTimeIST(f.created_at)}
                    </p>
                  </div>
                  <DownloadButton storagePath={f.storage_path} fileName={f.file_name} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-3">
              <EmptyState
                title="No deliverables yet"
                hint="Finished work from your sessions will be ready to download here."
                action={
                  <Link href="/workspace/book" className={btnPrimary}>
                    Book a Session
                  </Link>
                }
              />
            </div>
          )}
        </Card>
      </div>
    </PortalShell>
  );
}
