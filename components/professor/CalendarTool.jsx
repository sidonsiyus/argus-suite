"use client";

/*
 * Calendar — merged into the Instructor Console 2026-12-17 (maroon+gold ERP).
 * Month view over the rebuilt tables: timetable entries (schedules),
 * attendance marked/locked (attendance_days), tasks/events (tasks).
 * Click a day for detail; add a task/event inline; jump to Timetable or
 * Attendance for that day's full tools.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { dayKey, prettyDay } from "@/lib/professor";
import { getCalendarMonth } from "@/lib/calendar";
import { getDeliverablesRange, peekDeliverablesRange, prefetchDeliverablesRange } from "@/lib/deliverables";
import { addManual, setDone, deleteTask } from "@/lib/tasks";

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function monthWindow(anchor) {
  const y = anchor.getFullYear(), m = anchor.getMonth();
  const first = new Date(y, m, 1);
  const start = new Date(y, m, 1 - ((first.getDay() + 6) % 7)); // Monday on/before 1st
  const cells = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return { key: dayKey(d), date: d, inMonth: d.getMonth() === m };
  });
  return { cells, from: cells[0].key, to: cells[41].key };
}

export default function CalendarTool({ onGoto, refreshKey = 0 }) {
  const today = dayKey();
  const [anchor, setAnchor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [selected, setSelected] = useState(today);
  const [byDay, setByDay] = useState({});
  const [deliv, setDeliv] = useState(null); // { days, failed } | null = nothing cached yet
  const [delivLoading, setDelivLoading] = useState(true);
  const [delivError, setDelivError] = useState("");
  const [status, setStatus] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const { cells, from, to } = useMemo(() => monthWindow(anchor), [anchor]);
  const monthLabel = anchor.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  const load = useCallback(async () => {
    try {
      setByDay(await getCalendarMonth(from, to));
      setStatus("");
    } catch (e) {
      setStatus(e?.message || "Could not load calendar data.");
    }
  }, [from, to]);

  useEffect(() => { load(); }, [load]);

  // Deliverables sheet loads separately so a slow/unreadable sheet never
  // blocks the rest of the calendar.
  useEffect(() => {
    let live = true;
    // Instant paint from cache (memory/localStorage) while revalidating;
    // keep previous chips on month change instead of blanking.
    const peeked = peekDeliverablesRange(from, to);
    if (peeked) setDeliv(peeked);
    setDelivLoading(true);
    setDelivError("");
    getDeliverablesRange(from, to, { force: refreshKey > 0 })
      .then((v) => { if (live) { setDeliv(v); setDelivLoading(false); if (v.warning) setDelivError(v.warning); } })
      .catch((e) => { if (live) { setDelivLoading(false); if (!peeked) setDeliv({ days: {}, failed: [] }); setDelivError(e?.message || "Could not read the Deliverables sheet."); } });
    // Prefetch adjacent months so ‹ › navigation shows chips instantly.
    const prev = monthWindow(new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1));
    const next = monthWindow(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1));
    prefetchDeliverablesRange(prev.from, prev.to);
    prefetchDeliverablesRange(next.from, next.to);
    return () => { live = false; };
  }, [from, to, refreshKey, anchor]);

  const move = (n) => setAnchor((a) => new Date(a.getFullYear(), a.getMonth() + n, 1));
  const goToday = () => {
    const d = new Date();
    setAnchor(new Date(d.getFullYear(), d.getMonth(), 1));
    setSelected(today);
  };

  const sel = byDay[selected] || { schedule: [], attendance: null, tasks: [], mentor: [] };
  const selDeliv = deliv?.days?.[selected] || null;
  const manualTasks = sel.tasks.filter((t) => t.kind === "manual");
  const fixedTasks = sel.tasks.filter((t) => t.kind !== "manual");

  async function addEvent(e) {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title || busy) return;
    setBusy(true);
    try {
      await addManual(selected, { title });
      setNewTitle("");
      await load();
    } catch (err) {
      setStatus(err?.message || "Could not add event.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleTask(t) {
    try { await setDone(t.id, !t.done); await load(); }
    catch (err) { setStatus(err?.message || "Could not update task."); }
  }

  async function removeTask(t) {
    try { await deleteTask(t.id); await load(); }
    catch (err) { setStatus(err?.message || "Could not delete task."); }
  }

  return (
    <div className="cal-root">
      <div className="cal-head">
        <h2 className="cal-title">Calendar</h2>
        <div className="cal-nav">
          <button type="button" className="cal-btn" onClick={() => move(-1)} aria-label="Previous month">‹</button>
          <span className="cal-month">{monthLabel}</span>
          <button type="button" className="cal-btn" onClick={() => move(1)} aria-label="Next month">›</button>
          <button type="button" className="cal-btn gold" onClick={goToday}>Today</button>
        </div>
      </div>
      {status && <p className="cal-status" role="status">{status}</p>}
      <div className="cal-legend">
        <span><i className="cal-dot sched" /> Timetable</span>
        <span><i className="cal-dot att" /> Attendance marked</span>
        <span><i className="cal-dot task" /> Task / event</span>
        <span><i className="cal-dot mentor" /> Mentor OS</span>
        <span><i className="cal-dot deliv" /> Deliverables sheet</span>
        {delivLoading && <span>{deliv ? "Updating deliverables…" : "Loading deliverables…"}</span>}
        {delivError && <span className="cal-deliv-err">{delivError}</span>}
      </div>

      <div className="cal-grid" role="grid" aria-label={monthLabel}>
        {DOW.map((d) => <div key={d} className="cal-dow">{d}</div>)}
        {cells.map(({ key, date, inMonth }) => {
          const info = byDay[key];
          const nSched = info?.schedule?.length || 0;
          const nTasks = info?.tasks?.filter((t) => t.kind === "manual").length || 0;
          const nMentor = info?.mentor?.length || 0;
          const att = info?.attendance;
          const del = deliv?.days?.[key];
          return (
            <button
              key={key}
              type="button"
              role="gridcell"
              aria-label={prettyDay(key)}
              aria-current={key === today ? "date" : undefined}
              className={
                "cal-cell" +
                (inMonth ? "" : " out") +
                (key === today ? " today" : "") +
                (key === selected ? " sel" : "")
              }
              onClick={() => setSelected(key)}
            >
              <span className="cal-daynum">{date.getDate()}</span>
              <span className="cal-marks">
                {nSched > 0 && <span className="cal-chip sched">{nSched} class{nSched === 1 ? "" : "es"}</span>}
                {att && <span className="cal-chip att">{att.locked ? "Att ✓ locked" : "Att ✓"}</span>}
                {nTasks > 0 && <span className="cal-chip task">{nTasks} event{nTasks === 1 ? "" : "s"}</span>}
                {nMentor > 0 && <span className="cal-chip mentor">Mentor {nMentor}</span>}
                {del && <span className={"cal-chip deliv" + (del.filled === 8 ? " full" : del.filled === 0 ? " none" : "")}>Deliv {del.filled}/8</span>}
              </span>
            </button>
          );
        })}
      </div>

      <section className="cal-detail" aria-label={`Detail for ${prettyDay(selected)}`}>
        <div className="cal-detail-head">
          <h3>{prettyDay(selected)}{selected === today ? " · Today" : ""}</h3>
          <div className="cal-detail-actions">
            {onGoto && <button type="button" className="cal-btn" onClick={() => onGoto("timetable")}>Timetable</button>}
            {onGoto && <button type="button" className="cal-btn" onClick={() => onGoto("attendance")}>Attendance</button>}
          </div>
        </div>

        <h4>Timetable</h4>
        {sel.schedule.length ? (
          <ul className="cal-list">
            {sel.schedule.map((e, i) => (
              <li key={i}>
                <b>{e.subject || "Class"}</b>
                {e.time ? ` · ${e.time}` : ""}{e.group ? ` · ${e.group}` : ""}{e.room ? ` · ${e.room}` : ""}
              </li>
            ))}
          </ul>
        ) : <p className="cal-empty">No timetable saved for this day.</p>}

        <h4>Attendance</h4>
        <p className="cal-empty">
          {sel.attendance
            ? sel.attendance.locked ? "Marked and locked." : "Marked (not locked yet)."
            : "Not marked yet."}
        </p>

        <h4>Deliverables{selDeliv ? ` · ${selDeliv.filled}/8 slots filled` : ""}</h4>
        {deliv === null || (delivLoading && !selDeliv && !deliv?.failed?.includes(selected)) ? (
          <p className="cal-empty">Loading from the Deliverables sheet…</p>
        ) : delivError ? (
          <p className="cal-empty">{delivError}</p>
        ) : deliv?.failed?.includes(selected) ? (
          <p className="cal-empty">Couldn’t read this day from the Deliverables sheet — hit Refresh to retry.</p>
        ) : selDeliv ? (
          <ul className="cal-list cal-deliv-list">
            {selDeliv.slots.map((s, i) => (
              <li key={i} className={s.text ? "" : "empty"}>
                <span className="cal-deliv-time">{s.time}</span>
                <span className="cal-deliv-text">{s.text || "— empty —"}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="cal-empty">No deliverables tab for this day in the sheet.</p>
        )}

        <h4>Tasks &amp; events</h4>
        {manualTasks.length || fixedTasks.length ? (
          <ul className="cal-list">
            {[...manualTasks, ...fixedTasks].map((t) => (
              <li key={t.id} className={t.done ? "done" : ""}>
                <label>
                  <input type="checkbox" checked={!!t.done} onChange={() => toggleTask(t)} />{" "}
                  {t.title}{t.deadline ? ` · ${t.deadline}` : ""}
                </label>
                {t.kind === "manual" && (
                  <button type="button" className="cal-del" onClick={() => removeTask(t)} aria-label={`Delete ${t.title}`}>×</button>
                )}
              </li>
            ))}
          </ul>
        ) : <p className="cal-empty">Nothing scheduled.</p>}

        <h4>Mentor OS</h4>
        {sel.mentor?.length ? (
          <ul className="cal-list">
            {sel.mentor.map((m, i) => (
              <li key={i}>
                <span className={`cal-chip mentor`}>{m.kind}</span>
                <span>{m.label}{m.student ? ` — ${m.student}` : ""}</span>
              </li>
            ))}
          </ul>
        ) : <p className="cal-empty">No mentor sessions, milestones, internships or achievements this day.</p>}
        {onGoto && sel.mentor?.length > 0 && (
          <button type="button" className="cal-btn" style={{ marginTop: 8 }} onClick={() => onGoto("mentor")}>Open Mentor tab</button>
        )}

        <form className="cal-add" onSubmit={addEvent}>
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={`Add event on ${prettyDay(selected)}…`}
            aria-label="New event title"
          />
          <button type="submit" className="cal-btn gold" disabled={busy || !newTitle.trim()}>
            {busy ? "Adding…" : "Add event"}
          </button>
        </form>
      </section>

      <style>{CSS}</style>
    </div>
  );
}

const CSS = `
.cal-root{animation:icFade .25s ease both;color:var(--ink,#2b2118)}
.cal-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:8px}
.cal-title{font-family:Newsreader,Georgia,serif;font-size:24px;margin:0;color:var(--heading)}
.cal-nav{display:flex;align-items:center;gap:8px}
.cal-month{font-weight:700;min-width:150px;text-align:center;color:var(--heading)}
.cal-btn{border:1px solid var(--line-2,var(--line-2));background:var(--panel);border-radius:8px;padding:6px 12px;cursor:pointer;font:inherit;font-size:13px;color:var(--heading)}
.cal-btn:hover{background:var(--gold-soft)}
.cal-btn.gold{background:var(--primary-bg);color:var(--primary-ink);border-color:var(--accent-ink);border-bottom:2px solid var(--accent2);font-weight:600}
.cal-btn.gold:disabled{opacity:.55;cursor:default}
.cal-status{color:var(--red);font-size:13px}
.cal-legend{display:flex;gap:16px;flex-wrap:wrap;font-size:12px;color:var(--dim);margin-bottom:10px}
.cal-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px}
.cal-dot.sched{background:var(--primary-bg)}.cal-dot.att{background:var(--green)}.cal-dot.task{background:var(--accent2)}.cal-dot.mentor{background:var(--accent)}.cal-dot.deliv{background:var(--teal)}
.cal-deliv-err{color:var(--red)}
.cal-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}
.cal-dow{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--accent-ink);text-align:center;padding:4px 0}
.cal-cell{min-width:0;min-height:84px;text-align:left;vertical-align:top;background:var(--panel);border:1px solid var(--line,var(--line));border-radius:10px;padding:7px 8px;cursor:pointer;font:inherit;display:flex;flex-direction:column;gap:5px}
.cal-cell:hover{border-color:var(--accent2)}
.cal-cell.out{opacity:.45}
.cal-cell.today{border-color:var(--accent2);box-shadow:inset 0 0 0 1px var(--accent2)}
.cal-cell.sel{background:var(--gold-soft);border-color:var(--accent-ink)}
.cal-daynum{font-weight:700;font-size:14px;color:var(--heading)}
.cal-cell.today .cal-daynum{background:var(--primary-bg);color:var(--primary-ink);border-radius:50%;width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center}
.cal-marks{display:flex;flex-direction:column;gap:3px}
.cal-chip{font-size:10.5px;font-weight:600;border-radius:99px;padding:1px 7px;width:fit-content;max-width:100%;overflow-wrap:anywhere}
.cal-chip.sched{background:rgba(122,31,51,.1);color:var(--accent-ink)}
.cal-chip.att{background:rgba(46,125,82,.12);color:var(--green)}
.cal-chip.task{background:var(--gold-soft);color:var(--gold-ink)}
.cal-chip.mentor{background:var(--accent-soft);color:var(--accent-ink);text-transform:capitalize}
.cal-chip.deliv{background:rgba(107,124,141,.14);color:var(--teal-ink)}
.cal-chip.deliv.full{background:var(--green-soft);color:var(--green-ink)}
.cal-chip.deliv.none{background:var(--red-soft);color:var(--red-ink)}
.cal-deliv-list li{align-items:flex-start}
.cal-deliv-list li.empty{opacity:.55}
.cal-deliv-time{flex:0 0 92px;font-size:12px;font-weight:700;color:var(--teal-ink);padding-top:1px}
.cal-deliv-text{flex:1;min-width:0;overflow-wrap:anywhere}
.cal-detail{margin-top:16px;background:var(--panel);border:1px solid var(--line,var(--line));border-radius:14px;padding:16px}
.cal-detail-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.cal-detail h3{font-family:Newsreader,Georgia,serif;margin:0;font-size:19px;color:var(--heading)}
.cal-detail h4{margin:14px 0 6px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--accent-ink)}
.cal-detail-actions{display:flex;gap:8px}
.cal-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;font-size:13.5px}
.cal-list li{display:flex;align-items:center;gap:8px}
.cal-list li.done{opacity:.55;text-decoration:line-through}
.cal-del{border:none;background:transparent;color:var(--red);font-size:16px;cursor:pointer;padding:0 4px}
.cal-empty{color:var(--dim);font-size:13.5px;margin:0}
.cal-add{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}
.cal-add input{flex:1;min-width:200px;border:1px solid var(--line-2,var(--line-2));border-radius:8px;padding:8px 12px;font:inherit;font-size:13.5px;background:var(--panel)}
@media (max-width:640px){
  .cal-cell{min-height:58px;padding:5px}
  .cal-chip{font-size:9px;padding:1px 5px}
  .cal-month{min-width:120px}
}
`;
