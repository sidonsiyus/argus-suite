// Professor console — read Sid's row from the Faculty Deliverables Google
// Sheet (tab per date DD.MM.YYYY, "Mr. Siddarth", slots in columns C:J).
// Faculty-gated; read-only, never writes to the sheet.
//
// Read path: the sheet is link-readable, so plain CSV fetches work
// server-side with no credentials. Traps (all verified 2026-12-18):
//  1. gviz silently returns the FIRST tab when the named tab doesn't exist,
//     so tab existence must be established before trusting a day payload —
//     a missing date is reported as no tab, never as another day's data.
//  2. The /export CSV endpoint ignores the sheet parameter (gid works).
//  3. Tab-list discovery via htmlview works from a residential IP but
//     failed from Vercel production ("Could not read the Deliverables
//     sheet tab list.", Sid 2026-12-18 13:51 IST) — Google throttles /
//     consent-walls datacenter IPs intermittently. So discovery tries
//     several endpoints in parallel, falls back to the XLSX export's
//     workbook.xml sheet names, then to the last-good cached list, and
//     finally to direct per-date probing with a sentinel missing-tab
//     payload hash. Diagnostics (method + HTTP status) are logged and
//     surfaced in the UI instead of a bare failure.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { inflateRawSync } from "node:zlib";
import { requireFaculty } from "@/lib/professor-auth";

const SHEET_ID = "1NAsM732CNXSMwwTayexcZGgwGxHIRBI8Ysywtf-tRwc";
const FALLBACK_TIMES = ["09.30-10.20", "10.20-11.10", "11.10-12.00", "12.30-1.20", "01.20-2.10", "2.30-3.30", "3.30-4.30", "4.30-5.30"];
const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-IN,en;q=0.9",
};

// Module-level caches (per serverless instance): tab list refresh attempted
// every 2 min, but the last-good list is kept indefinitely as a fallback;
// today/future 60 s, recent past 10 min, older days 6 h. ?fresh=1 (console
// Refresh) bypasses TTLs but still falls back instead of failing.
let tabListCache = { at: 0, tabs: null };
const dayCache = new Map(); // iso -> { at, value }

async function fetchRaw(url, ms = 12000) {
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
  const tabs = new Map(); // tab name -> gid
  for (const m of html.matchAll(/name:\s*"(\d{2}\.\d{2}\.\d{4})"[^}]*?gid:\s*"(-?\d+)"/g)) tabs.set(m[1], m[2]);
  for (const m of html.matchAll(/name:\s*"(\d{2}\.\d{2}\.\d{4})"/g)) if (!tabs.has(m[1])) tabs.set(m[1], null);
  return tabs;
}

// Minimal ZIP reader: locate xl/workbook.xml via the central directory and
// inflate it. Sheet names there are authoritative tab existence proof.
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
  { id: "htmlview", url: `https://docs.google.com/spreadsheets/d/${SHEET_ID}/htmlview`, parse: (r) => parseItemsTabs(r.text) },
  { id: "preview", url: `https://docs.google.com/spreadsheets/d/${SHEET_ID}/preview`, parse: (r) => parseItemsTabs(r.text) },
  { id: "widget", url: `https://docs.google.com/spreadsheets/d/${SHEET_ID}/htmlview?widget=true&headers=false`, parse: (r) => parseItemsTabs(r.text) },
];

// Returns { tabs, diag, stale } — tabs null only if every method failed and
// no last-good list exists (caller then probes dates directly).
async function getTabList(fresh = false) {
  if (!fresh && tabListCache.tabs && Date.now() - tabListCache.at < 2 * 60 * 1000) {
    return { tabs: tabListCache.tabs, diag: [], stale: false };
  }
  const diag = [];
  const attempt = async (m) => {
    try {
      const r = await fetchRaw(m.url, 15000);
      const tabs = r.status === 200 ? m.parse(r) : new Map();
      diag.push({ method: m.id, status: r.status, bytes: r.buf.length, tabs: tabs.size });
      if (!tabs.size) throw new Error(`${m.id} ${r.status} no tabs`);
      return tabs;
    } catch (e) {
      if (!diag.some((d) => d.method === m.id)) diag.push({ method: m.id, error: String(e?.message || e).slice(0, 120) });
      throw e;
    }
  };
  let tabs = null;
  try {
    tabs = await Promise.any(TAB_LIST_METHODS.map(attempt));
  } catch { /* all HTML methods failed — try XLSX */ }
  if (!tabs) {
    try {
      const r = await fetchRaw(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=xlsx`, 30000);
      const parsed = r.status === 200 ? workbookSheetNames(r.buf) : new Map();
      diag.push({ method: "xlsx", status: r.status, bytes: r.buf.length, tabs: parsed.size });
      if (parsed.size) tabs = parsed;
    } catch (e) {
      diag.push({ method: "xlsx", error: String(e?.message || e).slice(0, 120) });
    }
  }
  if (tabs) {
    tabListCache = { at: Date.now(), tabs };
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

// Fetch one tab's CSV and validate it really is the deliverables grid with
// Sid's row — a Google consent/block page must never parse as 0/8.
async function fetchDayPayload(tab, gid) {
  const urls = [];
  if (gid) urls.push(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${gid}`);
  urls.push(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tab)}`);
  let lastErr = null;
  for (const url of urls) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const r = await fetchRaw(url);
        if (r.status !== 200) throw new Error(`sheet fetch ${r.status}`);
        const rows = parseCsv(r.text);
        const mine = rows.find((row) => /siddarth/i.test(row[1] || ""));
        if (mine && /faculty name/i.test((rows[0] || [])[1] || "")) {
          return { rows, mine, hash: payloadHash(r.text) };
        }
        lastErr = new Error("unexpected sheet payload");
      } catch (e) { lastErr = e; }
    }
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

async function fetchDay(iso, tab, gid, fresh = false) {
  const cached = dayCache.get(iso);
  const todayIso = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const ageDays = Math.round((Date.parse(todayIso) - Date.parse(iso)) / 86400000);
  const ttl = ageDays <= 0 ? 60 * 1000 : ageDays <= 7 ? 10 * 60 * 1000 : 6 * 60 * 60 * 1000;
  if (!fresh && cached && Date.now() - cached.at < ttl) return cached.value;
  const value = toDayValue(tab, await fetchDayPayload(tab, gid));
  dayCache.set(iso, { at: Date.now(), value });
  return value;
}

const diagSummary = (diag) =>
  diag.map((d) => `${d.method} ${d.status ?? d.error ?? "?"}`).join(", ");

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

  const range = [];
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    const [y, m, dd] = iso.split("-");
    range.push({ iso, tab: `${dd}.${m}.${y}` });
  }

  const { tabs, diag, stale } = await getTabList(fresh);
  const days = {};
  const failed = [];
  let warning = "";
  let tabsInRange = 0;

  if (tabs) {
    const wanted = range.filter(({ tab }) => tabs.has(tab)).map((x) => ({ ...x, gid: tabs.get(x.tab) }));
    tabsInRange = wanted.length;
    const queue = [...wanted];
    async function worker() {
      while (queue.length) {
        const { iso, tab, gid } = queue.shift();
        try { days[iso] = await fetchDay(iso, tab, gid, fresh); }
        catch { failed.push(iso); }
      }
    }
    await Promise.all(Array.from({ length: Math.min(8, queue.length || 1) }, worker));
    if (stale) warning = `Deliverables tab list refresh failed (${diagSummary(diag)}) — showing last known tabs.`;
  } else {
    // No tab list at all: probe each date directly. A sentinel impossible
    // date returns the first tab's payload; any date whose payload matches
    // the sentinel is ambiguous (missing tab OR the first tab itself), so
    // it is reported failed/unverified — never faked as another day's data.
    let sentinelHash = null;
    try {
      sentinelHash = (await fetchDayPayload("31.02.2099", null)).hash;
    } catch (e) {
      console.error("[deliverables] sentinel probe failed", String(e?.message || e));
    }
    if (!sentinelHash) {
      return Response.json(
        {
          error: "sheet_unreadable",
          detail: `Could not read the Deliverables sheet (${diagSummary(diag)}). Hit Refresh to retry.`,
          days: {}, failed: range.map((x) => x.iso), diag,
        },
        { status: 502 }
      );
    }
    const queue = [...range];
    async function probeWorker() {
      while (queue.length) {
        const { iso, tab } = queue.shift();
        const cached = dayCache.get(iso);
        if (!fresh && cached && Date.now() - cached.at < 60 * 1000) { days[iso] = cached.value; continue; }
        try {
          const payload = await fetchDayPayload(tab, null);
          if (payload.hash === sentinelHash) { failed.push(iso); continue; }
          const value = toDayValue(tab, payload);
          dayCache.set(iso, { at: Date.now(), value });
          days[iso] = value;
          tabsInRange++;
        } catch { failed.push(iso); }
      }
    }
    await Promise.all(Array.from({ length: 8 }, probeWorker));
    warning = `Deliverables tab list unreadable (${diagSummary(diag)}) — read days directly; newest/missing days may need a Refresh.`;
  }

  if (failed.length) console.error("[deliverables] failed days", failed.join(","), JSON.stringify(diag));
  return Response.json({
    days,
    tabsInRange,
    failed,
    warning,
    diag,
    fetchedAt: new Date().toISOString(),
  });
}
