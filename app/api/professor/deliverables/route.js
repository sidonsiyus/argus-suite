// Professor console — read Sid's row from the Faculty Deliverables Google
// Sheet (tab per date DD.MM.YYYY, "Mr. Siddarth", slots in columns C:J).
// Faculty-gated; read-only, never writes to the sheet.
//
// Read path (verified 2026-12-18): the sheet is link-readable, so a plain
// gviz CSV fetch per tab works server-side with no credentials. Two traps:
//  1. gviz silently returns the FIRST tab when the named tab doesn't exist,
//     so tab existence is checked against the workbook's htmlview sheet
//     list first — a missing date is reported as no tab, never as another
//     day's data.
//  2. The /export CSV endpoint ignores the sheet parameter entirely.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { requireFaculty } from "@/lib/professor-auth";

const SHEET_ID = "1NAsM732CNXSMwwTayexcZGgwGxHIRBI8Ysywtf-tRwc";
const FALLBACK_TIMES = ["09.30-10.20", "10.20-11.10", "11.10-12.00", "12.30-1.20", "01.20-2.10", "2.30-3.30", "3.30-4.30", "4.30-5.30"];

// Module-level caches (per serverless instance): tab list 2 min (so a newly
// created day tab appears quickly), today/future 60 s, recent past 10 min,
// older days 6 h. ?fresh=1 (console Refresh) bypasses all of it — Sid
// reported "no deliverable" on 2026-12-18 while today's row already had
// 3 slots filled; stale 5-min caches on both tiers were the trap.
let tabListCache = { at: 0, tabs: null };
const dayCache = new Map(); // iso -> { at, value }

async function fetchText(url, ms = 10000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": "Mozilla/5.0 (madebysid.space instructor console)" },
      cache: "no-store",
    });
    if (!r.ok) throw new Error(`sheet fetch ${r.status}`);
    return await r.text();
  } finally {
    clearTimeout(t);
  }
}

async function getTabList(fresh = false) {
  if (!fresh && tabListCache.tabs && Date.now() - tabListCache.at < 2 * 60 * 1000) return tabListCache.tabs;
  const html = await fetchText(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/htmlview`, 15000);
  const tabs = new Map(); // tab name -> gid
  for (const m of html.matchAll(/name:\s*"(\d{2}\.\d{2}\.\d{4})"[^}]*?gid:\s*"(-?\d+)"/g)) tabs.set(m[1], m[2]);
  // Fallback for any tab whose gid didn't parse.
  for (const m of html.matchAll(/name:\s*"(\d{2}\.\d{2}\.\d{4})"/g)) if (!tabs.has(m[1])) tabs.set(m[1], null);
  if (!tabs.size) throw new Error("could not read sheet tab list");
  tabListCache = { at: Date.now(), tabs };
  return tabs;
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

async function fetchDay(iso, tab, gid, fresh = false) {
  const cached = dayCache.get(iso);
  const todayIso = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const ageDays = Math.round((Date.parse(todayIso) - Date.parse(iso)) / 86400000);
  const ttl = ageDays <= 0 ? 60 * 1000 : ageDays <= 7 ? 10 * 60 * 1000 : 6 * 60 * 60 * 1000;
  if (!fresh && cached && Date.now() - cached.at < ttl) return cached.value;

  // Prefer export-by-gid (exact tab), fall back to gviz-by-name. Validate the
  // payload actually is the deliverables grid with Sid's row — a Google
  // consent/block page must surface as a failed day, never as 0/8.
  const urls = [];
  if (gid) urls.push(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${gid}`);
  urls.push(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tab)}`);
  let rows = null, mine = null, lastErr = null;
  for (const url of urls) {
    for (let attempt = 0; attempt < 2 && !mine; attempt++) {
      try {
        const parsed = parseCsv(await fetchText(url));
        const found = parsed.find((r) => /siddarth/i.test(r[1] || ""));
        if (found && /faculty name/i.test((parsed[0] || [])[1] || "")) { rows = parsed; mine = found; }
        else lastErr = new Error("unexpected sheet payload");
      } catch (e) { lastErr = e; }
    }
    if (mine) break;
  }
  if (!mine) throw lastErr || new Error("could not read day tab");
  const header = rows[0] || [];
  const slots = FALLBACK_TIMES.map((fallback, i) => ({
    time: (header[i + 2] || "").trim() || fallback,
    text: (mine[i + 2] || "").trim(),
  }));
  const value = { tab, slots, filled: slots.filter((x) => x.text).length };
  dayCache.set(iso, { at: Date.now(), value });
  return value;
}

export async function GET(request) {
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

  let tabs;
  try {
    tabs = await getTabList(fresh);
  } catch (e) {
    return Response.json(
      { error: "sheet_unreadable", detail: "Could not read the Deliverables sheet tab list.", days: {} },
      { status: 502 }
    );
  }

  const wanted = [];
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    const [y, m, dd] = iso.split("-");
    const tab = `${dd}.${m}.${y}`;
    if (tabs.has(tab)) wanted.push({ iso, tab, gid: tabs.get(tab) });
  }

  const days = {};
  const failed = [];
  const queue = [...wanted];
  async function worker() {
    while (queue.length) {
      const { iso, tab, gid } = queue.shift();
      try {
        days[iso] = await fetchDay(iso, tab, gid, fresh);
      } catch {
        failed.push(iso);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(8, queue.length || 1) }, worker));

  return Response.json({
    days,
    tabsInRange: wanted.length,
    failed,
    fetchedAt: new Date().toISOString(),
  });
}
