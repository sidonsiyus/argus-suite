// Server-only instructor username-login helpers.
// Sid chose username-only login for the instructor console (2026-12-17).
// The password is never stored or shipped: only a scrypt hash lives in the
// INSTRUCTOR_LOGIN_HASH server env var. On success the login route mints a
// one-time Supabase magic-link token for the instructor account, so the
// browser establishes the real Supabase session and RLS/is_faculty() keep
// working exactly as before. Rotate password: replace INSTRUCTOR_LOGIN_HASH
// in Vercel env (scrypt$N$r$p$saltB64$hashB64) and redeploy.
import crypto from "crypto";

export const INSTRUCTOR_USERNAME = process.env.INSTRUCTOR_USERNAME || "2822000";
export const INSTRUCTOR_EMAIL = process.env.INSTRUCTOR_EMAIL || "sgsjawah@gmail.com";
export const SESSION_COOKIE = "instructor_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function timingSafeEqualStr(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) {
    crypto.timingSafeEqual(ba, ba); // keep timing flat-ish
    return false;
  }
  return crypto.timingSafeEqual(ba, bb);
}

export function verifyInstructorCredentials(username, password) {
  const stored = process.env.INSTRUCTOR_LOGIN_HASH || "";
  const userOk = timingSafeEqualStr(String(username || "").trim(), INSTRUCTOR_USERNAME);
  let passOk = false;
  try {
    const [scheme, n, r, p, saltB64, hashB64] = stored.split("$");
    if (scheme === "scrypt" && saltB64 && hashB64) {
      const expected = Buffer.from(hashB64, "base64");
      const actual = crypto.scryptSync(String(password || ""), Buffer.from(saltB64, "base64"), expected.length, {
        N: Number(n) || 16384, r: Number(r) || 8, p: Number(p) || 1,
      });
      passOk = crypto.timingSafeEqual(actual, expected);
    }
  } catch { passOk = false; }
  return userOk && passOk;
}

function sessionKey() {
  // Derived server-side from an existing server secret; never leaves server.
  const secret = process.env.INSTRUCTOR_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return crypto.createHash("sha256").update("instructor-session:" + secret).digest();
}

export function makeSessionCookieValue() {
  const payload = Buffer.from(JSON.stringify({ u: INSTRUCTOR_USERNAME, exp: Date.now() + SESSION_TTL_MS })).toString("base64url");
  const sig = crypto.createHmac("sha256", sessionKey()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function sessionCookieOptions(maxAgeSec = SESSION_TTL_MS / 1000) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSec,
  };
}
