"use client";

/*
 * AttendanceMark — ERP-style daily marking (maroon + gold, mock v4).
 * All-present default; tap P/A/L/OD toggles for exceptions only.
 * Draft auto-saves after edits; Save & Submit locks the day and syncs
 * to the Google Sheet via the existing writer (lib/attendance-sheets)
 * when connected. Export Excel (CSV) + Print included.
 * Absentee email panel below the table (shared AbsenteeEmail component,
 * also in Reports → Absentee List); sends from Sid's mailbox.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIES, CAT_BY_KEY, REASONS, catNeedsParent, catNeedsReason, coarseStatus,
  getRoster, getDayRecords, getDayMeta, saveDay, setDayLocked,
  getRangeRecords, isPresentish, dayKey, ATT_COHORT_CODE,
} from "@/lib/attendance";
import { prettyDay } from "@/lib/professor";
import { pushToSheet, writerConnected } from "@/lib/attendance-sheets";
import AbsenteeEmail from "@/components/professor/AbsenteeEmail";
import { getMhForm } from "@/lib/attendance-report";

const STATUS_BTNS = [
  { k: "present", label: "P", title: "Present" },
  { k: "unauth", label: "A", title: "Absent" },
  { k: "late", label: "L", title: "Late" },
  { k: "od", label: "OD", title: "On duty" },
];
const ABSENT_CATS = CATEGORIES.filter((c) => c.status === "absent");

function shiftDay(key, delta) {
  const d = new Date(key + "T12:00:00");
  d.setDate(d.getDate() + delta);
  return dayKey(d);
}

export default function AttendanceMark({ initialDay } = {}) {
  const [day, setDay] = useState(() => initialDay || dayKey());
  const [roster, setRoster] = useState([]);
  const [entries, setEntries] = useState({});
  const [semPct, setSemPct] = useState({});
  const [locked, setLocked] = useState(false);
  const [marked, setMarked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [msg, setMsg] = useState("");
  const [draftState, setDraftState] = useState(""); // "" | saving | saved HH:MM | failed
  const [query, setQuery] = useState("");
  const [showMailer, setShowMailer] = useState(false);
  const dirtyRef = useRef(false);
  const stateRef = useRef({});
  stateRef.current = { day, roster, entries, locked };

  const load = useCallback(async (forDay) => {
    setLoading(true); setError(""); setMsg(""); setDraftState("");
    dirtyRef.current = false;
    try {
      const [r, recs, meta] = await Promise.all([
        getRoster(), getDayRecords(forDay), getDayMeta(forDay),
      ]);
      const active = (r || []).filter((s) => s.is_active !== false);
      setRoster(active);
      const exc = {};
      Object.entries(recs || {}).forEach(([id, e]) => {
        if (e.cat && e.cat !== "present") exc[id] = e;
      });
      setEntries(exc);
      setMarked(Object.keys(recs || {}).length > 0);
      setLocked(meta?.locked === true);
      // semester % per student (best-effort; table still works without it)
      try {
        const rows = await getRangeRecords(shiftDay(dayKey(), -240), dayKey());
        const agg = {};
        rows.forEach((row) => {
          const a = agg[row.student_id] || (agg[row.student_id] = { total: 0, present: 0 });
          a.total++; if (isPresentish(row.status)) a.present++;
        });
        const pct = {};
        Object.entries(agg).forEach(([id, a]) => { pct[id] = a.total ? Math.round((a.present / a.total) * 100) : null; });
        setSemPct(pct);
      } catch { setSemPct({}); }
    } catch (e) {
      setError(e?.message || "Could not load attendance.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(day); }, [day, load]);

  const catOf = useCallback((id) => entries[id]?.cat || "present", [entries]);

  const counts = useMemo(() => {
    let absent = 0, late = 0, od = 0;
    roster.forEach((s) => {
      const c = catOf(s.id);
      if (c === "late") late++;
      else if (c === "od") od++;
      else if (c !== "present") absent++;
    });
    const present = roster.length - absent;
    return { absent, late, od, present, pct: roster.length ? Math.round((present / roster.length) * 1000) / 10 : 0 };
  }, [roster, catOf]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return roster;
    return roster.filter((s) =>
      (s.full_name || "").toLowerCase().includes(q) ||
      String(s.reg_no || "").toLowerCase().includes(q) ||
      String(s.sno) === q
    );
  }, [roster, query]);

  function fullEntries() {
    const { roster: r, entries: e } = stateRef.current;
    const all = {};
    r.forEach((s) => { all[s.id] = e[s.id] || { cat: "present" }; });
    return all;
  }

  // draft auto-save (debounced) after any edit
  useEffect(() => {
    if (!dirtyRef.current || locked || !roster.length) return;
    setDraftState("saving");
    const t = setTimeout(async () => {
      try {
        await saveDay(stateRef.current.day, fullEntries());
        dirtyRef.current = false;
        setMarked(true);
        setDraftState("saved " + new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }));
      } catch { setDraftState("failed"); }
    }, 1500);
    return () => clearTimeout(t);
  }, [entries, locked, roster.length]);

  function setEntry(id, patch) {
    if (locked) return;
    setEntries((prev) => {
      const next = { ...prev };
      const merged = { ...(next[id] || { cat: "present", reason: "", parent: false }), ...patch };
      if (merged.cat === "present") delete next[id];
      else next[id] = merged;
      return next;
    });
    dirtyRef.current = true;
    setMsg("");
  }

  async function syncSheet() {
    const coarse = {};
    roster.forEach((s) => { coarse[s.id] = coarseStatus(catOf(s.id)); });
    const res = await pushToSheet(day, roster, coarse, { dryRun: false });
    return `${res.sheetName}: ${res.present}P · ${res.absent}A · ${res.od}OD`;
  }

  async function submit() {
    setBusy(true); setMsg("");
    try {
      await saveDay(day, fullEntries());
      await setDayLocked(day, true);
      setLocked(true); setMarked(true); dirtyRef.current = false; setDraftState("");
      let note = `Submitted & locked — ${counts.present}/${roster.length} present (${counts.pct}%).`;
      if (writerConnected()) {
        setSyncing(true);
        try { note += ` Google Sheet synced ✓ ${await syncSheet()}`; }
        catch (e) { note += ` Sheet sync failed: ${e?.message || "check writer settings in Reports → Roster/Mark day."}`; }
        finally { setSyncing(false); }
      } else {
        note += " Google Sheet writer not connected — connect it in Reports → Mark day to auto-sync.";
      }
      setMsg(note);
    } catch (e) {
      setMsg(e?.message || "Submit failed — try again.");
    } finally { setBusy(false); }
  }

  async function manualSync() {
    setSyncing(true); setMsg("Writing to Google Sheet…");
    try { setMsg(`Pushed ✓ ${await syncSheet()}`); }
    catch (e) { setMsg(e?.message || "Sheet push failed."); }
    finally { setSyncing(false); }
  }

  async function unlock() {
    setBusy(true);
    try { await setDayLocked(day, false); setLocked(false); setMsg("Unlocked — edit and re-submit."); }
    catch (e) { setMsg(e?.message || "Could not unlock."); }
    finally { setBusy(false); }
  }

  function exportExcel() {
    const rows = [["S.No", "Reg No", "Student Name", "Status", "Category", "Reason", "Sem %"]];
    roster.forEach((s) => {
      const c = catOf(s.id);
      rows.push([s.sno ?? "", s.reg_no ?? "", s.full_name ?? "",
        c === "present" ? "P" : c === "late" ? "L" : c === "od" ? "OD" : "A",
        (CAT_BY_KEY[c] || {}).label || c, entries[s.id]?.reason || "",
        semPct[s.id] ?? ""]);
    });
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    a.download = `attendance-${day}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const isToday = day === dayKey();

  return (
    <div className="am">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className="am-selectors">
        <label>Class
          <select value={ATT_COHORT_CODE} disabled>
            <option value={ATT_COHORT_CODE}>B.Sc Aero II-A · Sem IV · AY 2026–27 ({ATT_COHORT_CODE})</option>
          </select>
        </label>
        <label>Date
          <span className="am-datewrap">
            <button className="erp-btn sm" onClick={() => setDay(shiftDay(day, -1))} aria-label="Previous day">‹</button>
            <input type="date" value={day} max={dayKey()} onChange={(e) => e.target.value && setDay(e.target.value)} />
            <button className="erp-btn sm" onClick={() => setDay(shiftDay(day, 1))} disabled={isToday} aria-label="Next day">›</button>
            {!isToday && <button className="erp-btn sm" onClick={() => setDay(dayKey())}>Today</button>}
          </span>
        </label>
        <label>Session
          {/* Full Day only for now: schema stores one record per student
              per day. FN/AN split is future work (Sid, 2026-12-17). */}
          <select value="Full Day" disabled>
            <option>Full Day</option>
          </select>
        </label>
        <label className="am-searchwrap">Search
          <input placeholder="Name, reg no or S.No…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>

      <div className="am-summary">
        <div><b>{roster.length}</b><small>Total</small></div>
        <div><b className="ok">{counts.present}</b><small>Present</small></div>
        <div><b className="bad">{counts.absent}</b><small>Absent</small></div>
        <div><b>{counts.late}</b><small>Late</small></div>
        <div><b>{counts.od}</b><small>OD</small></div>
        <div><b>{counts.pct}%</b><small>{prettyDay(day)}{locked ? " · locked" : marked ? " · draft saved" : " · not marked"}</small></div>
        <div className="am-draft">
          {draftState === "saving" && "Saving draft…"}
          {draftState.startsWith("saved") && `Draft auto-saved ${draftState.slice(6)}`}
          {draftState === "failed" && "Draft auto-save failed"}
        </div>
      </div>

      {msg && <p className="am-msg">{msg}</p>}

      {loading ? <p className="am-empty">Loading roster…</p>
      : error ? (
        <div className="am-empty">
          <b>Attendance data isn't available yet.</b>
          <p>The roster and attendance tables are being restored on the Argus-suite project. Once the data import finishes, marking will appear here.</p>
          <button className="erp-btn sm" onClick={() => load(day)}>Retry</button>
        </div>
      ) : roster.length === 0 ? (
        <div className="am-empty">
          <b>No students on the roster yet.</b>
          <p>Once the class roster is imported, daily marking takes under a minute from this screen.</p>
          <button className="erp-btn sm" onClick={() => load(day)}>Retry</button>
        </div>
      ) : (
        <>
          <div className="am-tablewrap">
            <table className="am-table">
              <thead>
                <tr><th>S.No</th><th>Reg No</th><th>Student Name</th><th>Status</th><th>Reason</th><th>Sem %</th></tr>
              </thead>
              <tbody>
                {visible.map((s) => {
                  const cat = catOf(s.id);
                  const isAbsent = cat !== "present" && cat !== "late" && cat !== "od";
                  const pct = semPct[s.id];
                  return (
                    <tr key={s.id} className={cat !== "present" ? "exc" : ""}>
                      <td className="num">{s.sno ?? "·"}</td>
                      <td className="mono">{s.reg_no || "—"}</td>
                      <td className="name">{s.full_name}</td>
                      <td>
                        <span className="am-toggle" role="group" aria-label={`Status for ${s.full_name}`}>
                          {STATUS_BTNS.map((b) => {
                            const on = b.k === "unauth" ? isAbsent : cat === b.k;
                            return (
                              <button key={b.k} title={b.title} disabled={locked}
                                className={"am-tbtn " + b.k + (on ? " on" : "")}
                                onClick={() => setEntry(s.id, { cat: b.k })}>{b.label}</button>
                            );
                          })}
                        </span>
                        {isAbsent && (
                          <select className="am-cat" value={cat} disabled={locked} aria-label="Absence category"
                            onChange={(e) => setEntry(s.id, { cat: e.target.value })}>
                            {ABSENT_CATS.map((c) => <option key={c.k} value={c.k}>{c.short}</option>)}
                          </select>
                        )}
                      </td>
                      <td>
                        {(catNeedsReason(cat) || isAbsent) ? (
                          <span className="am-reason">
                            <select value={entries[s.id]?.reason || ""} disabled={locked}
                              onChange={(e) => setEntry(s.id, { reason: e.target.value })}>
                              <option value="">Select reason…</option>
                              {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
                            </select>
                            {catNeedsParent(cat) && (
                              <label className="am-parent">
                                <input type="checkbox" checked={!!entries[s.id]?.parent} disabled={locked}
                                  onChange={(e) => setEntry(s.id, { parent: e.target.checked })} /> Parent contacted
                              </label>
                            )}
                          </span>
                        ) : <span className="am-dash">—</span>}
                      </td>
                      <td className={"num" + (pct != null && pct < 75 ? " low" : "")}>{pct != null ? pct + "%" : "—"}</td>
                    </tr>
                  );
                })}
                {visible.length === 0 && <tr><td colSpan={6} className="am-nomatch">No student matches “{query}”.</td></tr>}
              </tbody>
            </table>
          </div>

          <div className="am-footer">
            <div className="am-foot-left">
              <button className="erp-btn" onClick={exportExcel}>Export Excel</button>
              <button className="erp-btn" onClick={() => window.print()}>Print</button>
              <button className="erp-btn" onClick={manualSync} disabled={syncing || busy}>
                {syncing ? "Syncing…" : "Sync to Google Sheet"}
              </button>
              <button className="erp-btn" onClick={() => setShowMailer((v) => !v)} aria-expanded={showMailer}>
                ✉ Email absentees{counts.absent ? ` (${counts.absent})` : ""}
              </button>
            </div>
            {locked
              ? <button className="erp-btn" onClick={unlock} disabled={busy}>Unlock to edit</button>
              : <button className="erp-btn submit" onClick={submit} disabled={busy || syncing}>
                  {busy ? "Submitting…" : "Save & Submit"}
                </button>}
          </div>
          {showMailer && (
            marked
              ? <AbsenteeEmail day={day} roster={roster} recs={entries} form={getMhForm()} semPct={semPct} />
              : <p className="am-msg">Mark and save attendance first (draft auto-saves after edits), then email absentees from here.</p>
          )}
          <p className="am-hint">
            Everyone is Present by default — tap A / L / OD only for exceptions. Drafts auto-save;
            Save &amp; Submit locks the day{writerConnected() ? " and syncs the Google Sheet" : ""}.
            Absentee report: Reports → Absentee List.
          </p>
        </>
      )}
    </div>
  );
}

const CSS = `
.am{animation:icFade .25s ease}
.am-selectors{display:flex;gap:14px;flex-wrap:wrap;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:14px 16px;margin-bottom:14px}
.am-selectors label{display:flex;flex-direction:column;gap:5px;font-size:11px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--dim)}
.am-selectors select,.am-selectors input{background:var(--panel);border:1px solid var(--line-2);color:var(--ink);border-radius:7px;padding:8px 10px;font-size:13.5px;font-family:var(--sans);text-transform:none;letter-spacing:0}
.am-datewrap{display:flex;gap:6px;align-items:center}
.am-searchwrap{flex:1;min-width:180px}
.am-summary{display:flex;align-items:center;gap:30px;flex-wrap:wrap;background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--accent2);border-radius:10px;padding:14px 18px;margin-bottom:14px}
.am-summary b{font-size:23px;font-weight:700;display:block;line-height:1.1;color:var(--heading)}
.am-summary b.ok{color:var(--green)}.am-summary b.bad{color:var(--red)}
.am-summary small{color:var(--dim);font-size:11.5px}
.am-draft{margin-left:auto;color:var(--dim);font-size:12.5px;font-style:italic}
.am-msg{background:var(--gold-soft);border:1px solid var(--line-2);color:var(--gold-ink);border-radius:8px;padding:11px 14px;font-size:13.5px;margin:0 0 14px}
.am-empty{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:26px;color:var(--dim);font-size:14px}
.am-empty b{color:var(--ink);display:block;margin-bottom:6px;font-size:15px}
.am-empty p{margin:0 0 14px;max-width:56ch;line-height:1.55}
.am-tablewrap{background:var(--panel);border:1px solid var(--line);border-radius:10px;overflow-x:auto}
.am-table{width:100%;border-collapse:collapse;font-size:13.5px;min-width:760px}
.am-table thead th{background:var(--bar-bg);color:var(--bar-ink);text-align:left;font-size:11.5px;letter-spacing:.07em;text-transform:uppercase;font-weight:650;padding:11px 12px;border-bottom:2px solid var(--accent2)}
.am-table td{padding:8px 12px;border-top:1px solid var(--line);vertical-align:middle}
.am-table tbody tr:nth-child(even){background:var(--panel-2)}
.am-table tbody tr.exc{background:var(--gold-soft)}
.am-table .num{text-align:center;font-variant-numeric:tabular-nums}
.am-table .num.low{color:var(--red);font-weight:700}
.am-table .mono{font-family:var(--mono);font-size:12px;color:var(--dim)}
.am-table .name{font-weight:550}
.am-toggle{display:inline-flex;border:1px solid var(--line-2);border-radius:8px;overflow:hidden}
.am-tbtn{background:var(--panel);border:none;border-right:1px solid var(--line);padding:9px 13px;font-size:13px;font-weight:700;color:var(--faint);min-height:42px;min-width:44px;transition:.12s}
.am-tbtn:last-child{border-right:none}
.am-tbtn:hover:not(:disabled){background:var(--panel-2);color:var(--ink)}
.am-tbtn.on.present{background:var(--green);color:var(--on-bright)}
.am-tbtn.on.unauth{background:var(--red);color:#fff}
.am-tbtn.on.late{background:var(--gold-soft);color:var(--gold-ink)}
.am-tbtn.on.od{background:var(--teal);color:#ffffff}
.am-tbtn:disabled{opacity:.55;cursor:default}
.am-cat{margin-left:8px;border:1px solid var(--line-2);border-radius:7px;padding:8px 6px;font-size:12.5px;background:var(--panel);color:var(--ink)}
.am-reason{display:flex;flex-direction:column;gap:6px}
.am-reason select{border:1px solid var(--line-2);border-radius:7px;padding:8px;font-size:13px;background:var(--panel);color:var(--ink);max-width:250px}
.am-parent{font-size:12px;color:var(--dim);display:flex;gap:6px;align-items:center}
.am-dash{color:var(--faint)}
.am-nomatch{text-align:center;color:var(--dim);padding:22px!important}
.am-footer{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin-top:16px}
.am-foot-left{display:flex;gap:10px;flex-wrap:wrap}
.am-hint{color:var(--dim);font-size:12.5px;margin:12px 2px 0;line-height:1.55}
@media print{.ic-rail,.am-selectors,.am-footer,.am-hint,.ic-seg{display:none!important}}
`;
