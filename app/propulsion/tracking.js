"use client";
/* Phase 3 — student identity + activity tracking for the teacher dashboard.
 *
 * Identity: name + register number + section, NO password, remembered on
 * this device (localStorage propulsion_identity_v1), editable/clearable,
 * skippable — the site works fully without it. The prompt states plainly
 * that the instructor can see activity on this site.
 *
 * Tracking: fire-and-forget, batched, never blocks the UI and never
 * throws into it. Events go to POST /api/propulsion/track which
 * validates and stores them via the prop_track() RPC.
 *
 * Identified students: full activity (views, time, completions, scores,
 * tutor questions with text) under their name + register number.
 * Anonymous students (skipped / not yet identified): aggregate usage
 * counts ONLY — overview views, session opens, tutor-question counts
 * (no text), PDF downloads, exam attempts (no score) — with no name,
 * register number or device identifier attached (prop_track_anon RPC).
 * Events are routed to the anonymous or identified queue at call time,
 * so identifying later never retroactively names earlier activity.
 */
import { useEffect, useRef, useState } from "react";

const IDENTITY_KEY = "propulsion_identity_v1";
const SKIP_KEY = "propulsion_identity_skip_v1";
const SKIP_REPROMPT_MS = 14 * 24 * 60 * 60 * 1000; // ask again after 2 weeks
const ENDPOINT = "/api/propulsion/track";
const FLUSH_MS = 4000;
const MAX_BATCH = 20;

/* ── identity storage ──
 * Some browsers/profiles silently refuse localStorage writes (blocked
 * site data, private mode, full storage). Identity must never vanish
 * silently: the just-saved identity is also kept in memory for this
 * page session, so identified events still send even when persistence
 * fails, and the student is told it is saved for this visit only.
 * memoryIdentity: undefined = nothing saved/cleared this session yet
 * (fall back to localStorage), null = explicitly removed this session
 * (never resurrect a stored copy), object = saved this session. */
let memoryIdentity = undefined;
function readStoredIdentity() {
  try {
    const raw = localStorage.getItem(IDENTITY_KEY);
    if (!raw) return null;
    const id = JSON.parse(raw);
    if (id && typeof id.regNo === "string" && id.regNo && typeof id.name === "string" && id.name) {
      return { name: id.name, regNo: id.regNo, section: id.section || "" };
    }
  } catch (e) {}
  return null;
}
export function getIdentity() {
  if (memoryIdentity !== undefined) return memoryIdentity;
  return readStoredIdentity();
}
/* Saves to memory always; returns true only if the identity also
 * survived a localStorage write + read-back, i.e. it will still be
 * there on the next visit. */
function saveIdentity(id) {
  memoryIdentity = { name: id.name, regNo: id.regNo, section: id.section || "" };
  try { localStorage.setItem(IDENTITY_KEY, JSON.stringify(memoryIdentity)); } catch (e) {}
  try { localStorage.removeItem(SKIP_KEY); } catch (e) {}
  const back = readStoredIdentity();
  return !!back && back.regNo === memoryIdentity.regNo && back.name === memoryIdentity.name;
}
function clearIdentity() {
  memoryIdentity = null;
  try { localStorage.removeItem(IDENTITY_KEY); } catch (e) {}
}
function skippedRecently() {
  try {
    const t = Number(localStorage.getItem(SKIP_KEY) || 0);
    return t > 0 && Date.now() - t < SKIP_REPROMPT_MS;
  } catch (e) { return false; }
}
function markSkipped() {
  try { localStorage.setItem(SKIP_KEY, String(Date.now())); } catch (e) {}
}

/* Loose validation, mirrored server-side: reg numbers vary by batch. */
export function validateIdentity(name, regNo, section) {
  const n = (name || "").trim();
  const r = (regNo || "").trim().toUpperCase();
  const s = (section || "").trim();
  if (n.length < 2 || n.length > 80) return { error: "Please enter your full name." };
  if (!/^[A-Z0-9][A-Z0-9/_-]{2,31}$/.test(r)) return { error: "Register number looks off — check it and try again (letters and numbers, no spaces)." };
  if (s.length > 40) return { error: "Section is too long." };
  return { identity: { name: n, regNo: r, section: s } };
}

/* ── batched fire-and-forget event queues ──
 * Two queues, routed at call time: identified events carry the student's
 * name + register number; anonymous events carry nothing identifying.
 * Keeping them separate means identifying mid-visit never attaches a
 * name to activity recorded before it. */
let queue = [];      // identified
let anonQueue = [];  // anonymous aggregate counts only
let flushTimer = null;
let listenersBound = false;

/* The only event types recorded before a student identifies. Everything
 * else (heartbeat, completions, quiz scores, labs) waits for identity. */
const ANON_TYPES = new Set([
  "overview_view", "session_open", "tutor_question", "pdf_download", "exam",
]);

function send(body, useBeacon) {
  try {
    if (useBeacon && navigator.sendBeacon) {
      navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "application/json" }));
    } else {
      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch (e) {}
}
function flush(useBeacon) {
  if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
  if (queue.length) {
    const events = queue.slice(0, MAX_BATCH);
    queue = queue.slice(events.length);
    const id = getIdentity();
    // Identity removed after queueing: drop rather than send unnamed
    // identified-shaped events or resurrect a forgotten identity.
    if (id) send(JSON.stringify({ name: id.name, regNo: id.regNo, section: id.section, events }), useBeacon);
  }
  if (anonQueue.length) {
    const events = anonQueue.slice(0, MAX_BATCH);
    anonQueue = anonQueue.slice(events.length);
    send(JSON.stringify({ anonymous: true, events }), useBeacon);
  }
  if (queue.length || anonQueue.length) scheduleFlush();
}
function scheduleFlush() {
  if (flushTimer) return;
  flushTimer = setTimeout(() => flush(false), FLUSH_MS);
}
function bindLifecycle() {
  if (listenersBound || typeof window === "undefined") return;
  listenersBound = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush(true);
  });
  window.addEventListener("pagehide", () => flush(true));
}

/** Queue one activity event. Identified students: full event. Anonymous:
 *  aggregate-count types only, with content stripped (no tutor text, no
 *  exam score/title — the server strips again as a backstop). */
export function track(type, fields = {}) {
  try {
    if (typeof window === "undefined") return;
    bindLifecycle();
    if (getIdentity()) {
      const ev = { type };
      if (fields.sessionId) ev.session_id = fields.sessionId;
      if (fields.score != null) ev.score = Math.round(fields.score);
      if (fields.total != null) ev.total = Math.round(fields.total);
      if (fields.durationSec != null) ev.duration_sec = Math.max(0, Math.min(300, Math.round(fields.durationSec)));
      if (fields.detail) ev.detail = String(fields.detail).slice(0, 1000);
      queue.push(ev);
      if (queue.length >= MAX_BATCH) flush(false);
      else scheduleFlush();
    } else if (ANON_TYPES.has(type)) {
      const ev = { type };
      if (fields.sessionId && SESSION_RE.test(fields.sessionId)) ev.session_id = fields.sessionId;
      // Only the PDF file name (identical for every student) survives.
      if (type === "pdf_download" && fields.detail) ev.detail = String(fields.detail).slice(0, 200);
      anonQueue.push(ev);
      if (anonQueue.length >= MAX_BATCH) flush(false);
      else scheduleFlush();
    }
  } catch (e) {}
}

/* ── session open + time-on-session heartbeat ──
 * Fires session_open when a curriculum session becomes current, then a
 * heartbeat every 30s of *visible* time carrying the elapsed delta
 * (capped server-side), and a final partial heartbeat on leave/hide. */
const SESSION_RE = /^[1-5]\.(1[0-2]|[1-9])$/;
export function useSessionTracking(cur) {
  const stateRef = useRef({ sessionId: null, since: 0, sent: 0 });
  useEffect(() => {
    if (!cur || !SESSION_RE.test(cur)) return;
    const st = stateRef.current;
    st.sessionId = cur;
    st.since = Date.now();
    st.sent = 0;
    track("session_open", { sessionId: cur });

    const beat = (final) => {
      if (document.visibilityState !== "visible" && !final) {
        // Tab hidden: don't accrue time; reset the clock so the hidden
        // stretch is never counted when the student returns.
        st.since = Date.now() - st.sent * 1000;
        return;
      }
      const elapsed = Math.floor((Date.now() - st.since) / 1000);
      const delta = elapsed - st.sent;
      if (delta >= (final ? 3 : 25)) {
        track("heartbeat", { sessionId: cur, durationSec: Math.min(delta, 300) });
        st.sent = elapsed;
        if (final) flush(true);
      }
    };
    const id = setInterval(() => beat(false), 30000);
    const onVis = () => { if (document.visibilityState === "hidden") beat(true); else st.since = Date.now() - st.sent * 1000; };
    document.addEventListener("visibilitychange", onVis);
    const onIdentity = () => track("session_open", { sessionId: cur });
    window.addEventListener("propulsion-identity", onIdentity);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("propulsion-identity", onIdentity);
      beat(true);
    };
  }, [cur]);
}

/* ── overview visits ──
 * Fires overview_view each time the course overview becomes the current
 * view (identified: named activity; anonymous: aggregate visit count).
 * Consecutive duplicates are suppressed by the effect dependency. */
export function useOverviewTracking(cur) {
  useEffect(() => {
    if (cur === "home") track("overview_view", {});
  }, [cur]);
}

/* ── identity prompt + chip ── */
export function IdentityGate() {
  const [identity, setIdentity] = useState(undefined); // undefined = not read yet
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [regNo, setRegNo] = useState("");
  const [section, setSection] = useState("");
  const [error, setError] = useState("");
  const [visitOnly, setVisitOnly] = useState(false); // storage blocked: saved in memory only
  const [warnDismissed, setWarnDismissed] = useState(false);

  useEffect(() => {
    const id = getIdentity();
    setIdentity(id);
    if (id) {
      // Returning student: refresh last-active (and name/section) quietly.
      track("identify", {});
    } else if (!skippedRecently()) {
      // One-time prompt, slightly delayed so the lesson lands first.
      const t = setTimeout(() => setOpen(true), 1200);
      return () => clearTimeout(t);
    }
  }, []);

  const openEditor = () => {
    setName(identity?.name || "");
    setRegNo(identity?.regNo || "");
    setSection(identity?.section || "");
    setError("");
    setEditing(true);
    setOpen(true);
  };
  const submit = (e) => {
    e.preventDefault();
    const { identity: id, error: err } = validateIdentity(name, regNo, section);
    if (err) { setError(err); return; }
    const persisted = saveIdentity(id);
    setVisitOnly(!persisted);
    setWarnDismissed(false);
    setIdentity(id);
    setOpen(false);
    setEditing(false);
    track("identify", {});
    flush(false);
    // Let the session tracker record an open for the session already on
    // screen (it was anonymous until now).
    try { window.dispatchEvent(new CustomEvent("propulsion-identity")); } catch (e) {}
  };
  const skip = () => {
    if (!identity) markSkipped();
    setOpen(false);
    setEditing(false);
  };
  const forget = () => {
    clearIdentity();
    setVisitOnly(false);
    setIdentity(null);
    markSkipped();
    setOpen(false);
    setEditing(false);
  };

  if (identity === undefined) return null;
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: IDENTITY_CSS }} />
      <button
        className="prop-id-chip"
        onClick={openEditor}
        title={identity ? "Your details on this device — tap to edit" : "Tell your instructor who is studying"}
      >
        <span className="prop-id-dot" aria-hidden="true" />
        {identity ? identity.name.split(" ")[0] + " · " + identity.regNo : "Who's studying?"}
      </button>
      {identity && visitOnly && !warnDismissed && !open && (
        <div className="prop-id-warn" role="status">
          <span>Saved for this visit only — this browser isn't storing site data, so you'll be asked again next time. Your activity still counts.</span>
          <button type="button" aria-label="Dismiss" onClick={() => setWarnDismissed(true)}>×</button>
        </div>
      )}
      {open && (
        <div className="prop-id-ovl" onClick={skip}>
          <div className="prop-id-card" role="dialog" aria-modal="true" aria-label="Student details" onClick={(e) => e.stopPropagation()}>
            <span className="prop-id-eyebrow">Aerospace Propulsion · 24DBAR41</span>
            <h2>{editing && identity ? "Your details" : "Who's studying?"}</h2>
            <p className="prop-id-sub">
              Add your name and register number so your progress counts towards your class record.
              No password, and it is remembered on this device.
            </p>
            <p className="prop-id-privacy">Your instructor can see your activity on this site.</p>
            <p className="prop-id-sub" style={{ marginTop: 8 }}>
              Until you add your details, only anonymous counts are recorded
              (page views, tutor questions) — with no name attached.
            </p>
            {visitOnly && (
              <p className="prop-id-visitonly" role="status">
                Saved for this visit only — this browser isn't storing site data, so you'll be asked again next time. Your activity still counts.
              </p>
            )}
            <form onSubmit={submit} noValidate>
              <label className="prop-id-lbl">Full name
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ananya Sharma" autoComplete="name" />
              </label>
              <label className="prop-id-lbl">Register number
                <input value={regNo} onChange={(e) => setRegNo(e.target.value)} placeholder="e.g. 264301001" autoComplete="off" />
              </label>
              <label className="prop-id-lbl">Section <span>(optional)</span>
                <input value={section} onChange={(e) => setSection(e.target.value)} placeholder="e.g. II Aero A" autoComplete="off" />
              </label>
              {error && <p className="prop-id-err" role="alert">{error}</p>}
              <button type="submit" className="prop-id-save">Save &amp; continue</button>
              <div className="prop-id-row">
                <button type="button" className="prop-id-ghost" onClick={skip}>
                  {identity ? "Cancel" : "Skip for now"}
                </button>
                {identity && (
                  <button type="button" className="prop-id-ghost danger" onClick={forget}>
                    Remove my details from this device
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

const IDENTITY_CSS = `
.prop-id-chip{position:fixed;left:calc(14px + env(safe-area-inset-left));bottom:calc(14px + env(safe-area-inset-bottom));z-index:59;
  display:flex;align-items:center;gap:7px;max-width:min(46vw,260px);padding:9px 14px;border-radius:999px;
  background:var(--panel);border:1px solid var(--hair);color:var(--sub);font-family:var(--font);font-size:12.5px;font-weight:700;
  cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.32);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.prop-id-chip:hover{border-color:var(--red);color:var(--ink)}
.prop-id-dot{width:8px;height:8px;border-radius:50%;background:#22c55e;flex:none;box-shadow:0 0 8px rgba(34,197,94,.8)}
.prop-id-warn{position:fixed;left:calc(14px + env(safe-area-inset-left));bottom:calc(60px + env(safe-area-inset-bottom));z-index:59;
  display:flex;align-items:flex-start;gap:8px;max-width:min(78vw,320px);padding:10px 12px;border-radius:12px;
  background:var(--panel);border:1px solid #f59e0b;color:var(--ink);font-family:var(--font);font-size:12px;line-height:1.45;
  box-shadow:0 8px 24px rgba(0,0,0,.32)}
.prop-id-warn button{background:none;border:0;color:var(--muted);font-size:16px;line-height:1;cursor:pointer;padding:0 2px;flex:none}
.prop-id-warn button:hover{color:var(--ink)}
.prop-id-visitonly{margin:12px 0 0;padding:10px 12px;border-radius:10px;border:1px solid #f59e0b;
  font-size:13px;line-height:1.5;color:var(--ink)}
.prop-id-ovl{position:fixed;inset:0;z-index:90;background:rgba(5,10,7,.62);backdrop-filter:blur(3px);
  display:flex;align-items:center;justify-content:center;padding:18px;animation:gtemfade .15s ease}
.prop-id-card{width:100%;max-width:420px;background:var(--panel);border:1px solid var(--hair);border-radius:18px;
  padding:26px 26px 20px;box-shadow:var(--shadow);color:var(--ink);font-family:var(--font)}
.prop-id-eyebrow{font-family:var(--mono);font-size:9.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--red);font-weight:700}
.prop-id-card h2{margin:8px 0 6px;font-size:24px;letter-spacing:-.01em}
.prop-id-sub{margin:0;font-size:13.5px;line-height:1.55;color:var(--sub)}
.prop-id-privacy{margin:12px 0 4px;padding:10px 12px;border-radius:10px;background:var(--red-soft);
  border:1px solid var(--hair);font-size:13px;font-weight:700;color:var(--ink)}
.prop-id-lbl{display:block;margin-top:14px;font-size:12px;font-weight:700;color:var(--sub)}
.prop-id-lbl span{font-weight:500;color:var(--muted)}
.prop-id-lbl input{display:block;width:100%;margin-top:6px;padding:11px 12px;border-radius:10px;box-sizing:border-box;
  background:var(--panel2);border:1px solid var(--border);color:var(--ink);font-family:var(--font);font-size:15px;outline:none}
.prop-id-lbl input:focus{border-color:#22c55e}
.prop-id-err{margin:12px 0 0;font-size:13px;color:#f87171;font-weight:600}
.prop-id-save{width:100%;margin-top:18px;padding:13px;border:0;border-radius:11px;background:#22c55e;color:#06280f;
  font-family:var(--font);font-size:15px;font-weight:800;cursor:pointer}
.prop-id-save:hover{background:#4ade80}
.prop-id-row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px;flex-wrap:wrap}
.prop-id-ghost{background:none;border:0;color:var(--muted);font-family:var(--font);font-size:13px;font-weight:600;cursor:pointer;padding:6px 2px}
.prop-id-ghost:hover{color:var(--ink)}
.prop-id-ghost.danger{color:#f87171}
@media(max-width:640px){.prop-id-chip{font-size:11.5px;padding:8px 11px;max-width:42vw}}
`;
