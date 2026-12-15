import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { addDaysKey, istDateKey, istWallToUtc, weekdayOfKey } from "@/lib/workspace/format";
import {
  Card, EmptyState, PageTitle, StatCard,
  btnPrimary, btnSecondary, inputCls, labelCls,
} from "@/components/workspace/ui";
import ReportsActions from "./reports-actions";
import { ErrorBanner, clientName, rowCls, tableCls, tableWrapCls, tdCls, thCls, theadCls } from "../shared";

export const dynamic = "force-dynamic";

interface Bucket {
  label: string;
  bookings: number;
  completed: number;
  cancelled: number;
  pending: number;
  hours: number;
  estUsage: number;
  actualUsage: number;
}

function bucketize(bookings: any[], keyOf: (b: any) => string, labelOf: (key: string) => string): Bucket[] {
  const map = new Map<string, Bucket>();
  for (const b of bookings) {
    const key = keyOf(b);
    const row =
      map.get(key) ??
      { label: labelOf(key), bookings: 0, completed: 0, cancelled: 0, pending: 0, hours: 0, estUsage: 0, actualUsage: 0 };
    row.bookings += 1;
    if (b.status === "completed") {
      row.completed += 1;
      row.hours += (b.duration_minutes ?? 0) / 60;
    } else if (b.status === "cancelled") row.cancelled += 1;
    else if (["confirmed", "reschedule_requested", "cancel_requested"].includes(b.status)) row.pending += 1;
    if (b.status !== "cancelled") row.estUsage += Number(b.estimated_usage ?? 0);
    row.actualUsage += Number(b.actual_usage ?? 0);
    map.set(key, row);
  }
  return [...map.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([, row]) => ({ ...row, hours: Math.round(row.hours * 10) / 10 }));
}

function ReportTable({ title, firstCol, rows }: { title: string; firstCol: string; rows: Bucket[] }) {
  return (
    <div className="mb-4">
      <h2 className="mb-2 text-sm font-semibold text-aviation-950">{title}</h2>
      {rows.length === 0 ? (
        <EmptyState title="No bookings in this range" hint="Widen the date range or clear the filters." />
      ) : (
        <div className={tableWrapCls}>
          <table className={tableCls}>
            <thead className={theadCls}>
              <tr>
                <th className={thCls}>{firstCol}</th>
                <th className={thCls}>Bookings</th>
                <th className={thCls}>Completed</th>
                <th className={thCls}>Pending</th>
                <th className={thCls}>Cancelled</th>
                <th className={thCls}>Session hours</th>
                <th className={thCls}>Est. usage</th>
                <th className={thCls}>Actual usage</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className={rowCls}>
                  <td className={`${tdCls} font-medium`}>{r.label}</td>
                  <td className={tdCls}>{r.bookings}</td>
                  <td className={tdCls}>{r.completed}</td>
                  <td className={tdCls}>{r.pending}</td>
                  <td className={tdCls}>{r.cancelled}</td>
                  <td className={tdCls}>{r.hours}</td>
                  <td className={tdCls}>{r.estUsage}</td>
                  <td className={tdCls}>{r.actualUsage}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const todayKey = istDateKey();
  const from = typeof sp.from === "string" && sp.from ? sp.from : addDaysKey(todayKey, -29);
  const to = typeof sp.to === "string" && sp.to ? sp.to : todayKey;
  const category = typeof sp.category === "string" ? sp.category : "";
  const client = typeof sp.client === "string" ? sp.client : "";

  let error: string | null = null;
  let bookings: any[] = [];
  let categories: any[] = [];
  let clients: any[] = [];
  try {
    const supabase = createClient();
    let query = supabase
      .from("cw_bookings")
      .select("*, cw_categories(name), cw_projects(title,status), cw_profiles(full_name,email)")
      .gte("starts_at", istWallToUtc(from, "00:00").toISOString())
      .lt("starts_at", istWallToUtc(addDaysKey(to, 1), "00:00").toISOString())
      .order("starts_at")
      .limit(5000);
    if (category) query = query.eq("category_id", category);
    if (client) query = query.eq("client_id", client);
    const [b, cat, cl] = await Promise.all([
      query,
      supabase.from("cw_categories").select("id, name").order("sort_order"),
      supabase.from("cw_profiles").select("id, full_name, email, role").eq("role", "client").order("full_name"),
    ]);
    error = [b, cat, cl].find((r) => r.error)?.error?.message ?? null;
    bookings = b.data ?? [];
    categories = cat.data ?? [];
    clients = cl.data ?? [];
  } catch (e: any) {
    error = e?.message ?? "Could not load report data.";
  }

  const completed = bookings.filter((b) => b.status === "completed");
  const cancelled = bookings.filter((b) => b.status === "cancelled");
  const pending = bookings.filter((b) =>
    ["confirmed", "reschedule_requested", "cancel_requested"].includes(b.status)
  );
  const sessionHours = Math.round((completed.reduce((s, b) => s + (b.duration_minutes ?? 0), 0) / 60) * 10) / 10;
  const estUsage = bookings.filter((b) => b.status !== "cancelled").reduce((s, b) => s + Number(b.estimated_usage ?? 0), 0);
  const actualUsage = bookings.reduce((s, b) => s + Number(b.actual_usage ?? 0), 0);
  const completionRate = bookings.length ? Math.round((completed.length / bookings.length) * 100) : 0;

  const dayLabel = (key: string) => {
    const [y, m, d] = key.split("-").map(Number);
    return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
      new Date(Date.UTC(y, m - 1, d))
    );
  };
  const daily = bucketize(bookings, (b) => istDateKey(new Date(b.starts_at)), dayLabel);
  const weekly = bucketize(
    bookings,
    (b) => {
      const key = istDateKey(new Date(b.starts_at));
      return addDaysKey(key, -((weekdayOfKey(key) + 6) % 7));
    },
    (key) => `Week of ${dayLabel(key)}`
  );
  const monthly = bucketize(
    bookings,
    (b) => istDateKey(new Date(b.starts_at)).slice(0, 7),
    (key) => {
      const [y, m] = key.split("-").map(Number);
      return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
    }
  );
  const clientNames = new Map(bookings.map((b) => [b.client_id, `${clientName(b.cw_profiles)} (${b.cw_profiles?.email ?? ""})`]));
  const byClientRows = bucketize(bookings, (b) => b.client_id, (id) => clientNames.get(id) ?? id)
    .sort((a, b) => b.bookings - a.bookings);
  const byCategoryRows = bucketize(
    bookings,
    (b) => b.category_id,
    (id) => bookings.find((b) => b.category_id === id)?.cw_categories?.name ?? "Other"
  ).sort((a, b) => b.bookings - a.bookings);

  const csvParams = new URLSearchParams({ from, to });
  if (category) csvParams.set("category", category);
  if (client) csvParams.set("client", client);
  const csvHref = `/api/workspace/reports?${csvParams.toString()}`;

  return (
    <div>
      {/* Print-friendly: hide portal chrome when printing / saving as PDF */}
      <style>{`@media print { header, footer, aside { display: none !important; } body { background: #fff; } }`}</style>
      <PageTitle
        title="Reports"
        subtitle={`Bookings from ${from} to ${to} (IST). Export the raw rows as CSV or print this summary.`}
        action={<ReportsActions csvHref={csvHref} />}
      />
      <ErrorBanner message={error} />

      <Card className="mb-4 print:hidden">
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
            <label className={labelCls} htmlFor="client">Client</label>
            <select id="client" name="client" defaultValue={client} className={inputCls}>
              <option value="">All clients</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{clientName(c)}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className={btnPrimary}>Run report</button>
            <Link href="/workspace/admin/reports" className={btnSecondary}>Reset</Link>
          </div>
        </form>
      </Card>

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Total bookings" value={bookings.length} />
        <StatCard label="Completed" value={completed.length} hint={`${completionRate}% completion rate`} />
        <StatCard label="Pending / upcoming" value={pending.length} />
        <StatCard label="Cancellations" value={cancelled.length} />
        <StatCard label="Session hours" value={sessionHours} hint="Completed sessions" />
        <StatCard label="Estimated usage" value={estUsage} hint="Units, excl. cancelled" />
        <StatCard label="Actual usage" value={actualUsage} hint="Units recorded" />
        <StatCard label="Clients in range" value={new Set(bookings.map((b) => b.client_id)).size} />
      </div>

      <ReportTable title="Daily bookings" firstCol="Day (IST)" rows={daily} />
      <ReportTable title="Weekly bookings" firstCol="Week (Mon–Sun, IST)" rows={weekly} />
      <ReportTable title="Monthly bookings" firstCol="Month (IST)" rows={monthly} />
      <ReportTable title="Client-wise summary" firstCol="Client" rows={byClientRows} />
      <ReportTable title="Category-wise summary" firstCol="Category" rows={byCategoryRows} />
    </div>
  );
}
