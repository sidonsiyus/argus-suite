// Aerospace Propulsion — student activity tracking intake.
// Identified: POST { name, regNo, section?, events: [{type, session_id?,
//        score?, total?, duration_sec?, detail?}] }
// Anonymous:  POST { anonymous: true, events: [{type, session_id?,
//        detail?}] } — aggregate usage counts only, for students who
//        haven't identified yet. No name/register number is accepted or
//        stored on this path; tutor text and exam scores are stripped.
// Students have no accounts; identity is name + register number from the
// device. This route validates (allowlist, session pattern, size caps),
// rate-limits per IP and per register number, then stores via the
// prop_track() / prop_track_anon() SECURITY DEFINER RPCs, which
// re-validate everything in SQL. Direct table access is denied by RLS;
// no service-role key is used. IPs are used only for in-memory rate
// limiting and are never stored.
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const EVENT_TYPES = new Set([
  "identify",
  "overview_view",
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
/* Anonymous aggregate counts only — mirrors prop_track_anon() in SQL. */
const ANON_EVENT_TYPES = new Set([
  "overview_view",
  "session_open",
  "tutor_question",
  "pdf_download",
  "exam",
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

/* Anonymous client: the SECURITY DEFINER RPCs are the only doors. */
function anonClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}

/* Validate + strip an anonymous batch. Returns null on any invalid
 * event. Scores, durations and detail text never survive — except the
 * PDF file name, which is identical for every student. */
function parseAnonEvents(raw: any): any[] | null {
  if (!Array.isArray(raw.events) || raw.events.length < 1 || raw.events.length > MAX_EVENTS) {
    return null;
  }
  const events: any[] = [];
  for (const ev of raw.events) {
    if (!ev || typeof ev !== "object") return null;
    const type = typeof ev.type === "string" ? ev.type : "";
    if (!ANON_EVENT_TYPES.has(type)) return null;
    const sessionId =
      typeof ev.session_id === "string" && ev.session_id.trim()
        ? ev.session_id.trim()
        : null;
    if (sessionId !== null && !SESSION_RE.test(sessionId)) return null;
    if (type === "session_open" && sessionId === null) return null;
    const detail =
      type === "pdf_download" && typeof ev.detail === "string" && ev.detail.trim()
        ? ev.detail.trim().slice(0, 200)
        : null;
    events.push({ type, session_id: sessionId, detail });
  }
  return events;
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

  /* Anonymous aggregate usage (student hasn't identified): counts only,
     no identity accepted or stored. Tighter per-IP limit than identified
     traffic; the RPC adds a global hourly cap as the hard backstop. */
  if (raw.anonymous === true) {
    if (rateLimited(`anon-ip:${ip}`, 120, 60_000)) return bad("Too many requests.", 429);
    const anonEvents = parseAnonEvents(raw);
    if (!anonEvents) return bad("Invalid events.");
    const { data, error } = await anonClient().rpc("prop_track_anon", {
      p_events: anonEvents,
    });
    if (error) {
      const status = /rate limited/i.test(error.message) ? 429 : 400;
      return bad("Could not record activity.", status);
    }
    return NextResponse.json({ ok: true, recorded: data ?? anonEvents.length });
  }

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

  const { data, error } = await anonClient().rpc("prop_track", {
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
