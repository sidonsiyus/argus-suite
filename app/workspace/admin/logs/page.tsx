import { createClient } from "@/lib/supabase/server";
import { PageTitle } from "@/components/workspace/ui";
import LogsClient from "./logs-client";
import { ErrorBanner } from "../shared";

export const dynamic = "force-dynamic";

export default async function AdminLogsPage() {
  let error: string | null = null;
  let activity: any[] = [];
  let audit: any[] = [];
  let profilesById: Record<string, any> = {};
  let projectsById: Record<string, any> = {};
  try {
    const supabase = createClient();
    const [a, au, pr, pj] = await Promise.all([
      supabase.from("cw_activity_logs").select("*").order("created_at", { ascending: false }).limit(500),
      supabase.from("cw_audit_logs").select("*").order("created_at", { ascending: false }).limit(500),
      supabase.from("cw_profiles").select("id, full_name, email"),
      supabase.from("cw_projects").select("id, title").limit(2000),
    ]);
    error = [a, au].find((r) => r.error)?.error?.message ?? null;
    activity = a.data ?? [];
    audit = au.data ?? [];
    profilesById = Object.fromEntries((pr.data ?? []).map((p: any) => [p.id, p]));
    projectsById = Object.fromEntries((pj.data ?? []).map((p: any) => [p.id, p]));
  } catch (e: any) {
    error = e?.message ?? "Could not load logs.";
  }

  return (
    <div>
      <PageTitle title="Work Logs" subtitle="Project activity and the admin audit trail (IST)." />
      <ErrorBanner message={error} />
      <LogsClient activity={activity} audit={audit} profilesById={profilesById} projectsById={projectsById} />
    </div>
  );
}
