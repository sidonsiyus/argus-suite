// Argus Workspace — guest booking (no client login).
// POST { name, email, phone?, category_id, title, description?, starts_at,
//        duration_minutes }
// Creates the booking via the cw_create_guest_booking RPC (atomic slot +
// capacity reservation), then emails the guest a confirmation with a
// private manage link and notifies the admin. Email failure never fails
// the booking — the response says honestly whether the email was sent.
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { checkTrackingRateLimitPersistent, getClientIp } from "@/lib/security/rate-limit";
import { mailConfigured, sendReply } from "@/lib/hostinger-mail";
import { fmtDateTimeIST } from "@/lib/workspace/format";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ADMIN_EMAIL = "sgsjawah@gmail.com";

const bodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z.string().trim().max(32).optional().nullable(),
  category_id: z.string().uuid(),
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(5000).optional().nullable(),
  starts_at: z.string().datetime({ offset: true }),
  duration_minutes: z.number().int().positive().max(480),
});

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Argus Workspace is not connected to its database yet." },
      { status: 503 }
    );
  }

  const clientIp = getClientIp(request.headers);
  const rate = await checkTrackingRateLimitPersistent(`guest-booking:${clientIp}`, false);
  if (!rate.success) {
    return NextResponse.json(
      { error: rate.error || "Too many booking attempts. Please try again later." },
      { status: 429 }
    );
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
      { error: parsed.error.issues[0]?.message || "Please check the booking details." },
      { status: 400 }
    );
  }
  const body = parsed.data;

  const supabase = createClient();
  const { data, error } = await supabase.rpc("cw_create_guest_booking", {
    p_name: body.name,
    p_email: body.email,
    p_phone: body.phone || null,
    p_category_id: body.category_id,
    p_title: body.title,
    p_description: body.description || null,
    p_starts_at: body.starts_at,
    p_duration_minutes: body.duration_minutes,
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  const row = (Array.isArray(data) ? data[0] : data) as any;
  if (!row?.booking_code || !row?.manage_token) {
    return NextResponse.json(
      { error: "Booking could not be completed. Please try again." },
      { status: 502 }
    );
  }

  const origin = new URL(request.url).origin;
  const manageUrl = `${origin}/workspace/booking/${row.booking_code}?token=${row.manage_token}`;
  const when = fmtDateTimeIST(row.starts_at);
  const category = row.category_name || "Session";

  let emailSent = false;
  if (mailConfigured()) {
    try {
      await sendReply({
        to: body.email, cc: undefined, html: undefined, uid: undefined, attachments: undefined,
        subject: `Booking confirmed — ${when} · Argus Workspace`,
        text: [
          `Hi ${body.name},`,
          "",
          "Your Argus Workspace session is confirmed.",
          "",
          `Work: ${body.title} (${category})`,
          `When: ${when}`,
          `Duration: ${row.duration_minutes} minutes`,
          `Booking code: ${row.booking_code}`,
          "",
          "View or cancel your booking here (keep this link private):",
          manageUrl,
          "",
          `Questions? Reply to this email or contact ${ADMIN_EMAIL}.`,
          "",
          "— Argus Workspace",
        ].join("\n"),
      });
      emailSent = true;
    } catch (e: any) {
      console.error("guest booking confirmation email failed", row.booking_code, e?.message || e);
    }
    try {
      await sendReply({
        to: ADMIN_EMAIL, cc: undefined, html: undefined, uid: undefined, attachments: undefined,
        subject: `New guest booking ${row.booking_code} — ${when}`,
        text: [
          `Guest: ${body.name} <${body.email}>${body.phone ? ` · ${body.phone}` : ""}`,
          `Work: ${body.title} (${category})`,
          body.description ? `Details: ${body.description}` : null,
          `When: ${when} (${row.duration_minutes} minutes)`,
          `Booking code: ${row.booking_code}`,
          "",
          `Manage in admin: ${origin}/workspace/admin/bookings`,
        ]
          .filter(Boolean)
          .join("\n"),
      });
    } catch (e: any) {
      console.error("guest booking admin email failed", row.booking_code, e?.message || e);
    }
  } else {
    console.error("guest booking email skipped: HOSTINGER_MAIL_TOKEN not configured", row.booking_code);
  }

  return NextResponse.json({
    ok: true,
    booking_code: row.booking_code,
    email_sent: emailSent,
    manage_url: manageUrl,
    starts_at: row.starts_at,
    duration_minutes: row.duration_minutes,
    category_name: category,
    estimated_usage: row.estimated_usage,
    available_after: row.available_after,
  });
}
