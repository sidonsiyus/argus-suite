import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarPlus } from "lucide-react";
import { requireCwUser } from "@/lib/workspace/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateIST, fmtDateTimeIST, formatBytes } from "@/lib/workspace/format";
import type { CwActivity, CwBooking, CwProject, CwProjectFile } from "@/lib/workspace/types";
import {
  CLIENT_NAV,
  Card,
  EmptyState,
  PageTitle,
  PortalShell,
  SetupNotice,
  StatusBadge,
  btnPrimary,
  btnSecondary,
} from "@/components/workspace/ui";
import { DownloadButton, UploadBox, VerifyBanner } from "../../book/client-shared";

export const dynamic = "force-dynamic";

export default async function WorkspaceProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireCwUser(`/workspace/projects/${id}`);
  const userLabel = session.profile?.full_name || session.user?.email || undefined;

  if (!session.configured || !session.user) {
    return (
      <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
        <PageTitle title="Project" />
        <SetupNotice />
      </PortalShell>
    );
  }

  const supabase = createClient();
  const uid = session.user.id;
  // Ownership is verified by scoping to the signed-in client (RLS enforces it too).
  const { data: projectRow, error: projectError } = await supabase
    .from("cw_projects")
    .select("*, cw_categories(name, slug)")
    .eq("id", id)
    .eq("client_id", uid)
    .maybeSingle();

  if (!projectRow) {
    if (projectError) {
      return (
        <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
          <PageTitle title="Project" />
          <p className="rounded border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            This project could not be loaded: {projectError.message}
          </p>
        </PortalShell>
      );
    }
    notFound();
  }
  const project = projectRow as CwProject;

  const [bookingsRes, filesRes, activityRes] = await Promise.all([
    supabase
      .from("cw_bookings")
      .select("*, cw_categories(name, slug)")
      .eq("project_id", id)
      .eq("client_id", uid)
      .order("starts_at", { ascending: true }),
    supabase
      .from("cw_project_files")
      .select("*")
      .eq("project_id", id)
      .eq("client_id", uid)
      .order("created_at", { ascending: false }),
    supabase
      .from("cw_activity_logs")
      .select("*")
      .eq("project_id", id)
      .eq("client_id", uid)
      .eq("visibility", "client")
      .order("created_at", { ascending: false }),
  ]);
  const bookings = (bookingsRes.data ?? []) as CwBooking[];
  const files = (filesRes.data ?? []) as CwProjectFile[];
  const activity = (activityRes.data ?? []) as CwActivity[];
  const deliverables = files.filter((f) => f.kind === "deliverable");
  const submissions = files.filter((f) => f.kind === "submission");
  const drafts = files.filter((f) => f.kind === "draft");
  const canContinue = project.status !== "completed" && project.status !== "cancelled";

  const fileList = (rows: CwProjectFile[], emptyText: string) =>
    rows.length ? (
      <ul className="divide-y divide-surface-border">
        {rows.map((f) => (
          <li key={f.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-aviation-950">{f.file_name}</p>
              <p className="text-xs text-ink-muted">
                {formatBytes(f.size_bytes)} · {fmtDateTimeIST(f.created_at)}
              </p>
            </div>
            <DownloadButton storagePath={f.storage_path} fileName={f.file_name} />
          </li>
        ))}
      </ul>
    ) : (
      <p className="py-2 text-sm text-ink-muted">{emptyText}</p>
    );

  return (
    <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
      <Link
        href="/workspace/projects"
        className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-aviation-800 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> My Projects
      </Link>
      <PageTitle
        title={project.title}
        subtitle={project.cw_categories?.name ?? undefined}
        action={
          canContinue ? (
            <Link href={`/workspace/book?project=${project.id}`} className={btnPrimary}>
              <CalendarPlus className="h-4 w-4" /> Continue Existing Project
            </Link>
          ) : undefined
        }
      />
      {!session.user.emailConfirmed ? <VerifyBanner email={session.user.email} /> : null}

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={project.status} />
          <span className="text-xs text-ink-muted">
            Created {fmtDateIST(project.created_at)} · Updated {fmtDateIST(project.updated_at)}
            {project.completed_at ? ` · Completed ${fmtDateIST(project.completed_at)}` : ""}
          </span>
        </div>
        {project.description ? (
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink-secondary">
            {project.description}
          </p>
        ) : (
          <p className="mt-3 text-sm text-ink-muted">No description provided.</p>
        )}
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Sessions</dt>
            <dd className="mt-0.5 font-semibold text-aviation-950">{bookings.length}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Est. duration</dt>
            <dd className="mt-0.5 font-semibold text-aviation-950">
              {project.estimated_duration_minutes != null ? `${project.estimated_duration_minutes} min` : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Est. usage</dt>
            <dd className="mt-0.5 font-semibold text-aviation-950">
              {project.estimated_usage != null ? `~${project.estimated_usage} units` : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Actual usage</dt>
            <dd className="mt-0.5 font-semibold text-aviation-950">
              {project.actual_usage != null ? `${project.actual_usage} units` : "—"}
            </dd>
          </div>
        </dl>
      </Card>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-aviation-950">Sessions</h2>
            <Link href="/workspace/bookings" className="text-sm font-semibold text-aviation-800 hover:underline">
              Manage bookings →
            </Link>
          </div>
          {bookingsRes.error ? (
            <p className="mt-3 text-sm text-rose-700">Sessions could not be loaded: {bookingsRes.error.message}</p>
          ) : bookings.length ? (
            <ul className="mt-3 space-y-2.5">
              {bookings.map((b) => (
                <li key={b.id} className="rounded border border-surface-border px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-aviation-950">{b.booking_code}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="mt-1 text-sm text-ink-muted">
                    {fmtDateTimeIST(b.starts_at)} · {b.duration_minutes} minutes ·{" "}
                    {b.actual_usage != null
                      ? `${b.actual_usage} usage units (actual)`
                      : `~${b.estimated_usage} usage units reserved`}
                  </p>
                  {b.requirements ? (
                    <p className="mt-1 whitespace-pre-wrap text-xs text-ink-muted">{b.requirements}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-ink-muted">No sessions booked for this project yet.</p>
          )}
          {canContinue ? (
            <Link href={`/workspace/book?project=${project.id}`} className={`${btnSecondary} mt-4`}>
              <CalendarPlus className="h-4 w-4" /> Book another session
            </Link>
          ) : null}
        </Card>

        <Card>
          <h2 className="text-sm font-semibold text-aviation-950">Timeline</h2>
          {activityRes.error ? (
            <p className="mt-3 text-sm text-rose-700">Timeline could not be loaded: {activityRes.error.message}</p>
          ) : activity.length ? (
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
              Updates on this project will appear here as work progresses.
            </p>
          )}
        </Card>
      </div>

      <Card className="mt-4">
        <h2 className="text-sm font-semibold text-aviation-950">Files</h2>
        {filesRes.error ? (
          <p className="mt-3 text-sm text-rose-700">Files could not be loaded: {filesRes.error.message}</p>
        ) : (
          <>
            <h3 className="mt-4 text-sm font-semibold uppercase tracking-wide text-ink-muted">Deliverables</h3>
            {fileList(deliverables, "No deliverables yet — finished work will appear here.")}
            {drafts.length ? (
              <>
                <h3 className="mt-5 text-sm font-semibold uppercase tracking-wide text-ink-muted">Drafts</h3>
                {fileList(drafts, "")}
              </>
            ) : null}
            <h3 className="mt-5 text-sm font-semibold uppercase tracking-wide text-ink-muted">Your submissions</h3>
            {fileList(submissions, "You have not uploaded any files for this project yet.")}
          </>
        )}
        <div className="mt-5 border-t border-surface-border pt-4">
          <UploadBox clientId={uid} projectId={project.id} label="Upload a submission file" />
        </div>
      </Card>

      {!bookings.length && !files.length && !activity.length ? (
        <div className="mt-4">
          <EmptyState
            title="This project is just getting started"
            hint="Book a session or upload your source files to get work underway."
            action={
              canContinue ? (
                <Link href={`/workspace/book?project=${project.id}`} className={btnPrimary}>
                  Book a Session
                </Link>
              ) : undefined
            }
          />
        </div>
      ) : null}
    </PortalShell>
  );
}
