// Argus Workspace — admin reports CSV export.
// GET /api/workspace/reports?from=yyyy-mm-dd&to=yyyy-mm-dd&category=<id>&client=<id>
// Dates are IST calendar days. Admin-only: verified against cw_profiles.
// ?format=print redirects to the print-friendly reports page instead.
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { addDaysKey, fmtDateTimeIST, istDateKey, istWallToUtc } from "@/lib/workspace/format";

export const dynamic = "force-dynamic";

function csvCell(value: unknown): string {
  const s = value == null ? "" : String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  const category = url.searchParams.get("category") ?? "";
  const client = url.searchParams.get("client") ?? "";
  const format = url.searchParams.get("format") ?? "csv";

  if (format === "print") {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (category) params.set("category", category);
    if (client) params.set("client", client);
    return NextResponse.redirect(new URL(`/workspace/admin/reports?${params.toString()}`, url.origin));
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Argus Workspace is not connected to its database yet." }, { status: 503 });
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const { data: profile } = await supabase
    .from("cw_profiles")
    .select("role, suspended")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile || profile.role !== "admin" || profile.suspended) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const todayKey = istDateKey();
  const fromKey = /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : addDaysKey(todayKey, -29);
  const toKey = /^\d{4}-\d{2}-\d{2}$/.test(to) ? to : todayKey;
  const fromUtc = istWallToUtc(fromKey, "00:00").toISOString();
  const toUtc = istWallToUtc(addDaysKey(toKey, 1), "00:00").toISOString();

  let query = supabase
    .from("cw_bookings")
    .select(
      "booking_code, starts_at, ends_at, duration_minutes, status, estimated_usage, actual_usage, requirements, cancel_reason, created_at, cw_categories(name), cw_projects(title,status), cw_profiles(full_name,email)"
    )
    .gte("starts_at", fromUtc)
    .lt("starts_at", toUtc)
    .order("starts_at", { ascending: true })
    .limit(5000);
  if (category) query = query.eq("category_id", category);
  if (client) query = query.eq("client_id", client);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const header = [
    "Booking code", "Client name", "Client email", "Project", "Project status", "Category",
    "Starts (IST)", "Ends (IST)", "Duration (minutes)", "Status",
    "Estimated usage", "Actual usage", "Requirements", "Cancel reason", "Booked on (IST)",
  ];
  const lines = [header.map(csvCell).join(",")];
  for (const b of (data ?? []) as any[]) {
    lines.push(
      [
        b.booking_code,
        b.cw_profiles?.full_name ?? "",
        b.cw_profiles?.email ?? "",
        b.cw_projects?.title ?? "",
        b.cw_projects?.status ?? "",
        b.cw_categories?.name ?? "",
        fmtDateTimeIST(b.starts_at),
        fmtDateTimeIST(b.ends_at),
        b.duration_minutes,
        b.status,
        b.estimated_usage,
        b.actual_usage ?? "",
        b.requirements ?? "",
        b.cancel_reason ?? "",
        fmtDateTimeIST(b.created_at),
      ]
        .map(csvCell)
        .join(",")
    );
  }

  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="argus-workspace-report-${fromKey}-to-${toKey}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
