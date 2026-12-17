// Instructor console username login (Sid, 2026-12-17): username + password,
// no email field. Verifies against the scrypt hash in INSTRUCTOR_LOGIN_HASH,
// rate-limits per IP, then mints a one-time Supabase magic-link token for the
// instructor account so the browser gets the real Supabase session (RLS and
// is_faculty() unchanged). Also sets a signed httpOnly session cookie.
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  INSTRUCTOR_EMAIL, SESSION_COOKIE,
  verifyInstructorCredentials, makeSessionCookieValue, sessionCookieOptions,
} from "@/lib/instructor-login";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Per-instance rate limit: 5 failures per IP -> 15 min lockout, with delay.
// (Serverless instances don't share memory; this still blunts brute force,
// and the Supabase session itself remains the real data gate.)
const attempts = new Map();
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;

function clientIp(request) {
  const fwd = request.headers.get("x-forwarded-for") || "";
  return fwd.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown";
}

export async function POST(request) {
  const ip = clientIp(request);
  const now = Date.now();
  const rec = attempts.get(ip);
  if (rec && rec.lockUntil > now) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(Math.ceil((rec.lockUntil - now) / 1000)) } },
    );
  }

  let body;
  try { body = await request.json(); } catch { body = {}; }
  const { username, password } = body || {};

  if (!verifyInstructorCredentials(username, password)) {
    const fails = (rec?.fails || 0) + 1;
    attempts.set(ip, { fails, lockUntil: fails >= MAX_FAILS ? now + LOCK_MS : 0 });
    await new Promise((r) => setTimeout(r, Math.min(400 * fails, 2000)));
    return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
  }
  attempts.delete(ip);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) {
    return NextResponse.json({ error: "Login is not configured on the server." }, { status: 503 });
  }
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: INSTRUCTOR_EMAIL });
  const tokenHash = data?.properties?.hashed_token;
  if (error || !tokenHash) {
    return NextResponse.json({ error: "Could not start a session. Try again." }, { status: 502 });
  }

  const res = NextResponse.json({ ok: true, tokenHash });
  res.cookies.set(SESSION_COOKIE, makeSessionCookieValue(), sessionCookieOptions());
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", sessionCookieOptions(0));
  return res;
}
