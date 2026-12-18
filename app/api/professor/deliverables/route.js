// Professor console — read Sid's row from the Faculty Deliverables Google
// Sheet (tab per date DD.MM.YYYY, "Mr. Siddarth", slots in columns C:J).
// Faculty-gated; read-only, never writes to the sheet.
//
// Speed (2026-12-18, Sid: "fetch g sheet details quickly its very slow"):
// the old path re-ran tab discovery (3 raced ~150 KB HTML pages) whenever
// the 2-min in-memory cache expired — i.e. almost every visit on a cold
// serverless instance — then fetched each day tab, with up to 4 attempts
// × 12 s timeout per day when Google throttled. Measured from builder:
// htmlview 1.32 s/157 KB, preview 0.88 s/151 KB, one day CSV ~0.8–1.1 s,
// XLSX whole-workbook 2.9 s/2.3 MB (worse than parallel CSVs — not used
// for day data). Now:
//  - Persistent cache in console_settings (per-month day blobs + tab
//    list) so cold instances serve instantly; stale entries are served
//    immediately and revalidated in the background via after() (SWR).
//    ?fresh=1 (console Refresh) still bypasses and blocks on live data.
//  - Tab discovery is sequential preview → htmlview → widget → XLSX
//    (no 3-way race hammering Google), cached 30 min, stale-served
//    indefinitely while revalidating.
//  - Day fetches: 8 parallel (16/26-way collapses under Google
//    throttling: 25 tabs @8 = 1.7 s, @16 = 4.7 s, @26 = 21.8 s),
//    ONE attempt per URL, 8 s timeout, gviz first, gid fallback.
//
// Correctness traps (verified 2026-12-18, unchanged):
//  1. gviz silently returns the FIRST tab when the named tab doesn't
//     exist, so tab existence is established before trusting a payload —
//     a missing date is reported as no tab, never another day's data.
//     Dates newer than a stale tab list are probed directly and checked
//     against a sentinel missing-tab payload hash.
//  2. The /export CSV endpoint ignores the sheet parameter (gid works).
//  3. Google throttles datacenter IPs intermittently; diagnostics
//     (method + HTTP status) are logged and surfaced, never a fake 0/8.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { inflateRawSync } from "node:zlib";
import { after } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { requireFaculty } from "@/lib/professor-auth";

const SHEET_ID = "1NAsM732CNXSMwwTayexcZGgwGxHIRBI8Ysywtf-tRwc";
const FALLBACK_TIMES = ["09.30-10.20", "10.20-11.10", "11.10-12.00", "12.30-1.20", "01.20-2.10", "2.30-3.30", "3.30-4.30", "4.30-5.30"];
const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-IN,en;q=0.9",
};
const TAB_TTL = 30 * 60 * 1000; // tab list fresh window; stale served + SWR after
const TODAY_TTL = 60 * 1000; // range including today/future
const PAST_TTL = 6 * 60 * 60 * 1000; // range entirely in the past (immutable-ish)

// In-memory caches (per instance) layered over the persistent store.
let tabListCache = { at: 0, tabs: null }; // tabs: Map name -> gid|null
let sentinelCache = { at: 0, hash: null };
const monthCache = new Map(); // "YYYY-MM" -> { at, days, noTab }
const inflight = new Map(); // dedupe background revalidations

// Persistent cache via console_settings (service role; fail-soft to memory).
let storeClient = undefined;
function store() {
  if (storeClient !== undefined) return storeClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  storeClient = url && key
    ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    : null;
  return storeClient;
}
const withTimeout = (p, ms) =>
  Promise.race([p, new Promise((res) => setTimeout(() => res(null), ms))]);

async function storeGet(keys) {
  const sb = store();
  if (!sb) return {};
  try {
    const r = await withTimeout(
      sb.from("console_settings").select("key, value").in("key", keys), 2000);
    const out = {};
    for (const row of r?.data || []) out[row.key] = row.value;
    return out;
  } catch { return {}; }
}
async function storePut(rows) {
  const sb = store();
  if (!sb || !rows.length) return;
  try {
    await withTimeout(
      sb.from("console_settings").upsert(
        rows.map((r) => ({ key: r.key, value: r.value, updated_at: new Date().toISOString() })),
        { onConflict: "key" }), 3000);
  } catch { /* cache write is best-effort */ }
}

async function fetchRaw(url, ms = 8000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: BROWSER_HEADERS, cache: "no-store", redirect: "follow" });
    const buf = Buffer.from(await r.arrayBuffer());
    return { status: r.status, buf, text: buf.toString("utf8") };
  } finally {
    clearTimeout(t);
  }
}

function parseItemsTabs(html) {
  const tabs = new Map();
  for (const m of html.matchAll(/name:\s*"(\d{2}\.\d{2}\.\d{4})"[^}]*?gid:\s*"(-?\d+)"/g)) tabs.set(m[1], m[2]);
  for (const m of html.matchAll(/name:\s*"(\d{2}\.\d{2}\.\d{4})"/g)) if (!tabs.has(m[1])) tabs.set(m[1], null);
  return tabs;
}

// Minimal ZIP reader: xl/workbook.xml sheet names = tab existence proof.
function workbookSheetNames(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("xlsx: no zip directory");
  const count = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(off) !== 0x02014b50) break;
    const method = buf.readUInt16LE(off + 10);
    const compSize = buf.readUInt32LE(off + 20);
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    const localOff = buf.readUInt32LE(off + 42);
    const name = buf.toString("utf8", off + 46, off + 46 + nameLen);
    if (name === "xl/workbook.xml") {
      const lNameLen = buf.readUInt16LE(localOff + 26);
      const lExtraLen = buf.readUInt16LE(localOff + 28);
      const dataStart = localOff + 30 + lNameLen + lExtraLen;
      const comp = buf.subarray(dataStart, dataStart + compSize);
      const xml = (method === 8 ? inflateRawSync(comp) : comp).toString("utf8");
      const tabs = new Map();
      for (const m of xml.matchAll(/<sheet[^>]*\bname="(\d{2}\.\d{2}\.\d{4})"/g)) tabs.set(m[1], null);
      return tabs;
    }
    off += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error("xlsx: workbook.xml not found");
}

const TAB_LIST_METHODS = [
  { id: "preview", url: `https://docs.google.com/spreadsheets/d/${SHEET_ID}/preview`, parse: (r) => parseItemsTabs(r.text) },
  { id: "htmlview", url: `https://docs.google.com/spreadsheets/d/${SHEET_ID}/htmlview`, parse: (r) => parseItemsTabs(r.text) },
  { id: "widget", url: `https://docs.google.com/spreadsheets/d/${SHEET_ID}/htmlview?widget=true&headers=false`, parse: (r) => parseItemsTabs(r.text) },
];

// Blocking discovery, sequential (preview measured fastest). Only runs on
// cold start / fresh / background revalidation — never on a cache hit.
async function discoverTabs(diag) {
  for (const m of TAB_LIST_METHODS) {
    try {
      const r = await fetchRaw(m.url, 10000);
      const tabs = r.status === 200 ? m.parse(r) : new Map();
      diag.push({ method: m.id, status: r.status, bytes: r.buf.length, tabs: tabs.size });
      if (tabs.size) return tabs;
    } catch (e) {
      diag.push({ method: m.id, error: String(e?.message || e).slice(0, 120) });
    }
  }
  try {
    const r = await fetchRaw(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=xlsx`, 30000);
    const parsed = r.status === 200 ? workbookSheetNames(r.buf) : new Map();
    diag.push({ method: "xlsx", status: r.status, bytes: r.buf.length, tabs: parsed.size });
    if (parsed.size) return parsed;
  } catch (e) {
    diag.push({ method: "xlsx", error: String(e?.message || e).slice(0, 120) });
  }
  return null;
}

async function saveTabs(tabs) {
  tabListCache = { at: Date.now(), tabs };
  await storePut([{ key: "deliv_tabs", value: { at: tabListCache.at, tabs: Object.fromEntries(tabs) } }]);
}

// Returns { tabs, diag, stale }. Serves memory/persistent stale instantly
// and revalidates in background; blocks only when no list exists at all
// or fresh=1.
async function getTabList(fresh, schedule) {
  const diag = [];
  if (!fresh && tabListCache.tabs) {
    if (Date.now() - tabListCache.at >= TAB_TTL) schedule("tabs", async () => {
      const d = [];
      const t = await discoverTabs(d);
      if (t) await saveTabs(t);
      else console.error("[deliverables] bg tab refresh failed", JSON.stringify(d));
    });
    return { tabs: tabListCache.tabs, diag, stale: Date.now() - tabListCache.at >= TAB_TTL };
  }
  if (!fresh) {
    const stored = (await storeGet(["deliv_tabs"])).deliv_tabs;
    if (stored?.tabs && Object.keys(stored.tabs).length) {
      tabListCache = { at: stored.at || 0, tabs: new Map(Object.entries(stored.tabs)) };
      return getTabList(false, schedule);
    }
  }
  const tabs = await discoverTabs(diag);
  if (tabs) {
    await saveTabs(tabs);
    return { tabs, diag, stale: false };
  }
  console.error("[deliverables] tab list discovery failed", JSON.stringify(diag));
  if (tabListCache.tabs) return { tabs: tabListCache.tabs, diag, stale: true };
  return { tabs: null, diag, stale: false };
}

// Minimal RFC-4180 CSV parser (quoted fields, embedded commas/newlines).
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function payloadHash(text) {
  let h = 5381;
  const s = text.replace(/\r/g, "").trim();
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36) + ":" + s.length;
}

// One attempt per URL (was 2×2 with 12 s timeouts = up to 48 s/day when
// throttled). Validate payload really is the grid with Sid's row.
async function fetchDayPayload(tab, gid) {
  // gviz-by-name first (measured ~2x faster than gid export; tab existence
  // is already proven by the tab list / sentinel, so the first-tab trap
  // cannot bite), gid export as fallback.
  const urls = [`https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tab)}`];
  if (gid) urls.push(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${gid}`);
  let lastErr = null;
  for (const url of urls) {
    try {
      const r = await fetchRaw(url, 8000);
      if (r.status !== 200) throw new Error(`sheet fetch ${r.status}`);
      const rows = parseCsv(r.text);
      const mine = rows.find((row) => /siddarth/i.test(row[1] || ""));
      if (mine && /faculty name/i.test((rows[0] || [])[1] || "")) {
        return { rows, mine, hash: payloadHash(r.text) };
      }
      lastErr = new Error("unexpected sheet payload");
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error("could not read day tab");
}

function toDayValue(tab, { rows, mine }) {
  const header = rows[0] || [];
  const slots = FALLBACK_TIMES.map((fallback, i) => ({
    time: (header[i + 2] || "").trim() || fallback,
    text: (mine[i + 2] || "").trim(),
  }));
  return { tab, slots, filled: slots.filter((x) => x.text).length };
}

async function getSentinelHash() {
  if (sentinelCache.hash && Date.now() - sentinelCache.at < 6 * 60 * 60 * 1000) return sentinelCache.hash;
  const hash = (await fetchDayPayload("31.02.2099", null)).hash;
  sentinelCache = { at: Date.now(), hash };
  return hash;
}

const diagSummary = (diag) =>
  diag.map((d) => `${d.method} ${d.status ?? d.error ?? "?"}`).join(", ");

const monthOf = (iso) => iso.slice(0, 7);
const todayIso = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

// Blocking live fetch for a range; updates memory + persistent month blobs.
// Returns { days, failed, warning, diag, tabsInRange }.
async function fetchRangeLive(range, fresh, schedule) {
  const { tabs, diag, stale } = await getTabList(fresh, schedule);
  const days = {};
  const failed = [];
  let warning = "";
  let tabsInRange = 0;
  const noTab = [];

  const runQueue = async (items, fn) => {
    const queue = [...items];
    await Promise.all(Array.from({ length: Math.min(8, queue.length || 1) }, async () => {
      while (queue.length) await fn(queue.shift());
    }));
  };

  if (tabs) {
    const wanted = [];
    const probe = [];
    // A stale tab list may miss a just-created tab: probe dates that are
    // recent/future and absent from the list instead of declaring no-tab.
    const probeFrom = new Date(Date.parse(todayIso()) - 2 * 86400000).toISOString().slice(0, 10);
    for (const x of range) {
      if (tabs.has(x.tab)) wanted.push({ ...x, gid: tabs.get(x.tab) });
      else if (stale && x.iso >= probeFrom) probe.push(x);
      else noTab.push(x.iso);
    }
    tabsInRange = wanted.length;
    await runQueue(wanted, async ({ iso, tab, gid }) => {
      try { days[iso] = toDayValue(tab, await fetchDayPayload(tab, gid)); }
      catch { failed.push(iso); }
    });
    if (probe.length) {
      let sentinel = null;
      try { sentinel = await getSentinelHash(); } catch { /* probe unverifiable */ }
      await runQueue(probe, async ({ iso, tab }) => {
        if (!sentinel) { failed.push(iso); return; }
        try {
          const payload = await fetchDayPayload(tab, null);
          if (payload.hash === sentinel) noTab.push(iso);
          else { days[iso] = toDayValue(tab, payload); tabsInRange++; }
        } catch { failed.push(iso); }
      });
    }
    if (stale && diag.length) warning = `Deliverables tab list refresh failed (${diagSummary(diag)}) — showing last known tabs.`;
  } else {
    // No tab list at all: probe each date; sentinel-matching = unverified.
    let sentinel = null;
    try { sentinel = await getSentinelHash(); }
    catch (e) { console.error("[deliverables] sentinel probe failed", String(e?.message || e)); }
    if (!sentinel) {
      return {
        days: {}, failed: range.map((x) => x.iso), tabsInRange: 0, diag, noTab,
        warning: "", error: `Could not read the Deliverables sheet (${diagSummary(diag)}). Hit Refresh to retry.`,
      };
    }
    await runQueue(range, async ({ iso, tab }) => {
      try {
        const payload = await fetchDayPayload(tab, null);
        if (payload.hash === sentinel) { failed.push(iso); return; }
        days[iso] = toDayValue(tab, payload);
        tabsInRange++;
      } catch { failed.push(iso); }
    });
    warning = `Deliverables tab list unreadable (${diagSummary(diag)}) — read days directly; newest/missing days may need a Refresh.`;
  }

  // Persist per-month blobs (merge with existing so partial ranges and
  // failed days don't erase good cached data).
  const months = [...new Set(range.map((x) => monthOf(x.iso)))];
  const rows = [];
  for (const m of months) {
    const prev = monthCache.get(m) || { days: {}, noTab: [] };
    const mergedDays = { ...prev.days };
    for (const [iso, v] of Object.entries(days)) if (monthOf(iso) === m) mergedDays[iso] = v;
    const mergedNoTab = [...new Set([
      ...(prev.noTab || []).filter((iso) => !days[iso]),
      ...noTab.filter((iso) => monthOf(iso) === m),
    ])];
    const blob = { at: Date.now(), days: mergedDays, noTab: mergedNoTab };
    monthCache.set(m, blob);
    rows.push({ key: `deliv_${m}`, value: blob });
  }
  await storePut(rows);
  return { days, failed, warning, diag, tabsInRange, noTab };
}

// Assemble a response from cached month blobs if they cover the range.
// Returns { body, ageMs } or null.
async function readCached(range) {
  const months = [...new Set(range.map((x) => monthOf(x.iso)))];
  const missing = months.filter((m) => !monthCache.has(m));
  if (missing.length) {
    const stored = await storeGet(missing.map((m) => `deliv_${m}`));
    for (const m of missing) {
      const blob = stored[`deliv_${m}`];
      if (blob?.days) monthCache.set(m, blob);
    }
  }
  const days = {};
  let oldest = Infinity;
  for (const { iso } of range) {
    const blob = monthCache.get(monthOf(iso));
    if (!blob) return null;
    oldest = Math.min(oldest, blob.at || 0);
    if (blob.days?.[iso]) days[iso] = blob.days[iso];
    else if (!(blob.noTab || []).includes(iso)) return null; // uncovered date
  }
  return {
    ageMs: Date.now() - oldest,
    body: { days, tabsInRange: Object.keys(days).length, failed: [], warning: "", diag: [] },
  };
}

export async function GET(request) {
  const t0 = Date.now();
  const gate = await requireFaculty(request);
  if (!gate.ok) return Response.json({ error: gate.error }, { status: gate.status });

  const params = new URL(request.url).searchParams;
  const fresh = params.get("fresh") === "1";
  const from = params.get("from") || "";
  const to = params.get("to") || "";
  const isoRe = /^\d{4}-\d{2}-\d{2}$/;
  if (!isoRe.test(from) || !isoRe.test(to) || from > to) {
    return Response.json({ error: "bad_range" }, { status: 400 });
  }
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  const spanDays = Math.round((end - start) / 86400000) + 1;
  if (spanDays > 62) return Response.json({ error: "range_too_wide" }, { status: 400 });

  const range = [];
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    const [y, m, dd] = iso.split("-");
    range.push({ iso, tab: `${dd}.${m}.${y}` });
  }
  const ttl = to >= todayIso() ? TODAY_TTL : PAST_TTL;

  // Background revalidation, deduped per key, kept alive via after().
  const schedule = (key, job) => {
    if (inflight.has(key)) return;
    const p = (async () => { try { await job(); } catch (e) {
      console.error("[deliverables] bg revalidate failed", key, String(e?.message || e));
    } finally { inflight.delete(key); } })();
    inflight.set(key, p);
    try { after(p); } catch { /* outside request context — promise still runs */ }
  };

  const respond = (body, source, refreshing = false) =>
    Response.json(
      { ...body, refreshing, fetchedAt: new Date().toISOString(),
        timings: { totalMs: Date.now() - t0, source } },
      { headers: { "Cache-Control": `private, max-age=${to >= todayIso() ? 30 : 3600}, stale-while-revalidate=600` } }
    );

  if (!fresh) {
    const cached = await readCached(range);
    if (cached) {
      if (cached.ageMs < ttl) return respond(cached.body, "cache");
      // Stale: serve now, revalidate behind the response.
      schedule(`range:${from}..${to}`, () => fetchRangeLive(range, false, schedule));
      return respond(cached.body, "cache-stale", true);
    }
  }

  const live = await fetchRangeLive(range, fresh, schedule);
  if (live.error) {
    return Response.json(
      { error: "sheet_unreadable", detail: live.error, days: {}, failed: live.failed, diag: live.diag },
      { status: 502 }
    );
  }
  if (live.failed.length) console.error("[deliverables] failed days", live.failed.join(","), JSON.stringify(live.diag));
  const { noTab, ...body } = live;
  return respond(body, fresh ? "live-fresh" : "live");
}
