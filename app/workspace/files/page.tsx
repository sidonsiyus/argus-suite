import Link from "next/link";
import { requireCwUser } from "@/lib/workspace/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTimeIST, formatBytes } from "@/lib/workspace/format";
import type { CwProjectFile } from "@/lib/workspace/types";
import {
  CLIENT_NAV,
  Card,
  EmptyState,
  PageTitle,
  PortalShell,
  SetupNotice,
  btnPrimary,
} from "@/components/workspace/ui";
import { DownloadButton, VerifyBanner } from "../book/client-shared";
import FilesUploadClient, { type FileProjectOption } from "./files-client";

export const dynamic = "force-dynamic";

export default async function WorkspaceFilesPage() {
  const session = await requireCwUser("/workspace/files");
  const userLabel = session.profile?.full_name || session.user?.email || undefined;
  const header = (
    <PageTitle
      title="Files & Deliverables"
      subtitle="Your uploaded source files and finished deliverables, stored privately."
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
  const uid = session.user.id;
  const [filesRes, projectsRes] = await Promise.all([
    supabase
      .from("cw_project_files")
      .select("*, cw_projects(title)")
      .eq("client_id", uid)
      .order("created_at", { ascending: false }),
    supabase
      .from("cw_projects")
      .select("id, title, status")
      .eq("client_id", uid)
      .not("status", "in", "(completed,cancelled)")
      .order("updated_at", { ascending: false }),
  ]);

  type FileRow = CwProjectFile & { cw_projects?: { title: string } | null };
  const files = (filesRes.data ?? []) as FileRow[];
  const projects = (projectsRes.data ?? []) as FileProjectOption[];
  const deliverables = files.filter((f) => f.kind === "deliverable");
  const drafts = files.filter((f) => f.kind === "draft");
  const submissions = files.filter((f) => f.kind === "submission");

  const section = (title: string, rows: FileRow[], emptyText: string) => (
    <Card>
      <h2 className="text-sm font-semibold text-aviation-950">
        {title} <span className="text-sm font-medium text-ink-muted">({rows.length})</span>
      </h2>
      {rows.length ? (
        <ul className="mt-2 divide-y divide-surface-border">
          {rows.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-aviation-950">{f.file_name}</p>
                <p className="text-xs text-ink-muted">
                  <Link href={`/workspace/projects/${f.project_id}`} className="hover:underline">
                    {f.cw_projects?.title ?? "Project"}
                  </Link>{" "}
                  · {formatBytes(f.size_bytes)} · {fmtDateTimeIST(f.created_at)}
                </p>
              </div>
              <DownloadButton storagePath={f.storage_path} fileName={f.file_name} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-ink-muted">{emptyText}</p>
      )}
    </Card>
  );

  return (
    <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
      {header}
      {!session.user.emailConfirmed ? <VerifyBanner email={session.user.email} /> : null}
      {filesRes.error ? (
        <p className="mb-4 rounded border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Your files could not be loaded: {filesRes.error.message}
        </p>
      ) : null}

      <FilesUploadClient clientId={uid} projects={projects} />

      <div className="mt-4 space-y-3">
        {section("Deliverables", deliverables, "No deliverables yet — finished work from your sessions will appear here.")}
        {drafts.length ? section("Drafts", drafts, "") : null}
        {section("Your Submissions", submissions, "You have not uploaded any files yet.")}
      </div>

      {!files.length && !filesRes.error ? (
        <div className="mt-4">
          <EmptyState
            title="No files yet"
            hint="Upload source files to a project above, or book a session to get started."
          />
        </div>
      ) : null}
    </PortalShell>
  );
}
