"use client";

// Instructor Console — Faculty Deliverables sheet (read-only).
// Server route does the sheet fetch (tab-existence check + CSV parse);
// here we just send the faculty bearer token, same pattern as mail.
import { supabase } from "@/lib/supabase";

const cache = new Map(); // "from..to" -> { at, value }
const TTL = 60 * 1000; // today fills up during the day — keep it near-live

export async function getDeliverablesRange(from, to, { force = false } = {}) {
  const key = `${from}..${to}`;
  const hit = cache.get(key);
  if (!force && hit && Date.now() - hit.at < TTL) return hit.value;

  let token = "";
  try {
    token = (await supabase?.auth.getSession())?.data?.session?.access_token || "";
  } catch { /* not signed in — route will 401 and caller fails soft */ }

  const r = await fetch(`/api/professor/deliverables?from=${from}&to=${to}${force ? "&fresh=1" : ""}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: "no-store",
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.detail || "Could not read the Deliverables sheet.");
  const value = { days: j.days || {}, failed: j.failed || [], warning: j.warning || "", fetchedAt: j.fetchedAt || "" };
  cache.set(key, { at: Date.now(), value });
  return value;
}
