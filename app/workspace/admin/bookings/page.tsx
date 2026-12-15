import { createClient } from "@/lib/supabase/server";
import { requireCwAdmin } from "@/lib/workspace/auth";
import { DEFAULT_SETTINGS } from "@/lib/workspace/types";
import { PageTitle } from "@/components/workspace/ui";
import BookingsClient from "./bookings-client";
import { ErrorBanner } from "../shared";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  const session = await requireCwAdmin();
  let error: string | null = null;
  let bookings: any[] = [];
  let clients: any[] = [];
  let categories: any[] = [];
  let projects: any[] = [];
  let durations: number[] = DEFAULT_SETTINGS.durations;
  let totalCapacity = 100;
  try {
    const supabase = createClient();
    const [b, cl, cat, pr, st, us] = await Promise.all([
      supabase
        .from("cw_bookings")
        .select("*, cw_categories(name), cw_projects(title,status), cw_profiles(full_name,email)")
        .order("starts_at", { ascending: false })
        .limit(1000),
      supabase.from("cw_profiles").select("id, email, full_name, role, suspended").order("full_name"),
      supabase.from("cw_categories").select("*").order("sort_order"),
      supabase.from("cw_projects").select("id, client_id, title, status").order("created_at", { ascending: false }),
      supabase.from("cw_settings").select("durations, default_duration").eq("id", 1).maybeSingle(),
      supabase.from("cw_usage_settings").select("total_capacity").eq("id", 1).maybeSingle(),
    ]);
    error = [b, cl, cat, pr].find((r) => r.error)?.error?.message ?? null;
    bookings = b.data ?? [];
    clients = (cl.data ?? []).filter((p: any) => p.role === "client");
    categories = cat.data ?? [];
    projects = pr.data ?? [];
    if (st.data?.durations?.length) durations = st.data.durations;
    if (us.data?.total_capacity > 0) totalCapacity = Number(us.data.total_capacity);
  } catch (e: any) {
    error = e?.message ?? "Could not load bookings.";
  }

  return (
    <div>
      <PageTitle title="All Bookings" subtitle="Every client session — create, reschedule, complete or cancel (IST)." />
      <ErrorBanner message={error} />
      <BookingsClient
        bookings={bookings}
        clients={clients}
        categories={categories}
        projects={projects}
        durations={durations}
        totalCapacity={totalCapacity}
        adminId={session.user?.id ?? null}
      />
    </div>
  );
}
