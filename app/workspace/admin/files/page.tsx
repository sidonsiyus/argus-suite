import { createClient } from "@/lib/supabase/server";
import { PageTitle } from "@/components/workspace/ui";
import FilesClient from "./files-client";
import { ErrorBanner } from "../shared";

export const dynamic = "force-dynamic";

export default async function AdminFilesPage() {
  let error: string | null = null;
  let files: any[] = [];
  let projectsById: Record<string, any> = {};
  let profilesById: Record<string, any> = {};
  try {
    const supabase = createClient();
    const [f, pj, pr] = await Promise.all([
      supabase.from("cw_project_files").select("*").order("created_at", { ascending: false }).limit(1000),
      supabase.from("cw_projects").select("id, title").limit(2000),
      supabase.from("cw_profiles").select("id, full_name, email"),
    ]);
    error = f.error?.message ?? null;
    files = f.data ?? [];
    projectsById = Object.fromEntries((pj.data ?? []).map((p: any) => [p.id, p]));
    profilesById = Object.fromEntries((pr.data ?? []).map((p: any) => [p.id, p]));
  } catch (e: any) {
    error = e?.message ?? "Could not load files.";
  }

  return (
    <div>
      <PageTitle title="File Management" subtitle="Client submissions, drafts and deliverables across all projects." />
      <ErrorBanner message={error} />
      <FilesClient files={files} projectsById={projectsById} profilesById={profilesById} />
    </div>
  );
}
