"use client";

/*
 * Instructor Console — maroon + gold university ERP facelift (2026-12-17, mock v4).
 * Deep maroon app bar (var(--bar-bg)) with gold rule (var(--accent2)), cream text,
 * left vertical menu tree, breadcrumb, clean light content area.
 * Main Menu: Dashboard, Attendance, Marks Entry, Notes & Subjects, Timetable,
 * Mentor (Mentor OS merged 2026-12-17; full app remains at /mentor-os),
 * Email (restored 2026-12-17 — coordinator inbox + compose + AI keyword
 * drafting, reusing CoordinatorTool/mail plumbing).
 * Reports: Attendance %, Absentee List, Class Report (existing report /
 * analytics / absentee-mailer / export tools preserved under these entries).
 * Dropped from nav (files left in repo): Ticker, Tickets,
 * Jarvis panel, DayClose, checklist rail.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { signOut } from "@/lib/lms";
import { dayKey, getSchedule } from "@/lib/professor";
import { getRoster, getDayRecords, getDayMeta, getRangeRecords, isPresentish } from "@/lib/attendance";
import { listAllTasks } from "@/lib/tasks";
import { getMentorRange } from "@/lib/calendar";
import ScheduleTool from "@/components/professor/ScheduleTool";
import NotesTool from "@/components/professor/NotesTool";
import AttendanceMark from "@/components/professor/AttendanceMark";
import AttendanceTool from "@/components/professor/AttendanceTool";
import MarksTool from "@/components/professor/MarksTool";
import MentorTool from "@/components/professor/MentorTool";
import CoordinatorTool from "@/components/professor/CoordinatorTool";
import CalendarTool from "@/components/professor/CalendarTool";
import StudentsTool from "@/components/professor/StudentsTool";
import InternshipsTool from "@/components/professor/InternshipsTool";
import AssistantTool from "@/components/professor/AssistantTool";
import TasksTool from "@/components/professor/TasksTool";
import SettingsTool from "@/components/professor/SettingsTool";
import ReportsTool from "@/components/professor/ReportsTool";
import DashboardHome from "@/components/professor/DashboardHome";
import SmeDashboard from "@/components/professor/SmeDashboard";
import { getConsoleSettings, saveConsoleSetting } from "@/lib/console-settings";

const MENU = [
  { group: "Main Menu", items: [
    { id: "dashboard", label: "Dashboard" },
    { id: "attendance", label: "Attendance" },
    { id: "students", label: "Students" },
    { id: "marks", label: "Marks Entry" },
    { id: "notes", label: "Notes & Subjects" },
    { id: "timetable", label: "Timetable" },
    { id: "calendar", label: "Calendar" },
    { id: "mentor", label: "Mentor" },
    { id: "sme", label: "SME Dashboard" },
    { id: "internships", label: "Internships" },
    { id: "assistant", label: "AI Assistant" },
    { id: "email", label: "Email" },
    { id: "tasks", label: "Tasks" },
    { id: "settings", label: "Settings" },
  ]},
  { group: "Reports", items: [
    { id: "reports", label: "Reports Centre" },
    { id: "report-pct", label: "Attendance %" },
    { id: "report-absentees", label: "Absentee List" },
    { id: "report-class", label: "Class Report" },
  ]},
];
const LABEL = Object.fromEntries(MENU.flatMap((g) => g.items.map((i) => [i.id, { ...i, group: g.group }])));

function greetingFor(hour) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function firstName(session) {
  const meta = session?.user?.user_metadata || {};
  const full = meta.full_name || meta.name;
  if (full) return String(full).trim().split(/\s+/)[0];
  return "Sid";
}

export default function ProfessorDashboard({ session }) {
  const [tab, setTab] = useState("dashboard");
  const [now, setNow] = useState(() => new Date());
  const [todayEntries, setTodayEntries] = useState([]);
  const [attToday, setAttToday] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(null);
  const [topStats, setTopStats] = useState(null); // null = loading
  const [theme, setTheme] = useState(() => {
    try {
      const saved = window.localStorage.getItem("ic_theme");
      if (saved === "dark" || saved === "light") return saved;
    } catch { /* ignore */ }
    return "dark"; // cyberpunk dark is the default when no saved preference
  });
  // Persisted preference: localStorage immediately, console_settings as the
  // cross-device record (loaded once; toggle writes both).
  useEffect(() => {
    let alive = true;
    getConsoleSettings().then((cfg) => {
      if (alive && (cfg.theme === "dark" || cfg.theme === "light")) setTheme(cfg.theme);
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  function toggleTheme() {
    setTheme((t) => {
      const next = t === "dark" ? "light" : "dark";
      try { window.localStorage.setItem("ic_theme", next); } catch { /* ignore */ }
      saveConsoleSetting("theme", { mode: next }).catch(() => {});
      return next;
    });
  }

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const reloadToday = useCallback(async () => {
    try {
      const rec = await getSchedule(dayKey());
      setTodayEntries(rec?.entries || []);
    } catch { setTodayEntries([]); }
  }, []);

  const reloadAttendance = useCallback(async () => {
    try {
      const [roster, recs, meta] = await Promise.all([
        getRoster(), getDayRecords(dayKey()), getDayMeta(dayKey()),
      ]);
      const active = (roster || []).filter((s) => s.is_active !== false);
      const absent = Object.values(recs || {}).filter((e) => e.cat !== "present" && e.cat !== "late").length;
      setAttToday({ total: active.length, absent, locked: meta?.locked === true, marked: Object.keys(recs || {}).length > 0 });
    } catch { setAttToday({ error: true }); }
  }, []);

  // Top-bar dashboard stats: tasks due, mentor sessions (next 7 days),
  // students below 75% attendance. Each source fails soft independently.
  const reloadStats = useCallback(async () => {
    const today = dayKey();
    const in7 = dayKey(new Date(Date.now() + 7 * 86400000));
    const [tasks, mentor, range, roster] = await Promise.all([
      listAllTasks().catch(() => null),
      getMentorRange(today, in7).catch(() => null),
      getRangeRecords("2000-01-01", today).catch(() => null),
      getRoster().catch(() => null),
    ]);
    let tasksDue = null, tasksOverdue = 0;
    if (tasks) {
      const open = tasks.filter((t) => !t.done && t.day && t.day <= today);
      tasksDue = open.length;
      tasksOverdue = open.filter((t) => t.day < today).length;
    }
    const mentorSessions = mentor ? mentor.filter((m) => m.kind === "session").length : null;
    let below75 = null;
    if (range && roster) {
      const activeIds = new Set(roster.filter((r) => r.is_active !== false).map((r) => r.id));
      const byStudent = {};
      for (const r of range) {
        if (!activeIds.has(r.student_id)) continue;
        const a = byStudent[r.student_id] ||= { days: 0, present: 0 };
        a.days += 1;
        if (isPresentish(r.status)) a.present += 1;
      }
      below75 = Object.values(byStudent).filter((a) => a.days > 0 && (a.present / a.days) * 100 < 75).length;
    }
    setTopStats({ tasksDue, tasksOverdue, mentorSessions, below75 });
  }, []);

  useEffect(() => { reloadToday(); reloadAttendance(); reloadStats(); }, [reloadToday, reloadAttendance, reloadStats]);
  useEffect(() => { if (tab === "dashboard") { reloadToday(); reloadAttendance(); reloadStats(); } }, [tab, reloadToday, reloadAttendance, reloadStats]);

  const name = useMemo(() => firstName(session), [session]);
  const dateLine = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const classes = todayEntries.filter((e) => e.subject || e.time);
  const crumb = LABEL[tab] || LABEL.dashboard;

  async function doSignOut() { try { await fetch("/api/professor/login", { method: "DELETE" }); } catch { /* ignore */ } try { await signOut(); } catch { /* ignore */ } }

  // Manual refresh: re-fetch dashboard data and remount the active view so
  // roster, attendance records and sheet read-back all reload fresh
  // (e.g. after adding a new month tab to the Google Sheet).
  async function doRefresh() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([reloadToday(), reloadAttendance(), reloadStats()]);
      setRefreshKey((k) => k + 1);
      setLastRefreshed(new Date());
    } finally { setRefreshing(false); }
  }

  return (
    <div className={"ic-root" + (theme === "dark" ? " ic-dark" : "")}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <header className="ic-appbar">
        <div className="ic-brand">
          <div className="ic-brand-name">Argus</div>
          <div className="ic-brand-sub">Instructor // Console</div>
        </div>
        <div className="ic-topstats" aria-label="Dashboard stats">
          <button className="ic-stat" onClick={() => setTab("attendance")} title="Today's attendance — open Attendance">
            <span className="ic-stat-k">Attendance</span>
            <b>{attToday === null ? "…"
              : attToday.error || attToday.total === 0 ? "—"
              : attToday.marked ? `${attToday.total - attToday.absent}/${attToday.total} · ${Math.round(((attToday.total - attToday.absent) / attToday.total) * 100)}%`
              : "Not marked"}</b>
          </button>
          <button className="ic-stat ic-stat-hide-sm" onClick={() => setTab("report-absentees")} title="Absentees today — open Absentee List">
            <span className="ic-stat-k">Absent today</span>
            <b>{attToday === null ? "…" : attToday.error || !attToday.marked ? "—" : attToday.absent}</b>
          </button>
          <button className="ic-stat" onClick={() => setTab("tasks")}
            title={topStats?.tasksOverdue ? `Tasks due today/overdue (${topStats.tasksOverdue} overdue) — open Tasks` : "Tasks due today/overdue — open Tasks"}>
            <span className="ic-stat-k">Tasks due</span>
            <b>{topStats === null ? "…" : topStats.tasksDue === null ? "—" : topStats.tasksDue}
              {topStats?.tasksOverdue > 0 && <span className="ic-stat-alert"> {topStats.tasksOverdue} overdue</span>}</b>
          </button>
          <button className="ic-stat ic-stat-hide-md" onClick={() => setTab("mentor")} title="Mentor sessions in the next 7 days — open Mentor">
            <span className="ic-stat-k">Mentor · 7 days</span>
            <b>{topStats === null ? "…" : topStats.mentorSessions === null ? "—" : topStats.mentorSessions}</b>
          </button>
          <button className="ic-stat ic-stat-hide-md" onClick={() => setTab("students")} title="Students below 75% attendance — open Students">
            <span className="ic-stat-k">Below 75%</span>
            <b>{topStats === null ? "…" : topStats.below75 === null ? "—" : topStats.below75}</b>
          </button>
        </div>
        <div className="ic-appbar-right">
          {lastRefreshed && (
            <span className="ic-refreshed">Refreshed {lastRefreshed.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", second: "2-digit" })}</span>
          )}
          <button className="ic-refresh" onClick={toggleTheme} title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} aria-pressed={theme === "dark"}>
            <span aria-hidden>{theme === "dark" ? "☀" : "☾"}</span> {theme === "dark" ? "Light" : "Dark"}
          </button>
          <button className="ic-refresh" onClick={doRefresh} disabled={refreshing} title="Re-fetch roster, attendance and sheet data">
            <span className={"ic-refresh-ic" + (refreshing ? " spin" : "")} aria-hidden>↻</span>
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <span className="ic-who">{session?.user?.email}</span>
          <button className="ic-signout" onClick={doSignOut}>Sign out</button>
        </div>
      </header>

      <div className="ic-shell">
        <aside className="ic-rail">
          {MENU.map((g) => (
            <div key={g.group} className="ic-menu-group">
              <div className="ic-menu-head">{g.group}</div>
              <nav aria-label={g.group}>
                {g.items.map((t) => (
                  <button key={t.id} className={"ic-tab" + (tab === t.id ? " on" : "")}
                    onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined}>
                    {t.label}
                  </button>
                ))}
              </nav>
            </div>
          ))}
          <div className="ic-rail-note">B.Sc Aeronautical Science II-A<br />Sem IV · Even Semester · AY 2026–27<br />Class in-charge: Siddarth J</div>
        </aside>

        <main className="ic-main">
          <div className="ic-crumb">Home <span>›</span> {crumb.group} <span>›</span> <b>{crumb.label}</b></div>

          {tab === "dashboard" && (
            <div className="ic-view"><DashboardHome session={session} refreshKey={refreshKey} onGoto={setTab} /></div>
          )}

          {tab === "attendance" && <div className="ic-view"><AttendanceMark key={refreshKey} /></div>}
          {tab === "students" && <div className="ic-view"><StudentsTool key={refreshKey} /></div>}
          {tab === "marks" && <div className="ic-view"><MarksTool key={refreshKey} /></div>}
          {tab === "notes" && <div className="ic-view"><NotesTool key={refreshKey} /></div>}
          {tab === "timetable" && <div className="ic-view"><ScheduleTool key={refreshKey} onSaved={reloadToday} /></div>}
          {tab === "calendar" && <div className="ic-view"><CalendarTool key={refreshKey} onGoto={setTab} /></div>}
          {tab === "mentor" && <div className="ic-view"><MentorTool key={refreshKey} session={session} /></div>}
          {tab === "sme" && <div className="ic-view"><SmeDashboard key={refreshKey} session={session} /></div>}
          {tab === "email" && <div className="ic-view"><CoordinatorTool key={refreshKey} /></div>}
          {tab === "internships" && <div className="ic-view"><InternshipsTool key={refreshKey} /></div>}
          {tab === "assistant" && <div className="ic-view"><AssistantTool key={refreshKey} /></div>}
          {tab === "tasks" && <div className="ic-view"><TasksTool key={refreshKey} /></div>}
          {tab === "settings" && <div className="ic-view"><SettingsTool key={refreshKey} session={session} /></div>}
          {tab === "reports" && <div className="ic-view"><ReportsTool key={refreshKey} onGoto={setTab} /></div>}
          {tab === "report-pct" && <div className="ic-view"><AttendanceTool key={"pct-" + refreshKey} nav={{ view: "analytics", token: 1 }} /></div>}
          {tab === "report-absentees" && <div className="ic-view"><AttendanceTool key={"abs-" + refreshKey} nav={{ view: "report", token: 1 }} /></div>}
          {tab === "report-class" && <div className="ic-view"><AttendanceTool key={"cls-" + refreshKey} nav={{ view: "roster", token: 1 }} /></div>}

          <footer className="ic-foot">Argus · Instructor Console · made by sid</footer>
        </main>
      </div>
    </div>
  );
}

const CSS = `
@keyframes icFade{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.ic-root{
  /* cyberpunk light: clean white panels, cyan/magenta accents (2026-12-18) */
  --bg:#f4f7fb;--bg-2:#e8eef7;--panel:#ffffff;--panel-2:#eef3fa;
  --line:#d7e0ee;--line-2:#b9c8de;
  --heading:#0a1226;--accent-ink:#0077b6;
  --gold-soft:#e0f7ff;--gold-ink:#8a6d00;
  --red-soft:#ffe3ee;--red-ink:#b3004d;
  --green-soft:#e0fff1;--green-ink:#007a4d;
  --ink:#0d1526;--ink-soft:#2c3a52;--dim:#5b6b82;--faint:#8b98a9;
  --accent:#0086a8;--accent-soft:rgba(0,240,255,.14);
  --teal:#0086a8;--teal-ink:#0077b6;--gold:#ff2a6d;--red:#d81b60;--green:#009e60;
  --primary-bg:#0086a8;--primary-ink:#ffffff;--accent2:#ff2a6d;--warn:#ffe600;--on-bright:#ffffff;
  --bar-bg:#070a18;--bar-bg-2:#0d1830;--bar-ink:#e8fbff;--bar-dim:#7d8fb3;
  --serif:var(--font-display),Georgia,serif;
  --shadow-sm:none;--shadow-md:none;--fill-weak:rgba(0,240,255,.06);
  --topbar-bg:#070a18;--console:#070a18;--console-ink:#e8fbff;--grid-line:transparent;
  min-height:100vh;background:var(--bg);color:var(--ink);font-family:var(--sans);
}
/* ── cyberpunk dark ── */
.ic-root.ic-dark{
  /* cyberpunk dark (default): near-black blue, neon cyan/magenta, flat, no glow */
  --bg:#05060f;--bg-2:#0d1830;--panel:#070a18;--panel-2:#0a0f22;
  --line:#1b2a4a;--line-2:#2a3f6e;
  --ink:#e8fbff;--ink-soft:#c4d6f2;--dim:#7d8fb3;--faint:#4d5f82;
  --heading:#ffffff;--accent-ink:#00f0ff;
  --accent:#00f0ff;--accent-soft:rgba(0,240,255,.1);
  --teal:#00f0ff;--teal-ink:#00f0ff;--red:#ff2a6d;--green:#05ffa1;
  --primary-bg:#00f0ff;--primary-ink:#000000;--on-bright:#000000;
  --gold-soft:#0d1830;--gold-ink:#ffe600;
  --red-soft:rgba(255,42,109,.12);--red-ink:#ff7aa8;
  --green-soft:rgba(5,255,161,.1);--green-ink:#05ffa1;
  --fill-weak:rgba(0,240,255,.05);
  color-scheme:dark;
}
.ic-root.ic-dark input,.ic-root.ic-dark select,.ic-root.ic-dark textarea{
  background:var(--panel-2);color:var(--ink);border-color:var(--line-2)}
.ic-root.ic-dark input::placeholder,.ic-root.ic-dark textarea::placeholder{color:var(--faint)}
/* ── cyberpunk app bar: near-black, cyan rule ── */
.ic-appbar{position:sticky;top:0;z-index:30;display:flex;align-items:center;justify-content:space-between;gap:16px;
  background:var(--bar-bg);color:var(--bar-ink);padding:14px 24px;border-bottom:2px solid #00f0ff}
.ic-brand{display:flex;align-items:baseline;gap:14px}
.ic-brand-name{font-size:22px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#00f0ff}
.ic-brand-sub{font-size:10.5px;letter-spacing:.18em;text-transform:uppercase;color:var(--bar-dim)}
/* top-bar dashboard stat chips */
.ic-topstats{display:flex;align-items:stretch;gap:8px;margin-left:auto;min-width:0}
.ic-stat{display:flex;flex-direction:column;justify-content:center;gap:1px;text-align:left;white-space:nowrap;
  background:transparent;border:1px solid rgba(0,240,255,.45);border-radius:5px;
  padding:6px 12px;color:var(--bar-ink);cursor:pointer;transition:.15s;font-family:var(--sans)}
.ic-stat:hover{background:rgba(0,240,255,.18)}
.ic-stat-k{font-size:9.5px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--bar-dim)}
.ic-stat b{font-size:14.5px;font-weight:700;line-height:1.15;font-variant-numeric:tabular-nums}
.ic-stat-alert{color:#ffe600;font-size:11.5px;font-weight:700}
@media(max-width:1280px){.ic-stat-hide-md{display:none}}
@media(max-width:1020px){.ic-stat-hide-sm{display:none}.ic-who{display:none}}
@media(max-width:720px){.ic-topstats{display:none}}
.ic-appbar-right{display:flex;align-items:center;gap:16px;flex:none}
.ic-who{font-size:12.5px;color:var(--bar-dim)}
.ic-signout{background:transparent;border:1px solid rgba(0,240,255,.55);color:var(--bar-ink);border-radius:5px;
  padding:8px 14px;font-size:13px;font-weight:600;transition:.15s}
.ic-signout:hover{background:rgba(0,240,255,.15)}
.ic-refresh{display:inline-flex;align-items:center;gap:7px;background:rgba(0,240,255,.14);
  border:1px solid rgba(0,240,255,.55);color:var(--bar-ink);border-radius:5px;padding:8px 14px;
  font-size:13px;font-weight:600;transition:.15s;cursor:pointer}
.ic-refresh:hover:not(:disabled){background:rgba(0,240,255,.28)}
.ic-refresh:disabled{opacity:.65;cursor:wait}
.ic-refresh-ic{display:inline-block;font-size:15px;line-height:1}
.ic-refresh-ic.spin{animation:icSpin .8s linear infinite}
@keyframes icSpin{to{transform:rotate(360deg)}}
.ic-refreshed{font-size:11.5px;color:var(--bar-dim)}
/* ── shell: vertical menu tree + content ── */
.ic-shell{display:flex;align-items:stretch}
.ic-rail{position:sticky;top:64px;height:calc(100vh - 64px);width:228px;flex:none;overflow-y:auto;
  background:var(--panel);border-right:1px solid var(--line);padding:20px 14px;display:flex;flex-direction:column;gap:22px}
.ic-menu-head{font-size:10.5px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--accent-ink);
  padding:0 10px 8px;border-bottom:1px solid var(--line);margin-bottom:8px}
.ic-rail nav{display:flex;flex-direction:column;gap:2px}
.ic-tab{text-align:left;background:transparent;border:none;border-left:3px solid transparent;border-radius:0 5px 5px 0;
  padding:10px 12px;font-size:14px;font-weight:550;color:var(--ink-soft);transition:.13s}
.ic-tab:hover{background:var(--bg-2);color:var(--ink)}
.ic-tab::before{content:"▸ ";color:var(--accent2);font-weight:700}
.ic-tab.on{background:var(--gold-soft);border-left-color:var(--accent2);color:var(--accent-ink);font-weight:700}
.ic-rail-note{margin-top:auto;font-size:11.5px;line-height:1.6;color:var(--dim);padding:12px 10px 0;border-top:1px solid var(--line)}
.ic-main{flex:1;min-width:0;padding:22px 30px 18px;max-width:1220px}
.ic-crumb{font-size:12.5px;color:var(--dim);margin-bottom:18px}
.ic-crumb span{color:var(--faint);margin:0 4px}
.ic-crumb b{color:var(--accent-ink)}
.ic-view{animation:icFade .25s ease}
.ic-hero{margin-bottom:22px}
.ic-eyebrow{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--dim);margin:0 0 6px}
.ic-hero h1{font-family:var(--font-display),Georgia,serif;font-size:clamp(30px,4vw,40px);font-weight:600;color:var(--heading);line-height:1.1}
.ic-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(235px,1fr));gap:14px;margin-bottom:16px}
.ic-card{text-align:left;background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--accent2);border-radius:6px;
  padding:17px 18px;color:var(--ink);transition:.15s;display:flex;flex-direction:column;gap:5px}
.ic-card:hover{border-color:var(--line-2);background:var(--panel-2)}
.ic-card-k{font-size:10.5px;letter-spacing:.15em;text-transform:uppercase;color:var(--accent-ink);font-weight:700}
.ic-card b{font-size:19px;font-weight:700;color:var(--heading)}
.ic-card small{color:var(--dim);font-size:12.5px}
.ic-panel{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:20px}
.ic-panel h2{font-family:var(--font-display),Georgia,serif;font-size:21px;font-weight:600;color:var(--heading);margin-bottom:10px}
.ic-classes{list-style:none;margin:0;padding:0}
.ic-classes li{display:flex;align-items:center;gap:14px;padding:10px 0;border-top:1px solid var(--line);font-size:14px}
.ic-classes li:first-child{border-top:none}
.ic-class-time{font-family:var(--mono);font-size:12px;color:var(--accent-ink);min-width:104px}
.ic-class-sub{font-weight:550;flex:1}
.ic-tag{font-size:11px;color:var(--dim);border:1px solid var(--line);border-radius:999px;padding:2px 9px}
.ic-foot{color:var(--faint);font-size:11.5px;padding:32px 0 12px}
/* ERP buttons (shared with AttendanceMark) */
.erp-btn{font-family:var(--sans);font-size:13.5px;font-weight:600;border-radius:5px;padding:10px 16px;cursor:pointer;
  border:1px solid var(--line-2);background:var(--panel);color:var(--heading);transition:.15s}
.erp-btn:hover:not(:disabled){border-color:var(--accent2);background:var(--gold-soft)}
.erp-btn.sm{padding:7px 11px;font-size:12.5px}
.erp-btn.submit{background:var(--primary-bg);border-color:var(--primary-bg);color:var(--primary-ink);border-bottom:3px solid var(--accent2);padding:12px 26px;font-size:14.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase}
.erp-btn.submit:hover:not(:disabled){background:var(--primary-bg);color:var(--primary-ink);border-color:var(--accent2)}
.erp-btn:disabled{opacity:.5;cursor:default}
/* restyle embedded legacy tools */
.ic-root .prof-panel{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:24px;box-shadow:none}
.ic-root .prof-panel-h{display:flex;align-items:center;gap:12px;margin-bottom:12px;flex-wrap:wrap}
.ic-root .prof-panel-h h2{font-family:var(--font-display),Georgia,serif;font-size:26px;font-weight:600;color:var(--heading)}
.ic-root .prof-chip{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--accent-ink);border:1px solid var(--line-2);border-radius:999px;padding:3px 10px}
.ic-root .prof-panel-lead{color:var(--dim);font-size:13.5px;line-height:1.55;margin:0 0 16px}
.ic-root .prof-btn{font-family:var(--sans);font-size:13px;font-weight:600;border-radius:5px;padding:9px 15px;cursor:pointer;
  border:1px solid var(--line-2);background:var(--panel);color:var(--heading);transition:.15s}
.ic-root .prof-btn:hover:not(:disabled){border-color:var(--accent2);background:var(--gold-soft)}
.ic-root .prof-btn.primary{background:var(--primary-bg);border-color:var(--primary-bg);color:var(--primary-ink);border-bottom:3px solid var(--accent2)}
.ic-root .prof-btn.primary:hover:not(:disabled){background:var(--primary-bg);color:var(--primary-ink);border-color:var(--accent2)}
.ic-root .prof-btn.ghost{background:transparent}
/* phone: menu tree collapses to horizontal scroll under app bar */
@media(max-width:860px){
  .ic-shell{flex-direction:column}
  .ic-rail{position:sticky;top:61px;z-index:20;width:auto;height:auto;flex-direction:row;overflow-x:auto;
    padding:10px 12px;gap:18px;border-right:none;border-bottom:1px solid var(--line)}
  .ic-menu-group{flex:none}
  .ic-menu-head{border:none;margin:0;padding:0 4px 4px}
  .ic-rail nav{flex-direction:row}
  .ic-tab{border-left:none;border-bottom:3px solid transparent;border-radius:5px;padding:8px 12px;white-space:nowrap}
  .ic-tab.on{border-bottom-color:var(--accent2)}
  .ic-rail-note{display:none}
  .ic-main{padding:18px 14px 14px}
  .ic-who{display:none}
  .ic-brand-sub{display:none}
}
@media(prefers-reduced-motion:reduce){.ic-view,.am{animation:none}}
@media print{.ic-appbar,.ic-rail,.ic-crumb,.ic-foot{display:none!important}}
`;
