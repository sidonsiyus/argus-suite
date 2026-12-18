"use client";

/*
 * Instructor Console — Dashboard greeting / command-centre panel
 * (2026-12-17, Sid: "where it say good afternoon that part").
 * Rich header: greeting + today summary cards, 14-day attendance trend,
 * watch list and quick actions. Real data via existing faculty-RLS layer;
 * every source fails soft so a new semester shows graceful empty states.
 */
import { useEffect, useMemo, useState } from "react";
import { dayKey, getSchedule } from "@/lib/professor";
import { getRoster, getDayMeta, getRangeRecords, isPresentish, CAT_BY_KEY } from "@/lib/attendance";
import { listAllTasks } from "@/lib/tasks";
import { getMentorRange } from "@/lib/calendar";
import { supabase, supabaseConfigured } from "@/lib/supabase";

function greetingFor(hour) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
function firstName(session) {
  const meta = session?.user?.user_metadata || {};
  const full = meta.full_name || meta.name;
  return full ? String(full).trim().split(/\s+/)[0] : "Siddarth";
}
/* "09.30-10.20" / "1.30-2.15" → start/end minutes (1–7 = afternoon). */
function parseRange(timeStr) {
  const parts = String(timeStr || "").split("-").map((s) => s.trim()).filter(Boolean);
  const mins = (s) => {
    const m = String(s || "").match(/(\d{1,2})[.:](\d{2})/);
    if (!m) return null;
    let h = +m[1];
    if (h >= 1 && h <= 7) h += 12;
    return h * 60 + (+m[2]);
  };
  if (!parts.length) return null;
  const start = mins(parts[0]);
  const end = parts[1] ? mins(parts[1]) : null;
  return start == null ? null : { start, end: end == null ? start + 50 : end };
}
const pct1 = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null);
const fmtDay = (key) => {
  const [y, m, d] = String(key).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};
const parseKey = (key) => { const [y, m, d] = String(key).split("-").map(Number); return new Date(y, m - 1, d, 12); };
const shiftKey = (key, delta) => { const d = parseKey(key); d.setDate(d.getDate() + delta); return dayKey(d); };
/* Relative time in IST for the activity feed. */
function relTime(iso) {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "";
  const mins = Math.round((Date.now() - t) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}
const istStamp = (iso) => new Date(iso).toLocaleString("en-IN", {
  day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata",
});
/* Fail-soft table read for activity sources. */
const soft = (q) => (supabaseConfigured && supabase
  ? q.then((r) => (r.error ? null : r.data || [])).catch(() => null)
  : Promise.resolve(null));

export default function DashboardHome({ session, refreshKey = 0, onGoto }) {
  const [now, setNow] = useState(() => new Date());
  const [data, setData] = useState(null); // null = loading

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const today = dayKey();
      const in7 = dayKey(new Date(Date.now() + 7 * 86400000));
      const [roster, meta, range, schedule, tasks, mentor, help,
        actDays, actEmails, actSessions, actTasks] = await Promise.all([
        getRoster().catch(() => null),
        getDayMeta(today).catch(() => null),
        getRangeRecords("2000-01-01", today).catch(() => null),
        getSchedule(today).catch(() => null),
        listAllTasks().catch(() => null),
        getMentorRange(today, in7).catch(() => null),
        supabaseConfigured && supabase
          ? supabase.from("student_profiles").select("student_id, mentor_help_needed")
              .not("mentor_help_needed", "is", null).neq("mentor_help_needed", "")
              .then((r) => (r.error ? null : r.data || [])).catch(() => null)
          : Promise.resolve(null),
        // Recent-activity sources (derived, no activity_log table).
        soft(supabase?.from("attendance_days").select("day, locked, updated_at")
          .order("updated_at", { ascending: false }).limit(10)),
        soft(supabase?.from("absentee_email_log")
          .select("student_id, day, recipient_type, status, created_at")
          .order("created_at", { ascending: false }).limit(40)),
        soft(supabase?.from("sessions")
          .select("id, student_id, session_date, focus_area, status, created_at")
          .order("created_at", { ascending: false }).limit(10)),
        soft(supabase?.from("tasks").select("id, title, kind, done, created_at, updated_at")
          .order("updated_at", { ascending: false, nullsFirst: false }).limit(15)),
      ]);
      if (alive) setData({ today, roster, meta, range, schedule, tasks, mentor, help, actDays, actEmails, actSessions, actTasks });
    })();
    return () => { alive = false; };
  }, [refreshKey]);

  const view = useMemo(() => {
    if (!data) return null;
    const { today, roster, meta, range, schedule, tasks, mentor, help } = data;
    const active = (roster || []).filter((s) => s.is_active !== false);
    const byId = Object.fromEntries(active.map((s) => [s.id, s]));
    const rows = (range || []).filter((r) => byId[r.student_id]);

    // Per-day + per-student rollups from one range read.
    const byDay = {}, byStudent = {};
    for (const r of rows) {
      const d = byDay[r.day] ||= { day: r.day, total: 0, present: 0 };
      d.total += 1; if (isPresentish(r.status)) d.present += 1;
      const s = byStudent[r.student_id] ||= { days: 0, present: 0, absences: [] };
      s.days += 1;
      if (isPresentish(r.status)) s.present += 1;
      else s.absences.push(r);
    }
    const markedDays = Object.values(byDay).sort((a, b) => a.day.localeCompare(b.day));
    const trend = markedDays.slice(-14).map((d) => ({ ...d, pct: pct1(d.present, d.total) }));
    const semPresent = markedDays.reduce((a, d) => a + d.present, 0);
    const semTotal = markedDays.reduce((a, d) => a + d.total, 0);
    const todayRec = byDay[today] || null;

    const watch = active
      .map((s) => {
        const a = byStudent[s.id];
        const pct = a && a.days ? pct1(a.present, a.days) : null;
        return { ...s, pct, days: a?.days || 0 };
      })
      .filter((s) => s.pct != null && s.pct < 75)
      .sort((a, b) => a.pct - b.pct);

    const recentAbsentees = rows
      .filter((r) => !isPresentish(r.status))
      .sort((a, b) => b.day.localeCompare(a.day))
      .slice(0, 5)
      .map((r) => ({ ...r, name: byId[r.student_id]?.full_name || "Student" }));

    const classes = (schedule?.entries || []).filter((e) => e.subject || e.time)
      .map((e) => ({ ...e, range: parseRange(e.time) }))
      .sort((a, b) => (a.range?.start ?? 9999) - (b.range?.start ?? 9999));
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const current = classes.find((c) => c.range && nowMins >= c.range.start && nowMins < c.range.end) || null;
    const next = classes.find((c) => c.range && c.range.start > nowMins) || null;

    const openTasks = (tasks || []).filter((t) => !t.done && t.day && t.day <= today);

    /* ── Attendance heatmap: last 30 days, Mon–Sun calendar rows ── */
    const heatStart = shiftKey(today, -29);
    const startDow = (parseKey(heatStart).getDay() + 6) % 7; // Mon = 0
    const gridStart = shiftKey(heatStart, -startDow);
    const heatCells = [];
    for (let i = 0; i < 42; i++) {
      const key = shiftKey(gridStart, i);
      if (key > shiftKey(today, 6)) break;
      const rec = byDay[key] || null;
      const dow = parseKey(key).getDay();
      heatCells.push({
        key, dateNum: parseKey(key).getDate(),
        inRange: key >= heatStart && key <= today,
        future: key > today,
        weekend: dow === 0 || dow === 6,
        present: rec?.present ?? null, total: rec?.total ?? null,
        pct: rec ? pct1(rec.present, rec.total) : null,
      });
      if (key >= today && dow === 0) break; // end on Sunday of current week
    }
    const heatMarked = heatCells.filter((c) => c.inRange && c.pct != null);
    const heatAvg = heatMarked.length
      ? pct1(heatMarked.reduce((a, c) => a + c.present, 0), heatMarked.reduce((a, c) => a + c.total, 0)) : null;
    const heatWeakest = heatMarked.length
      ? heatMarked.reduce((a, c) => (c.pct < a.pct ? c : a)) : null;

    /* ── Recent activity feed: derived from existing tables ── */
    const { actDays, actEmails, actSessions, actTasks } = data;
    const activity = [];
    for (const d of actDays || []) {
      if (!d.updated_at) continue;
      activity.push({
        id: "att-" + d.day, at: d.updated_at, kind: "attendance", tab: "attendance", day: d.day,
        title: d.locked ? `Attendance submitted — ${fmtDay(d.day)}` : `Attendance draft saved — ${fmtDay(d.day)}`,
      });
    }
    const emailGroups = {};
    for (const e of actEmails || []) {
      const bucket = Math.floor(new Date(e.created_at).getTime() / 600000); // 10-min send batch
      const k = `${e.day}|${e.status}|${bucket}`;
      const g = emailGroups[k] ||= { day: e.day, status: e.status, at: e.created_at, students: new Set() };
      g.students.add(e.student_id);
      if (e.created_at > g.at) g.at = e.created_at;
    }
    for (const [k, g] of Object.entries(emailGroups)) {
      const n = g.students.size;
      activity.push({
        id: "mail-" + k, at: g.at, kind: "email", tab: "report-absentees",
        title: g.status === "sent"
          ? `Absentee email${n === 1 ? "" : "s"} sent — ${n} student${n === 1 ? "" : "s"} (${fmtDay(g.day)})`
          : `Absentee email failed — ${n} student${n === 1 ? "" : "s"} (${fmtDay(g.day)})`,
      });
    }
    for (const s of actSessions || []) {
      const name = byId[s.student_id]?.full_name;
      activity.push({
        id: "ses-" + s.id, at: s.created_at, kind: "mentor", tab: "mentor",
        title: s.status === "PLANNED"
          ? `Mentor session scheduled${name ? ` — ${name}` : ""} (${fmtDay(s.session_date)})`
          : `Mentor session logged${name ? ` — ${name}` : ""}${s.focus_area ? ` · ${s.focus_area}` : ""}`,
      });
    }
    for (const t of actTasks || []) {
      const at = t.done ? (t.updated_at || t.created_at) : t.created_at;
      if (!at || !t.title) continue;
      activity.push({
        id: "task-" + t.id + (t.done ? "-done" : ""), at, kind: "task", tab: "tasks",
        title: t.done ? `Task completed — ${t.title}` : `Task added — ${t.title}`,
      });
    }
    activity.sort((a, b) => String(b.at).localeCompare(String(a.at)));

    return {
      heatCells, heatMarked: heatMarked.length, heatAvg, heatWeakest,
      activity: activity.slice(0, 15),
      activityOk: [actDays, actEmails, actSessions, actTasks].some((x) => x != null),
      active, meta, trend, markedDays: markedDays.length,
      semPct: pct1(semPresent, semTotal), todayRec,
      watch, recentAbsentees, classes, current, next,
      tasksDue: tasks ? openTasks.length : null,
      tasksOverdue: openTasks.filter((t) => t.day < today).length,
      mentorSessions: mentor ? mentor.filter((m) => m.kind === "session") : null,
      helpCount: help ? help.filter((h) => byId[h.student_id]).length : null,
      rosterOk: roster != null, rangeOk: range != null,
    };
  }, [data, now]);

  const dateLine = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const go = (tab) => () => onGoto && onGoto(tab);
  const maxTrend = 100;

  return (
    <div className="dh">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <header className="dh-hero">
        <div className="dh-hero-main">
          <p className="dh-eyebrow">{dateLine}</p>
          <h1>{greetingFor(now.getHours())}, {firstName(session)}.</h1>
          <p className="dh-sub">B.Sc Aeronautical Science II-A · Sem IV · Even Semester · AY 2026–27</p>
        </div>
        <div className="dh-actions" aria-label="Quick actions">
          <button className="dh-act primary" onClick={go("attendance")}>Mark attendance</button>
          <button className="dh-act" onClick={go("report-absentees")}>Email absentees</button>
          <button className="dh-act" onClick={go("tasks")}>Add task</button>
          <button className="dh-act" onClick={go("calendar")}>Calendar</button>
          <button className="dh-act" onClick={go("assistant")}>AI Assistant</button>
        </div>
      </header>

      {!view ? <p className="dh-loading">Loading today's summary…</p> : (
        <>
          <section className="dh-cards" aria-label="Today summary">
            <button className="dh-card" onClick={go("attendance")}>
              <span className="dh-k">Attendance today</span>
              {!view.rosterOk || !view.rangeOk ? <><b>Unavailable</b><small>Could not load attendance data</small></>
                : view.active.length === 0 ? <><b>No roster yet</b><small>Import pending</small></>
                : view.todayRec ? <>
                    <b>{view.todayRec.present}/{view.active.length} present · {pct1(view.todayRec.present, view.active.length)}%</b>
                    <small>{view.active.length - view.todayRec.present} absent · {view.meta?.locked ? "submitted & locked" : "draft saved, not submitted"}</small>
                  </>
                : <><b>Not marked</b><small>{view.active.length} students · tap to mark now</small></>}
            </button>

            <button className="dh-card" onClick={go("timetable")}>
              <span className="dh-k">Timetable</span>
              {view.current ? <><b>Now: {view.current.subject || "Class"}</b>
                  <small>{view.current.time}{view.current.room ? ` · ${view.current.room}` : ""}{view.next ? ` · next ${view.next.subject || "class"} ${view.next.time || ""}` : ""}</small></>
                : view.next ? <><b>Next: {view.next.subject || "Class"}</b>
                    <small>{view.next.time}{view.next.room ? ` · ${view.next.room}` : ""} · {view.classes.length} {view.classes.length === 1 ? "class" : "classes"} today</small></>
                : view.classes.length ? <><b>{view.classes.length} {view.classes.length === 1 ? "class" : "classes"} today</b><small>All done for today</small></>
                : <><b>Nothing set</b><small>Add today's timetable</small></>}
            </button>

            <button className="dh-card" onClick={go("tasks")}>
              <span className="dh-k">Tasks due</span>
              {view.tasksDue == null ? <><b>—</b><small>Could not load tasks</small></>
                : <><b>{view.tasksDue} due</b>
                    <small>{view.tasksOverdue ? `${view.tasksOverdue} overdue` : "Nothing overdue"}</small></>}
            </button>

            <button className="dh-card" onClick={go("mentor")}>
              <span className="dh-k">Mentor · next 7 days</span>
              {view.mentorSessions == null ? <><b>—</b><small>Could not load mentor sessions</small></>
                : <><b>{view.mentorSessions.length} {view.mentorSessions.length === 1 ? "session" : "sessions"}</b>
                    <small>{view.mentorSessions[0]
                      ? `${fmtDay(view.mentorSessions[0].day)}${view.mentorSessions[0].student ? ` · ${view.mentorSessions[0].student}` : ""}`
                      : "None scheduled this week"}</small></>}
            </button>
          </section>

          <div className="dh-grid">
            <section className="dh-panel">
              <div className="dh-panel-h">
                <h2>Attendance trend</h2>
                <span className="dh-panel-note">
                  {view.semPct != null ? `Semester average ${view.semPct}% · ${view.markedDays} marked ${view.markedDays === 1 ? "day" : "days"}` : "New semester"}
                </span>
              </div>
              {view.trend.length ? (
                <div className="dh-chart" role="img"
                  aria-label={`Attendance percentage for the last ${view.trend.length} marked days`}>
                  {view.trend.map((d) => (
                    <div className="dh-bar-wrap" key={d.day} title={`${fmtDay(d.day)} · ${d.present}/${d.total} · ${d.pct}%`}>
                      <span className="dh-bar-pct">{Math.round(d.pct)}</span>
                      <div className="dh-bar-track">
                        <div className={"dh-bar" + (d.pct < 75 ? " low" : "")}
                          style={{ height: `${Math.max(4, (d.pct / maxTrend) * 100)}%` }} />
                      </div>
                      <span className="dh-bar-day">{fmtDay(d.day)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="dh-empty">No attendance marked yet this semester. Mark the first day and the trend will appear here.</p>
              )}
              {view.classes.length > 0 && (
                <>
                  <h3 className="dh-h3">Today's classes</h3>
                  <ul className="dh-classes">
                    {view.classes.map((e, i) => (
                      <li key={i} className={view.current === e ? "now" : ""}>
                        <span className="dh-class-time">{e.time || "—"}</span>
                        <span className="dh-class-sub">{e.subject || "Class"}</span>
                        {e.group && <span className="dh-tag">{e.group}</span>}
                        {e.room && <span className="dh-tag">{e.room}</span>}
                        {view.current === e && <span className="dh-tag now-tag">Now</span>}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>

            <section className="dh-panel">
              <div className="dh-panel-h">
                <h2>Watch list</h2>
                <button className="dh-link" onClick={go("students")}>Open Students ›</button>
              </div>
              <p className="dh-watch-summary">
                <b>{view.watch.length}</b> below 75%
                {view.helpCount != null && <> · <b>{view.helpCount}</b> mentor help needed</>}
              </p>
              {view.watch.length ? (
                <ul className="dh-watch">
                  {view.watch.slice(0, 5).map((s) => (
                    <li key={s.id}>
                      <button className="dh-watch-row" onClick={go("students")}>
                        <span className="dh-watch-name">{s.full_name}</span>
                        <span className="dh-watch-reg">{s.reg_no}</span>
                        <b className="dh-watch-pct">{s.pct}%</b>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="dh-empty">{view.markedDays
                  ? "Nobody below 75% — good shape."
                  : "Watch list appears once attendance marking starts."}</p>
              )}
              <h3 className="dh-h3">Recent absentees</h3>
              {view.recentAbsentees.length ? (
                <ul className="dh-abs">
                  {view.recentAbsentees.map((r, i) => (
                    <li key={r.student_id + r.day + i}>
                      <button className="dh-watch-row" onClick={go("report-absentees")}>
                        <span className="dh-watch-name">{r.name}</span>
                        <span className="dh-watch-reg">
                          {fmtDay(r.day)}{r.absence_type && CAT_BY_KEY[r.absence_type] ? ` · ${CAT_BY_KEY[r.absence_type].short}` : ""}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="dh-empty">No absences recorded yet.</p>}
              <button className="dh-link" onClick={go("mentor")}>Mentor overview ›</button>
            </section>
          </div>

          <div className="dh-grid dh-grid-2">
            <section className="dh-panel">
              <div className="dh-panel-h">
                <h2>Attendance heatmap</h2>
                <span className="dh-panel-note">
                  {view.heatMarked
                    ? `Last 30 days · ${view.heatMarked} marked · avg ${view.heatAvg}%${view.heatWeakest && view.heatWeakest.pct < 85 ? ` · weakest ${fmtDay(view.heatWeakest.key)} ${view.heatWeakest.pct}%` : ""}`
                    : "Last 30 days"}
                </span>
              </div>
              {view.heatMarked ? (
                <>
                  <div className="dh-heat" role="grid" aria-label="Daily attendance percentage, last 30 days">
                    {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                      <span className="dh-heat-dow" key={i} aria-hidden>{d}</span>
                    ))}
                    {view.heatCells.map((c) => {
                      const cls = !c.inRange || c.future ? "blank"
                        : c.pct == null ? (c.weekend ? "weekend" : "unmarked")
                        : c.pct < 75 ? "weak-red" : c.pct < 85 ? "weak-amber"
                        : c.pct < 90 ? "l1" : c.pct < 95 ? "l2" : "l3";
                      const label = c.pct != null
                        ? `${fmtDay(c.key)} · ${c.present}/${c.total} present · ${c.pct}%`
                        : c.future || !c.inRange ? fmtDay(c.key)
                        : `${fmtDay(c.key)} · ${c.weekend ? "weekend / no class" : "not marked"}`;
                      return (
                        <button key={c.key} type="button" disabled={!c.inRange}
                          className={"dh-heat-cell " + cls + (c.key === data.today ? " today" : "")}
                          title={label} aria-label={label + (c.inRange ? ". Open attendance for this day." : "")}
                          onClick={() => onGoto && onGoto("attendance", { day: c.key })}>
                          <span className="dh-heat-date">{c.dateNum}</span>
                          {c.pct != null && <span className="dh-heat-pct">{Math.round(c.pct)}</span>}
                        </button>
                      );
                    })}
                  </div>
                  <div className="dh-heat-legend" aria-hidden>
                    <span>Weaker</span>
                    <span className="dh-heat-sw weak-red" /><span className="dh-heat-sw weak-amber" />
                    <span className="dh-heat-sw l1" /><span className="dh-heat-sw l2" /><span className="dh-heat-sw l3" />
                    <span>Stronger</span>
                    <span className="dh-heat-sw weekend" /><span>Weekend / no class</span>
                    <span className="dh-heat-sw unmarked" /><span>Not marked</span>
                  </div>
                  <p className="dh-heat-hint">Tap a day to open it in Attendance. Days under 85% are highlighted amber, under 75% red.</p>
                </>
              ) : (
                <p className="dh-empty">No attendance marked in the last 30 days yet. Once marking starts, each day will light up here — weak days stand out at a glance.</p>
              )}
            </section>

            <section className="dh-panel">
              <div className="dh-panel-h">
                <h2>Recent activity</h2>
                <span className="dh-panel-note">Across the console</span>
              </div>
              {view.activity.length ? (
                <ul className="dh-feed">
                  {view.activity.map((a) => (
                    <li key={a.id}>
                      <button className="dh-feed-row" onClick={() => onGoto && onGoto(a.tab, a.day ? { day: a.day } : undefined)}
                        title={`${a.title} · ${istStamp(a.at)} IST`}>
                        <span className={"dh-feed-dot " + a.kind} aria-hidden>
                          {a.kind === "attendance" ? "✓" : a.kind === "email" ? "✉" : a.kind === "mentor" ? "◉" : "☑"}
                        </span>
                        <span className="dh-feed-title">{a.title}</span>
                        <span className="dh-feed-when">{relTime(a.at)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="dh-empty">{view.activityOk
                  ? "Nothing yet — attendance submissions, absentee emails, mentor sessions and tasks will show up here as you work."
                  : "Activity is unavailable right now. Try Refresh."}</p>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

const CSS = `
.dh{min-width:0}
.dh-hero{display:flex;align-items:flex-end;justify-content:space-between;gap:18px;flex-wrap:wrap;
  background:var(--panel);border:1px solid var(--line);color:var(--ink);border-radius:14px;
  padding:22px 24px;margin-bottom:16px}
.dh-hero-main{min-width:0}
.dh-eyebrow{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--accent-ink);font-weight:700;margin:0 0 6px}
.dh-hero h1{font-family:var(--font-display),Georgia,serif;font-size:clamp(28px,4vw,38px);
  font-weight:600;line-height:1.1;margin:0;overflow-wrap:anywhere}
.dh-sub{margin:8px 0 0;font-size:13px;color:var(--dim);overflow-wrap:anywhere}
.dh-actions{display:flex;gap:8px;flex-wrap:wrap}
.dh-act{font-family:var(--sans);font-size:13px;font-weight:600;border-radius:999px;padding:9px 16px;cursor:pointer;
  border:1px solid var(--line-2);background:var(--panel);color:var(--ink);transition:.15s;white-space:nowrap}
.dh-act:hover{background:var(--panel-2)}
.dh-act.primary{background:var(--primary-bg);border-color:var(--primary-bg);color:var(--primary-ink);font-weight:700}
.dh-act.primary:hover{background:var(--primary-bg);border-color:var(--primary-bg);filter:brightness(1.05)}
.dh-loading{color:var(--dim);font-size:13.5px;padding:8px 2px}
.dh-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(235px,100%),1fr));gap:14px;margin-bottom:16px}
.dh-card{text-align:left;background:var(--panel);border:1px solid var(--line);border-radius:14px;
  padding:17px 18px;color:var(--ink);transition:.15s;display:flex;flex-direction:column;gap:5px;min-width:0;cursor:pointer;font-family:var(--sans)}
.dh-card:hover{border-color:var(--line-2);background:var(--panel-2)}
.dh-k{font-size:10.5px;letter-spacing:.15em;text-transform:uppercase;color:var(--accent-ink);font-weight:700}
.dh-card b{font-size:19px;font-weight:700;color:var(--heading);overflow-wrap:anywhere}
.dh-card small{color:var(--dim);font-size:12.5px;overflow-wrap:anywhere}
.dh-grid{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:16px;align-items:start}
@media(max-width:980px){.dh-grid{grid-template-columns:minmax(0,1fr)}}
.dh-panel{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:20px;min-width:0}
.dh-panel-h{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.dh-panel h2{font-family:var(--font-display),Georgia,serif;font-size:21px;font-weight:600;color:var(--heading);margin:0}
.dh-panel-note{font-size:12.5px;color:var(--dim)}
.dh-h3{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--accent-ink);margin:18px 0 8px}
.dh-empty{color:var(--dim);font-size:13.5px;line-height:1.55;margin:4px 0}
.dh-chart{display:flex;align-items:flex-end;gap:6px;height:150px;padding-top:4px}
.dh-bar-wrap{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:5px;height:100%}
.dh-bar-pct{font-size:10.5px;font-weight:700;color:var(--accent-ink);font-variant-numeric:tabular-nums}
.dh-bar-track{flex:1;width:100%;max-width:34px;display:flex;align-items:flex-end;background:var(--bg-2);border-radius:8px 5px 0 0;min-height:0}
.dh-bar{width:100%;background:var(--primary-bg);border-radius:8px 5px 0 0}
.dh-bar.low{background:var(--red)}
.dh-bar-day{font-size:10px;color:var(--dim);white-space:nowrap}
@media(max-width:560px){.dh-bar-day{display:none}.dh-chart{gap:4px}}
.dh-classes{list-style:none;margin:0;padding:0}
.dh-classes li{display:flex;align-items:center;gap:12px;padding:9px 8px;border-top:1px solid var(--line);font-size:14px;flex-wrap:wrap;border-radius:10px}
.dh-classes li:first-child{border-top:none}
.dh-classes li.now{background:var(--gold-soft)}
.dh-class-time{font-family:var(--mono);font-size:12px;color:var(--accent-ink);min-width:96px}
.dh-class-sub{font-weight:550;flex:1;min-width:0;overflow-wrap:anywhere}
.dh-tag{font-size:11px;color:var(--dim);border:1px solid var(--line);border-radius:999px;padding:2px 9px;white-space:nowrap}
.dh-tag.now-tag{color:var(--heading);border-color:var(--accent2);background:var(--gold-soft);font-weight:700}
.dh-watch-summary{font-size:13.5px;color:var(--ink-soft);margin:0 0 10px}
.dh-watch-summary b{color:var(--red)}
.dh-watch,.dh-abs{list-style:none;margin:0;padding:0}
.dh-watch li,.dh-abs li{border-top:1px solid var(--line)}
.dh-watch li:first-child,.dh-abs li:first-child{border-top:none}
.dh-watch-row{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:none;border:none;
  padding:9px 4px;cursor:pointer;font-family:var(--sans);font-size:13.5px;color:var(--ink);min-width:0}
.dh-watch-row:hover{background:var(--panel-2)}
.dh-watch-name{flex:1;min-width:0;overflow-wrap:anywhere;font-weight:550}
.dh-watch-reg{font-size:11.5px;color:var(--dim);font-variant-numeric:tabular-nums;white-space:nowrap}
.dh-watch-pct{color:var(--red);font-variant-numeric:tabular-nums}
.dh-link{background:none;border:none;color:var(--accent-ink);font-weight:650;font-size:13px;cursor:pointer;padding:4px 0;font-family:var(--sans)}
.dh-link:hover{text-decoration:underline}
.dh-grid-2{margin-top:16px}
.dh-heat{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;max-width:520px}
.dh-heat-dow{font-size:10.5px;font-weight:700;letter-spacing:.1em;color:var(--dim);text-align:center;padding-bottom:2px}
.dh-heat-cell{aspect-ratio:1.15;border-radius:9px;border:1px solid transparent;background:var(--panel-2);
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:2px;min-width:0;
  font-family:var(--sans);cursor:pointer;color:var(--ink);transition:.15s}
.dh-heat-cell:hover:not(:disabled){border-color:var(--accent);transform:translateY(-1px)}
.dh-heat-cell:disabled{cursor:default}
.dh-heat-cell.blank{background:transparent;color:var(--faint);opacity:.45}
.dh-heat-cell.unmarked{background:var(--panel);border:1px dashed var(--line-2);color:var(--dim)}
.dh-heat-cell.weekend{background:repeating-linear-gradient(45deg,var(--panel-2) 0 5px,var(--bg-2) 5px 10px);color:var(--faint)}
.dh-heat-cell.l1{background:rgba(217,119,87,.28)}
.dh-heat-cell.l2{background:rgba(217,119,87,.55);color:#fff}
.dh-heat-cell.l3{background:var(--primary-bg);color:var(--primary-ink)}
.dh-heat-cell.weak-amber{background:var(--gold-soft);border-color:var(--gold);color:var(--gold-ink)}
.dh-heat-cell.weak-red{background:var(--red-soft);border-color:var(--red);color:var(--red-ink)}
.dh-heat-cell.today{outline:2px solid var(--accent);outline-offset:1px}
.dh-heat-date{font-size:10px;line-height:1.1;opacity:.75;font-variant-numeric:tabular-nums}
.dh-heat-pct{font-size:14px;font-weight:750;line-height:1.15;font-variant-numeric:tabular-nums}
@media(max-width:560px){.dh-heat{gap:4px}.dh-heat-pct{font-size:11.5px}.dh-heat-date{font-size:9px}}
.dh-heat-legend{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:12px;font-size:11.5px;color:var(--dim)}
.dh-heat-sw{width:14px;height:14px;border-radius:4px;display:inline-block;border:1px solid transparent}
.dh-heat-sw.l1{background:rgba(217,119,87,.28)}
.dh-heat-sw.l2{background:rgba(217,119,87,.55)}
.dh-heat-sw.l3{background:var(--primary-bg)}
.dh-heat-sw.weak-amber{background:var(--gold-soft);border-color:var(--gold)}
.dh-heat-sw.weak-red{background:var(--red-soft);border-color:var(--red)}
.dh-heat-sw.weekend{background:repeating-linear-gradient(45deg,var(--panel-2) 0 4px,var(--bg-2) 4px 8px)}
.dh-heat-sw.unmarked{background:var(--panel);border:1px dashed var(--line-2)}
.dh-heat-hint{font-size:12px;color:var(--dim);margin:8px 0 0}
.dh-feed{list-style:none;margin:0;padding:0}
.dh-feed li{border-top:1px solid var(--line)}
.dh-feed li:first-child{border-top:none}
.dh-feed-row{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:none;border:none;
  padding:8px 4px;cursor:pointer;font-family:var(--sans);font-size:13px;color:var(--ink);min-width:0;border-radius:8px}
.dh-feed-row:hover{background:var(--panel-2)}
.dh-feed-dot{flex:0 0 26px;width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;
  font-size:12px;background:var(--accent-soft);color:var(--accent-ink)}
.dh-feed-dot.email{background:var(--gold-soft);color:var(--gold-ink)}
.dh-feed-dot.mentor{background:var(--green-soft);color:var(--green-ink)}
.dh-feed-dot.task{background:var(--bg-2);color:var(--dim)}
.dh-feed-title{flex:1;min-width:0;overflow-wrap:anywhere;line-height:1.35}
.dh-feed-when{font-size:11.5px;color:var(--dim);white-space:nowrap;font-variant-numeric:tabular-nums}
`;
