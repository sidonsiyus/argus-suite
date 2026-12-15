import { createClient } from "@/lib/supabase/server";
import { PageTitle } from "@/components/workspace/ui";
import ProjectsClient from "./projects-client";
import { ErrorBanner } from "../shared";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  let error: string | null = null;
  let projects: any[] = [];
  let categories: any[] = [];
  try {
    const supabase = createClient();
    const [p, c] = await Promise.all([
      supabase
        .from("cw_projects")
        .select("*, cw_categories(name), cw_profiles(full_name,email)")
        .order("created_at", { ascending: false })
        .limit(1000),
      supabase.from("cw_categories").select("id, name").order("sort_order"),
    ]);
    error = [p, c].find((r) => r.error)?.error?.message ?? null;
    projects = p.data ?? [];
    categories = c.data ?? [];
  } catch (e: any) {
    error = e?.message ?? "Could not load projects.";
  }

  return (
    <div>
      <PageTitle title="Projects" subtitle="All client projects and their workflow status." />
      <ErrorBanner message={error} />
      <ProjectsClient projects={projects} categories={categories} />
    </div>
  );
}
