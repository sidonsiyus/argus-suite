import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireCwAdmin } from "@/lib/workspace/auth";
import { EmptyState, PageTitle, btnSecondary } from "@/components/workspace/ui";
import ProjectDetailClient from "./project-detail-client";
import { ErrorBanner, clientName } from "../../shared";

export const dynamic = "force-dynamic";

export default async function AdminProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireCwAdmin();
  let error: string | null = null;
  let project: any = null;
  let bookings: any[] = [];
  let files: any[] = [];
  let activity: any[] = [];
  let notes: any[] = [];
  try {
    const supabase = createClient();
    const [p, b, f, a, n] = await Promise.all([
      supabase
        .from("cw_projects")
        .select("*, cw_categories(name), cw_profiles(full_name,email,phone)")
        .eq("id", id)
        .maybeSingle(),
      supabase.from("cw_bookings").select("*").eq("project_id", id).order("starts_at", { ascending: false }),
      supabase.from("cw_project_files").select("*").eq("project_id", id).order("created_at", { ascending: false }),
      supabase.from("cw_activity_logs").select("*").eq("project_id", id).order("created_at", { ascending: false }).limit(200),
      supabase.from("cw_admin_notes").select("*").eq("project_id", id).order("created_at", { ascending: false }),
    ]);
    error = [p, b, f, a, n].find((r) => r.error)?.error?.message ?? null;
    project = p.data ?? null;
    bookings = b.data ?? [];
    files = f.data ?? [];
    activity = a.data ?? [];
    notes = n.data ?? [];
  } catch (e: any) {
    error = e?.message ?? "Could not load this project.";
  }

  if (!project) {
    return (
      <div>
        <PageTitle title="Project" />
        <ErrorBanner message={error} />
        <EmptyState
          title="Project not found"
          hint="It may have been deleted, or the link is incorrect."
          action={
            <Link href="/workspace/admin/projects" className={btnSecondary}>
              Back to projects
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <PageTitle
        title={project.title}
        subtitle={`${clientName(project.cw_profiles)} · ${project.cw_categories?.name ?? "Uncategorised"}`}
        action={
          <Link href="/workspace/admin/projects" className={btnSecondary}>
            All projects
          </Link>
        }
      />
      <ErrorBanner message={error} />
      <ProjectDetailClient
        project={project}
        bookings={bookings}
        files={files}
        activity={activity}
        notes={notes}
        adminId={session.user?.id ?? null}
      />
    </div>
  );
}
