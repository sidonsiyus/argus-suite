import { createClient } from "@/lib/supabase/server";
import { requireCwAdmin } from "@/lib/workspace/auth";
import { PageTitle } from "@/components/workspace/ui";
import ClientsClient from "./clients-client";
import { ErrorBanner } from "../shared";

export const dynamic = "force-dynamic";

export default async function AdminClientsPage() {
  const session = await requireCwAdmin();
  let error: string | null = null;
  let profiles: any[] = [];
  let bookingCounts: Record<string, number> = {};
  let projectCounts: Record<string, number> = {};
  try {
    const supabase = createClient();
    const [pr, bk, pj] = await Promise.all([
      supabase.from("cw_profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("cw_bookings").select("client_id").limit(5000),
      supabase.from("cw_projects").select("client_id").limit(5000),
    ]);
    error = [pr, bk, pj].find((r) => r.error)?.error?.message ?? null;
    profiles = pr.data ?? [];
    for (const r of bk.data ?? []) bookingCounts[r.client_id] = (bookingCounts[r.client_id] ?? 0) + 1;
    for (const r of pj.data ?? []) projectCounts[r.client_id] = (projectCounts[r.client_id] ?? 0) + 1;
  } catch (e: any) {
    error = e?.message ?? "Could not load clients.";
  }

  return (
    <div>
      <PageTitle title="Clients" subtitle="Guests who booked (name + email, no login) and the admin account." />
      <ErrorBanner message={error} />
      <ClientsClient
        profiles={profiles}
        bookingCounts={bookingCounts}
        projectCounts={projectCounts}
        currentUserId={session.user?.id ?? null}
      />
    </div>
  );
}
