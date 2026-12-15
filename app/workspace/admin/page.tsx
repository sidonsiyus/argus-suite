import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { normalizeCapacity } from "@/lib/workspace/data";
import { addDaysKey, fmtDateTimeIST, istDateKey, weekdayOfKey } from "@/lib/workspace/format";
import { BOOKING_STATUS_LABELS, DEFAULT_CAPACITY } from "@/lib/workspace/types";
import {
  CapacityBar, Card, EmptyState, PageTitle, StatCard,
  btnPrimary, btnSecondary, inputCls, labelCls,
} from "@/components/workspace/ui";
import OverviewCharts, { type OverviewChartData } from "./overview-charts";
import { ErrorBanner, clientName } from "./shared";

export const dynamic = "force-dynamic";

function shortLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d))
  );
}

function monthLabel(dateKey: string): string {
  const [y, m] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, 1))
  );
}

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const from = typeof sp.from === "string" ? sp.from : "";
  const to = typeof sp.to === "string" ? sp.to : "";
  const category = typeof sp.category === "string" ? sp.category : "";
  const status = typeof sp.status === "string" ? sp.status : "";

  let error: string | null = null;
  let bookings: any[] = [];
  let projects: any[] = [];
  let profiles: any[] = [];
  let categories: any[] = [];
  let transactions: any[] = [];
  let activity: any[] = [];
  let capacity = DEFAULT_CAPACITY;

  try {
    const supabase = createClient();
    const [b, p, pr, c, cap, tx, act] = await Promise.all([
      supabase
        .from("cw_bookings")
        .select("*, cw_categories(name), cw_projects(title,status), cw_profiles(full_name,email)")
        .order("starts_at", { ascending: false })
        .limit(2000),
      supabase.from("cw_projects").select("id, client_id, category_id, title, status, created_at").limit(2000),
      supabase.from("cw_profiles").select("id, email, full_name, role, created_at").order("created_at", { ascending: false }),
      supabase.from("cw_categories").select("*").order("sort_order"),
      supabase.rpc("cw_public_capacity"),
      supabase.from("cw_usage_transactions").select("*").order("created_at", { ascending: true }).limit(500),
      supabase.from("cw_activity_logs").select("*").order("created_at", { ascending: false }).limit(80),
    ]);
    const firstError = [b, p, pr, c, tx, act].find((r) => r.error)?.error;
    if (firstError) error = firstError.message;
    bookings = b.data ?? [];
    projects = p.data ?? [];
    profiles = pr.data ?? [];
    categories = c.data ?? [];
    transactions = tx.data ?? [];
    activity = act.data ?? [];
    capacity = normalizeCapacity(cap.data);
  } catch (e: any) {
    error = e?.message ?? "Could not load admin data.";
  }

  const todayKey = istDateKey();
  const now = Date.now();
  const inRange = (iso: string) => {
    const key = istDateKey(new Date(iso));
    if (from && key < from) return false;
    if (to && key > to) return false;
    return true;
  };

  const filteredBookings = bookings.filter(
    (b) =>
      inRange(b.starts_at) &&
      (!category || b.category_id === category) &&
      (!status || b.status === status)
  );
  const filteredProjects = projects.filter(
    (p) => inRange(p.created_at) && (!category || p.category_id === category)
  );
  const clients = profiles.filter((p) => p.role === "client");
  const filteredClients = clients.filter((p) => inRange(p.created_at));

  const todaysBookings = filteredBookings.filter(
    (b) => istDateKey(new Date(b.starts_at)) === todayKey && b.status !== "cancelled"
  ).length;
  const upcoming = filteredBookings.filter(
    (b) => new Date(b.starts_at).getTime() > now && ["confirmed", "reschedule_requested", "cancel_requested"].includes(b.status)
  ).length;
  const activeProjects = filteredProjects.filter(
    (p) => !["completed", "cancelled"].includes(p.status)
  ).length;
  const completedProjects = filteredProjects.filter((p) => p.status === "completed").length;
  const pendingProjects = filteredProjects.filter((p) => p.status === "requested").length;
  const sessionHours =
    filteredBookings
      .filter((b) => b.status === "completed")
      .reduce((sum, b) => sum + (b.duration_minutes ?? 0), 0) / 60;

  // ---- chart series (from real rows only) ----
  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? "Other";
  const byCategoryMap = new Map<string, number>();
  const hoursMap = new Map<string, number>();
  for (const b of filteredBookings) {
    if (b.status === "cancelled") continue;
    const name = b.cw_categories?.name ?? catName(b.category_id);
    byCategoryMap.set(name, (byCategoryMap.get(name) ?? 0) + 1);
    if (b.status === "completed") {
      hoursMap.set(name, (hoursMap.get(name) ?? 0) + (b.duration_minutes ?? 0) / 60);
    }
  }

  const dailyEnd = to && to < todayKey ? to : todayKey;
  const dailyVolume = Array.from({ length: 14 }, (_, i) => {
    const key = addDaysKey(dailyEnd, i - 13);
    return {
      label: shortLabel(key),
      bookings: filteredBookings.filter(
        (b) => istDateKey(new Date(b.starts_at)) === key && b.status !== "cancelled"
      ).length,
    };
  });

  const weekStartKey = (key: string) => addDaysKey(key, -((weekdayOfKey(key) + 6) % 7));
  const weeklyActivity = Array.from({ length: 8 }, (_, i) => {
    const start = addDaysKey(weekStartKey(todayKey), (i - 7) * 7);
    const end = addDaysKey(start, 6);
    const rows = filteredBookings.filter((b) => {
      const k = istDateKey(new Date(b.starts_at));
      return k >= start && k <= end && b.status !== "cancelled";
    });
    return {
      label: shortLabel(start),
      bookings: rows.length,
      completed: rows.filter((b) => b.status === "completed").length,
    };
  });

  const monthlyActivity = Array.from({ length: 6 }, (_, i) => {
    const [y, m] = todayKey.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1 - (5 - i), 1));
    const prefix = dt.toISOString().slice(0, 7);
    const rows = filteredBookings.filter(
      (b) => istDateKey(new Date(b.starts_at)).startsWith(prefix) && b.status !== "cancelled"
    );
    return {
      label: monthLabel(`${prefix}-01`),
      bookings: rows.length,
      completed: rows.filter((b) => b.status === "completed").length,
    };
  });

  const usageTrend = transactions
    .filter((t) => inRange(t.created_at) && t.new_actual != null)
    .slice(-60)
    .map((t) => ({ label: shortLabel(istDateKey(new Date(t.created_at))), actual: Number(t.new_actual) }));

  const outcomeSplit = [
    { name: "Completed", value: filteredBookings.filter((b) => b.status === "completed").length },
    {
      name: "Pending / upcoming",
      value: filteredBookings.filter((b) =>
        ["confirmed", "reschedule_requested", "cancel_requested"].includes(b.status)
      ).length,
    },
    { name: "Cancelled", value: filteredBookings.filter((b) => b.status === "cancelled").length },
    { name: "No show", value: filteredBookings.filter((b) => b.status === "no_show").length },
  ].filter((r) => r.value > 0);

  const chartData: OverviewChartData = {
    byCategory: [...byCategoryMap.entries()].map(([name, bookings]) => ({ name, bookings })),
    dailyVolume,
    weeklyActivity,
    monthlyActivity,
    usageTrend,
    outcomeSplit,
    hoursByCategory: [...hoursMap.entries()].map(([name, hours]) => ({
      name,
      hours: Math.round(hours * 10) / 10,
    })),
  };

  // ---- activity feed: activity logs + new registrations ----
  const projectCategory = new Map(projects.map((p) => [p.id, p.category_id]));
  const feed = [
    ...activity
      .filter(
        (a) =>
          inRange(a.created_at) &&
          (!category || !a.project_id || projectCategory.get(a.project_id) === category)
      )
      .map((a) => ({
        id: `act-${a.id}`,
        at: a.created_at,
        title: a.description,
        meta: `${a.type.replace(/_/g, " ")} · ${a.visibility}`,
      })),
    ...clients
      .filter((p) => inRange(p.created_at) && !category && !status)
      .map((p) => ({
        id: `reg-${p.id}`,
        at: p.created_at,
        title: `New client registered: ${clientName(p)}`,
        meta: p.email,
      })),
  ]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 30);

  const pendingRequests = bookings.filter((b) =>
    ["reschedule_requested", "cancel_requested"].includes(b.status)
  );

  return (
    <div>
      <PageTitle
        title="Admin Overview"
        subtitle="Bookings, projects, clients and Claude usage at a glance (IST)."
        action={
          <Link href="/workspace/admin/bookings" className={btnPrimary}>
            Manage bookings
          </Link>
        }
      />
      <ErrorBanner message={error} />

      <Card className="mb-4">
        <form method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className={labelCls} htmlFor="from">From (IST)</label>
            <input id="from" name="from" type="date" defaultValue={from} className={inputCls} />
          </div>
          <div>
            <label className={labelCls} htmlFor="to">To (IST)</label>
            <input id="to" name="to" type="date" defaultValue={to} className={inputCls} />
          </div>
          <div>
            <label className={labelCls} htmlFor="category">Category</label>
            <select id="category" name="category" defaultValue={category} className={inputCls}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="status">Booking status</label>
            <select id="status" name="status" defaultValue={status} className={inputCls}>
              <option value="">All statuses</option>
              {Object.entries(BOOKING_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className={btnPrimary}>Apply filters</button>
            <Link href="/workspace/admin" className={btnSecondary}>Reset</Link>
          </div>
        </form>
      </Card>

      {pendingRequests.length > 0 ? (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {pendingRequests.length} client request{pendingRequests.length === 1 ? "" : "s"} waiting
          (reschedule / cancellation).{" "}
          <Link href="/workspace/admin/bookings" className="font-semibold underline">
            Review in All Bookings
          </Link>
        </div>
      ) : null}

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Today's bookings" value={todaysBookings} hint={shortLabel(todayKey) + " IST"} />
        <StatCard label="Upcoming bookings" value={upcoming} />
        <StatCard label="Total clients" value={filteredClients.length} hint={from || to ? "Registered in range" : undefined} />
        <StatCard label="Active projects" value={activeProjects} />
        <StatCard label="Completed projects" value={completedProjects} />
        <StatCard label="Pending projects" value={pendingProjects} hint="Status: requested" />
        <StatCard label="Total session hours" value={Math.round(sessionHours * 10) / 10} hint="Completed sessions" />
        <StatCard
          label="Capacity remaining"
          value={`${capacity.available_capacity} / ${capacity.total_capacity}`}
          hint={capacity.unit_label}
        />
      </div>

      <Card className="mb-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-bold text-aviation-950">Claude usage capacity</h2>
          <Link href="/workspace/admin/usage" className="text-xs font-semibold text-aviation-700 underline">
            Manage usage
          </Link>
        </div>
        <CapacityBar capacity={capacity} />
      </Card>

      <OverviewCharts data={chartData} />

      <Card className="mt-4">
        <h2 className="mb-3 text-sm font-bold text-aviation-950">Recent activity</h2>
        {feed.length === 0 ? (
          <EmptyState title="No activity yet" hint="Registrations, bookings and project updates will appear here." />
        ) : (
          <ul className="divide-y divide-surface-border/70">
            {feed.map((item) => (
              <li key={item.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm text-ink">{item.title}</p>
                  <p className="text-xs capitalize text-ink-muted">{item.meta}</p>
                </div>
                <span className="whitespace-nowrap text-xs text-ink-muted">{fmtDateTimeIST(item.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
