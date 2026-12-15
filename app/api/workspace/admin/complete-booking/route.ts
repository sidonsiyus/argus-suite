// Argus Workspace — admin completes a session.
// POST { booking_id, actual_usage, actual_duration_minutes? }
// Verifies the admin session server-side, completes the booking via the
// cw_complete_booking RPC (reconciles the reservation into overall actual
// usage), then emails the guest/client a completion summary including the
// usage consumed for this session as % of the weekly allowance.
// Email failure never fails the completion — the response says honestly
// whether the email was sent.
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCwSession } from "@/lib/workspace/auth";
import { mailConfigured, sendReply } from "@/lib/hostinger-mail";
import { fmtDateTimeIST, usagePct } from "@/lib/workspace/format";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ADMIN_EMAIL = "sgsjawah@gmail.com";

const bodySchema = z.object({
  booking_id: z.string().uuid(),
  // Stored usage units (total capacity = 100% of weekly allowance);
  // the admin UI converts the percent it collects before sending.
  actual_usage: z.number().min(0).max(100000),
  actual_duration_minutes: z.number().int().min(0).max(100000).optional().nullable(),
});

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Argus Workspace is not connected to its database yet." },
      { status: 503 }
    );
  }

  const session = await getCwSession();
  if (!session.user || !session.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please check the completion details." },
      { status: 400 }
    );
  }
  const body = parsed.data;

  const supabase = createClient();
  const { data, error } = await supabase.rpc("cw_complete_booking", {
    p_booking_id: body.booking_id,
    p_actual_usage: body.actual_usage,
    p_actual_duration_minutes: body.actual_duration_minutes ?? null,
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  const result = (Array.isArray(data) ? data[0] : data) as any;

  // Booking + guest/client details for the completion email.
  let emailSent = false;
  let emailTo: string | null = null;
  try {
    const [{ data: booking }, { data: usage }] = await Promise.all([
      supabase
        .from("cw_bookings")
        .select("*, cw_categories(name), cw_projects(title), cw_profiles(full_name,email)")
        .eq("id", body.booking_id)
        .maybeSingle(),
      supabase.from("cw_usage_settings").select("total_capacity").eq("id", 1).maybeSingle(),
    ]);
    emailTo = booking?.cw_profiles?.email ?? null;
    if (booking && emailTo && mailConfigured()) {
      const total = Number(usage?.total_capacity) > 0 ? Number(usage.total_capacity) : 100;
      const actualPct = usagePct(Number(booking.actual_usage ?? body.actual_usage), total);
      const estimatedPct =
        booking.estimated_usage != null ? usagePct(Number(booking.estimated_usage), total) : null;
      const title = booking.cw_projects?.title || "Your session";
      const category = booking.cw_categories?.name || "Session";
      const name = booking.cw_profiles?.full_name || "there";
      const duration = body.actual_duration_minutes ?? booking.duration_minutes;
      await sendReply({
        to: emailTo, cc: undefined, html: undefined, uid: undefined, attachments: undefined,
        subject: `Session completed — ${title} · Workspace`,
        text: [
          `Hi ${name},`,
          "",
          "Your Workspace session is complete. Thank you!",
          "",
          `Work: ${title} (${category})`,
          `When: ${fmtDateTimeIST(booking.starts_at)}`,
          `Duration: ${duration} minutes`,
          `Booking code: ${booking.booking_code}`,
          "",
          `Usage consumed for this session: ${actualPct} of the weekly allowance` +
            (estimatedPct && estimatedPct !== actualPct ? ` (estimated ${estimatedPct})` : "") +
            ".",
          "",
          `Questions? Reply to this email or contact ${ADMIN_EMAIL}.`,
          "",
          "— Workspace",
        ].join("\n"),
      });
      emailSent = true;
    } else if (!mailConfigured()) {
      console.error("completion email skipped: HOSTINGER_MAIL_TOKEN not configured", body.booking_id);
    }
  } catch (e: any) {
    console.error("completion email failed", body.booking_id, e?.message || e);
  }

  return NextResponse.json({
    ok: true,
    booking_code: result?.booking_code ?? null,
    status: "completed",
    actual_usage: body.actual_usage,
    total_actual_usage: result?.total_actual_usage ?? null,
    email_sent: emailSent,
    email_to: emailTo,
  });
}
