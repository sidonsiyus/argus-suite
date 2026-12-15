import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireCwUser } from "@/lib/workspace/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateIST } from "@/lib/workspace/format";
import type { CwProject } from "@/lib/workspace/types";
import {
  CLIENT_NAV,
  Card,
  EmptyState,
  PageTitle,
  PortalShell,
  SetupNotice,
  StatusBadge,
  btnPrimary,
} from "@/components/workspace/ui";
import { VerifyBanner } from "../book/client-shared";

export const dynamic = "force-dynamic";

const GROUPS: Array<{ title: string; statuses: string[] }> = [
  {
    title: "Active",
    statuses: ["confirmed", "scheduled", "in_progress", "awaiting_client", "under_review"],
  },
  { title: "Pending", statuses: ["requested"] },
  { title: "Completed", statuses: ["completed"] },
  { title: "Cancelled", statuses: ["cancelled"] },
];

export default async function WorkspaceProjectsPage() {
  const session = await requireCwUser("/workspace/projects");
  const userLabel = session.profile?.full_name || session.user?.email || undefined;
  const header = (
    <PageTitle
      title="My Projects"
      subtitle="Every piece of work you have booked, with its sessions, files and progress."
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
  const [projectsRes, bookingsRes, filesRes] = await Promise.all([
    supabase
      .from("cw_projects")
      .select("*, cw_categories(name, slug)")
      .eq("client_id", session.user.id)
      .order("updated_at", { ascending: false }),
    supabase.from("cw_bookings").select("id, project_id, status").eq("client_id", session.user.id),
    supabase.from("cw_project_files").select("id, project_id, kind").eq("client_id", session.user.id),
  ]);
  const projects = (projectsRes.data ?? []) as CwProject[];
  const bookingCount = new Map<string, number>();
  for (const b of bookingsRes.data ?? []) bookingCount.set(b.project_id, (bookingCount.get(b.project_id) ?? 0) + 1);
  const deliverableCount = new Map<string, number>();
  for (const f of filesRes.data ?? [])
    if (f.kind === "deliverable")
      deliverableCount.set(f.project_id, (deliverableCount.get(f.project_id) ?? 0) + 1);

  return (
    <PortalShell title="Client Portal" nav={CLIENT_NAV} userLabel={userLabel}>
      {header}
      {!session.user.emailConfirmed ? <VerifyBanner email={session.user.email} /> : null}
      {projectsRes.error ? (
        <p className="rounded border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Your projects could not be loaded: {projectsRes.error.message}
        </p>
      ) : !projects.length ? (
        <EmptyState
          title="No projects yet"
          hint="Book a session and your project will appear here with its files and timeline."
          action={
            <Link href="/workspace/book" className={btnPrimary}>
              Book a Session
            </Link>
          }
        />
      ) : (
        <div className="space-y-8">
          {GROUPS.map((group) => {
            const rows = projects.filter((p) => group.statuses.includes(p.status));
            if (!rows.length) return null;
            return (
              <section key={group.title}>
                <h2 className="mb-3 text-base font-semibold text-aviation-950">
                  {group.title} <span className="text-sm font-medium text-ink-muted">({rows.length})</span>
                </h2>
                <div className="grid gap-3 md:grid-cols-2">
                  {rows.map((p) => (
                    <Card key={p.id} className="flex flex-col !p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={p.status} />
                        {p.cw_categories?.name ? (
                          <span className="text-xs font-medium text-ink-muted">{p.cw_categories.name}</span>
                        ) : null}
                      </div>
                      <h3 className="mt-2 font-semibold text-aviation-950">{p.title}</h3>
                      {p.description ? (
                        <p className="mt-1 line-clamp-2 flex-1 text-sm text-ink-muted">{p.description}</p>
                      ) : (
                        <p className="flex-1" />
                      )}
                      <p className="mt-3 text-xs text-ink-muted">
                        {bookingCount.get(p.id) ?? 0} session{(bookingCount.get(p.id) ?? 0) === 1 ? "" : "s"} ·{" "}
                        {deliverableCount.get(p.id) ?? 0} deliverable
                        {(deliverableCount.get(p.id) ?? 0) === 1 ? "" : "s"} · Updated{" "}
                        {fmtDateIST(p.updated_at)}
                        {p.actual_usage != null
                          ? ` · ${p.actual_usage} usage units used`
                          : p.estimated_usage != null
                            ? ` · ~${p.estimated_usage} usage units estimated`
                            : ""}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link href={`/workspace/projects/${p.id}`} className={btnPrimary}>
                          Open Project <ArrowRight className="h-4 w-4" />
                        </Link>
                        {p.status !== "completed" && p.status !== "cancelled" ? (
                          <Link
                            href={`/workspace/book?project=${p.id}`}
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-surface-border bg-white px-4 py-2 text-sm font-semibold text-aviation-900 transition hover:bg-surface-muted"
                          >
                            Continue Project
                          </Link>
                        ) : null}
                      </div>
                    </Card>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </PortalShell>
  );
}
