// Aerospace Propulsion — student activity tracking intake.
// POST { name, regNo, section?, events: [{type, session_id?, score?,
//        total?, duration_sec?, detail?}] }
// Students have no accounts; identity is name + register number from the
// device. This route validates (allowlist, session pattern, size caps),
// rate-limits per IP and per register number, then stores via the
// prop_track() SECURITY DEFINER RPC, which re-validates everything in SQL.
// Direct table access is denied by RLS; no service-role key is used.
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const EVENT_TYPES = new Set([
  "identify",
  "session_open",
  "heartbeat",
  "session_complete",
  "quiz",
  "exam",
  "tutor_question",
  "lab_open",
  "pdf_download",
]);
const SESSION_RE = /^[1-5]\.(1[0-2]|[1-9])$/;
const REG_RE = /^[A-Z0-9][A-Z0-9/_-]{2,31}$/;
const SESSION_SCOPED = new Set([
  "session_open",
  "heartbeat",
  "session_complete",
  "quiz",
]);
const MAX_BODY_BYTES = 32 * 1024;
const MAX_EVENTS = 20;

/* Basic in-memory rate limiting (per server instance): generous for a
   whole class behind one campus NAT, tight enough to stop flooding.
   The RPC adds a per-student hourly cap in SQL as the hard backstop. */
const buckets = new Map<string, { count: number; resetAt: number }>();
function rateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now >= b.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) if (now >= v.resetAt) buckets.delete(k);
    }
    return false;
  }
  b.count += 1;
  return b.count > limit;
}

function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) return bad("Tracking is not configured.", 503);

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  if (rateLimited(`ip:${ip}`, 300, 60_000)) return bad("Too many requests.", 429);

  let raw: any;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return bad("Payload too large.", 413);
    raw = JSON.parse(text);
  } catch {
    return bad("Invalid request.");
  }
  if (!raw || typeof raw !== "object") return bad("Invalid request.");

  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const regNo =
    typeof raw.regNo === "string" ? raw.regNo.trim().toUpperCase() : "";
  const section = typeof raw.section === "string" ? raw.section.trim() : "";
  if (name.length < 1 || name.length > 80) return bad("Invalid name.");
  if (!REG_RE.test(regNo)) return bad("Invalid register number.");
  if (section.length > 40) return bad("Invalid section.");
  if (rateLimited(`reg:${regNo}`, 120, 60_000)) return bad("Too many requests.", 429);

  if (!Array.isArray(raw.events) || raw.events.length < 1 || raw.events.length > MAX_EVENTS) {
    return bad("Invalid events.");
  }
  const events: any[] = [];
  for (const ev of raw.events) {
    if (!ev || typeof ev !== "object") return bad("Invalid event.");
    const type = typeof ev.type === "string" ? ev.type : "";
    if (!EVENT_TYPES.has(type)) return bad("Unknown event type.");
    const sessionId =
      typeof ev.session_id === "string" && ev.session_id.trim()
        ? ev.session_id.trim()
        : null;
    if (sessionId !== null && !SESSION_RE.test(sessionId)) {
      return bad("Invalid session.");
    }
    if (SESSION_SCOPED.has(type) && sessionId === null) {
      return bad("Session required for this event.");
    }
    const num = (v: any, max: number) => {
      if (v == null) return null;
      if (typeof v !== "number" || !Number.isFinite(v)) return undefined;
      const n = Math.round(v);
      return n < 0 || n > max ? undefined : n;
    };
    const score = num(ev.score, 500);
    const total = num(ev.total, 500);
    const duration = num(ev.duration_sec, 300);
    if (score === undefined || total === undefined || duration === undefined) {
      return bad("Invalid score/duration.");
    }
    if (score !== null && total !== null && score > total) {
      return bad("Invalid score.");
    }
    const detail =
      typeof ev.detail === "string" && ev.detail.trim()
        ? ev.detail.trim().slice(0, 1000)
        : null;
    events.push({
      type,
      session_id: sessionId,
      score,
      total,
      duration_sec: duration,
      detail,
    });
  }

  // Anonymous client: prop_track is the only door (SECURITY DEFINER,
  // validates in SQL); the tables themselves deny anon/authenticated.
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
  const { data, error } = await supabase.rpc("prop_track", {
    p_reg_no: regNo,
    p_name: name,
    p_section: section,
    p_events: events,
  });
  if (error) {
    const status = /rate limited/i.test(error.message) ? 429 : 400;
    return bad("Could not record activity.", status);
  }
  return NextResponse.json({ ok: true, recorded: data ?? events.length });
}
