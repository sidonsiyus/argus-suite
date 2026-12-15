import { createClient } from "@/lib/supabase/server";
import { normalizeCapacity } from "@/lib/workspace/data";
import { DEFAULT_CAPACITY } from "@/lib/workspace/types";
import { PageTitle } from "@/components/workspace/ui";
import UsageClient from "./usage-client";
import { ErrorBanner } from "../shared";

export const dynamic = "force-dynamic";

export default async function AdminUsagePage() {
  let error: string | null = null;
  let capacity = DEFAULT_CAPACITY;
  let usageSettings: any = null;
  let transactions: any[] = [];
  let reservations: any[] = [];
  let bookingsById: Record<string, any> = {};
  let profilesById: Record<string, any> = {};
  try {
    const supabase = createClient();
    const [cap, settings, tx, res, bk, pr] = await Promise.all([
      supabase.rpc("cw_public_capacity"),
      supabase.from("cw_usage_settings").select("*").eq("id", 1).maybeSingle(),
      supabase.from("cw_usage_transactions").select("*").order("created_at", { ascending: false }).limit(300),
      supabase.from("cw_usage_reservations").select("*").eq("status", "active").order("created_at", { ascending: false }),
      supabase
        .from("cw_bookings")
        .select("id, booking_code, client_id, starts_at, status, estimated_usage, cw_profiles(full_name,email)")
        .order("starts_at", { ascending: false })
        .limit(1000),
      supabase.from("cw_profiles").select("id, full_name, email"),
    ]);
    error = [settings, tx, res].find((r) => r.error)?.error?.message ?? null;
    capacity = normalizeCapacity(cap.data);
    usageSettings = settings.data ?? null;
    transactions = tx.data ?? [];
    reservations = res.data ?? [];
    bookingsById = Object.fromEntries((bk.data ?? []).map((b: any) => [b.id, b]));
    profilesById = Object.fromEntries((pr.data ?? []).map((p: any) => [p.id, p]));
  } catch (e: any) {
    error = e?.message ?? "Could not load usage data.";
  }

  return (
    <div>
      <PageTitle
        title="Claude Usage"
        subtitle="Admin-controlled capacity tracker for booked work sessions."
      />
      <ErrorBanner message={error} />
      <UsageClient
        capacity={capacity}
        usageSettings={usageSettings}
        transactions={transactions}
        reservations={reservations}
        bookingsById={bookingsById}
        profilesById={profilesById}
      />
    </div>
  );
}
