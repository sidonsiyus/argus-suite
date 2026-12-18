"use client";

// Instructor Console — Faculty Deliverables sheet (read-only).
// Server route does the sheet fetch + persistent SWR cache; here we keep
// a memory + localStorage copy so chips render instantly on revisit,
// then revalidate in the background. Adjacent months are prefetched.
import { supabase } from "@/lib/supabase";

const cache = new Map(); // "from..to" -> { at, value }
const LS_KEY = "deliv_cache_v1";

const todayIso = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const ttlFor = (to) => (to >= todayIso() ? 60 * 1000 : 60 * 60 * 1000);

function lsRead() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}
function lsWrite() {
  try {
    const obj = {};
    for (const [k, v] of [...cache.entries()].slice(-6)) obj[k] = v;
    localStorage.setItem(LS_KEY, JSON.stringify(obj));
  } catch { /* storage blocked/full — memory cache still works */ }
}

// Synchronous peek (memory, then localStorage) for instant first paint.
export function peekDeliverablesRange(from, to) {
  const key = `${from}..${to}`;
  let hit = cache.get(key);
  if (!hit) {
    hit = lsRead()[key];
    if (hit?.value) cache.set(key, hit);
  }
  return hit?.value || null;
}

export async function getDeliverablesRange(from, to, { force = false } = {}) {
  const key = `${from}..${to}`;
  const hit = cache.get(key) || (peekDeliverablesRange(from, to) ? cache.get(key) : null);
  if (!force && hit && Date.now() - hit.at < ttlFor(to)) return hit.value;

  let token = "";
  try {
    token = (await supabase?.auth.getSession())?.data?.session?.access_token || "";
  } catch { /* not signed in — route will 401 and caller fails soft */ }

  const r = await fetch(`/api/professor/deliverables?from=${from}&to=${to}${force ? "&fresh=1" : ""}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.detail || "Could not read the Deliverables sheet.");
  const value = { days: j.days || {}, failed: j.failed || [], warning: j.warning || "", fetchedAt: j.fetchedAt || "" };
  cache.set(key, { at: Date.now(), value });
  lsWrite();
  return value;
}

// Warm adjacent months during idle time so ‹ › navigation is instant.
export function prefetchDeliverablesRange(from, to) {
  const hit = cache.get(`${from}..${to}`);
  if (hit && Date.now() - hit.at < ttlFor(to)) return;
  const run = () => getDeliverablesRange(from, to).catch(() => {});
  if (typeof requestIdleCallback === "function") requestIdleCallback(run, { timeout: 3000 });
  else setTimeout(run, 800);
}
