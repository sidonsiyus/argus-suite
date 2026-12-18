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
    return "light"; // coral+teal light is the default when no saved preference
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
          <div className="ic-brand-sub">Instructor Console</div>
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
  /* coral + teal light (default, Sid's orange mock 2026-12-18): warm
     off-white, coral->orange header gradient, teal accents, white panels */
  --bg:#fffaf6;--bg-2:#ffefe3;--panel:#ffffff;--panel-2:#fff4ec;
  --rail:#e6f6f3;--rail-line:#cdeeea;
  --line:#ffe0d1;--line-2:#f2c4ab;
  --heading:#1d2a2a;--accent-ink:#00796b;--coral-ink:#e64a2e;
  --gold-soft:#fff4cc;--gold-ink:#8a6d00;
  --red-soft:#ffe9e7;--red-ink:#d92d20;
  --green-soft:#e6f7ee;--green-ink:#0a7a42;
  --ink:#1d2a2a;--ink-soft:#33443f;--dim:#5f7370;--faint:#93a5a1;
  --accent:#00a896;--accent-soft:rgba(0,168,150,.12);
  --teal:#00a896;--teal-ink:#00796b;--gold:#ff8a00;--red:#d92d20;--green:#0a7a42;
  --primary-bg:#ff5a3c;--primary-ink:#ffffff;--accent2:#00a896;--warn:#f5b301;--on-bright:#ffffff;
  --bar-bg:#00a896;--bar-bg-2:#00796b;--bar-ink:#ffffff;--bar-dim:rgba(255,255,255,.88);
  --head-bg:linear-gradient(90deg,#ff5a3c,#ff8a00);
  --serif:var(--font-display),Georgia,serif;
  --shadow-sm:0 1px 3px rgba(180,90,40,.08);--shadow-md:0 4px 14px rgba(180,90,40,.12);
  --fill-weak:rgba(255,90,60,.05);
  --topbar-bg:#ff5a3c;--console:#ffffff;--console-ink:#1d2a2a;--grid-line:transparent;
  min-height:100vh;background:var(--bg);color:var(--ink);font-family:var(--sans);
}
/* ── coral + teal dark: deep warm charcoal, coral/teal accents ── */
.ic-root.ic-dark{
  --bg:#171310;--bg-2:#241c17;--panel:#211a16;--panel-2:#2a211c;
  --rail:#1c2422;--rail-line:#2c3a37;
  --line:#3a2c24;--line-2:#54403a;
  --ink:#f5ede6;--ink-soft:#e0d2c6;--dim:#b3a294;--faint:#7d6f63;
  --heading:#fff7ef;--accent-ink:#35c4b5;--coral-ink:#ff9a7a;
  --accent:#2bb3a3;--accent-soft:rgba(43,179,163,.14);
  --teal:#2bb3a3;--teal-ink:#35c4b5;--gold:#ff9e45;--red:#ff6b5e;--green:#3ecf8e;
  --primary-bg:#ff6a4d;--primary-ink:#ffffff;--accent2:#2bb3a3;--warn:#ffc24d;--on-bright:#ffffff;
  --gold-soft:rgba(255,194,77,.12);--gold-ink:#ffc24d;
  --red-soft:rgba(255,107,94,.13);--red-ink:#ff9a8f;
  --green-soft:rgba(62,207,142,.12);--green-ink:#3ecf8e;
  --bar-bg:#0e6e63;--bar-bg-2:#0a554d;--bar-ink:#eafffb;--bar-dim:rgba(234,255,251,.85);
  --head-bg:linear-gradient(90deg,#c73e22,#d96a00);
  --shadow-sm:none;--shadow-md:none;--fill-weak:rgba(255,106,77,.06);
  --topbar-bg:#c73e22;--console:#211a16;--console-ink:#f5ede6;
  color-scheme:dark;
}
.ic-root.ic-dark input,.ic-root.ic-dark select,.ic-root.ic-dark textarea{
  background:var(--panel-2);color:var(--ink);border-color:var(--line-2)}
.ic-root.ic-dark input::placeholder,.ic-root.ic-dark textarea::placeholder{color:var(--faint)}
/* ── coral->orange gradient app bar ── */
.ic-appbar{position:sticky;top:0;z-index:30;display:flex;align-items:center;justify-content:space-between;gap:16px;
  background:var(--head-bg);color:#ffffff;padding:14px 24px}
.ic-brand{display:flex;align-items:baseline;gap:14px}
.ic-brand-name{font-family:var(--font-display),Georgia,serif;font-size:24px;font-weight:700;color:#ffffff}
.ic-brand-sub{font-size:13px;color:rgba(255,255,255,.88)}
/* top-bar dashboard stat chips */
.ic-topstats{display:flex;align-items:stretch;gap:8px;margin-left:auto;min-width:0}
.ic-stat{display:flex;flex-direction:column;justify-content:center;gap:1px;text-align:left;white-space:nowrap;
  background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.35);border-radius:10px;
  padding:6px 12px;color:#ffffff;cursor:pointer;transition:.15s;font-family:var(--sans)}
.ic-stat:hover{background:rgba(255,255,255,.32)}
.ic-stat-k{font-size:9.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.88)}
.ic-stat b{font-size:14.5px;font-weight:700;line-height:1.15;font-variant-numeric:tabular-nums}
.ic-stat-alert{color:#fff3a8;font-size:11.5px;font-weight:700}
@media(max-width:1280px){.ic-stat-hide-md{display:none}}
@media(max-width:1020px){.ic-stat-hide-sm{display:none}.ic-who{display:none}}
@media(max-width:720px){.ic-topstats{display:none}}
.ic-appbar-right{display:flex;align-items:center;gap:16px;flex:none}
.ic-who{font-size:12.5px;color:rgba(255,255,255,.88)}
.ic-signout{background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.45);color:#ffffff;border-radius:10px;
  padding:8px 14px;font-size:13px;font-weight:600;transition:.15s}
.ic-signout:hover{background:rgba(255,255,255,.32)}
.ic-refresh{display:inline-flex;align-items:center;gap:7px;background:rgba(255,255,255,.2);
  border:1px solid rgba(255,255,255,.45);color:#ffffff;border-radius:10px;padding:8px 14px;
  font-size:13px;font-weight:600;transition:.15s;cursor:pointer}
.ic-refresh:hover:not(:disabled){background:rgba(255,255,255,.32)}
.ic-refresh:disabled{opacity:.65;cursor:wait}
.ic-refresh-ic{display:inline-block;font-size:15px;line-height:1}
.ic-refresh-ic.spin{animation:icSpin .8s linear infinite}
@keyframes icSpin{to{transform:rotate(360deg)}}
.ic-refreshed{font-size:11.5px;color:rgba(255,255,255,.88)}
/* ── shell: vertical menu tree + content ── */
.ic-shell{display:flex;align-items:stretch}
.ic-rail{position:sticky;top:64px;height:calc(100vh - 64px);width:228px;flex:none;overflow-y:auto;
  background:var(--rail);border-right:1px solid var(--rail-line);padding:20px 14px;display:flex;flex-direction:column;gap:22px}
.ic-menu-head{font-size:10.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--accent-ink);
  padding:0 10px 8px;border-bottom:1px solid var(--rail-line);margin-bottom:8px}
.ic-rail nav{display:flex;flex-direction:column;gap:2px}
.ic-tab{text-align:left;background:transparent;border:none;border-left:4px solid transparent;border-radius:8px;
  padding:10px 12px;font-size:14px;font-weight:550;color:var(--ink-soft);transition:.13s}
.ic-tab:hover{background:var(--panel);color:var(--ink)}
.ic-tab.on{background:var(--panel);border-left-color:var(--primary-bg);color:var(--coral-ink);font-weight:700}
.ic-rail-note{margin-top:auto;font-size:11.5px;line-height:1.6;color:var(--dim);padding:12px 10px 0;border-top:1px solid var(--rail-line)}
.ic-main{flex:1;min-width:0;padding:22px 30px 18px;max-width:1220px}
.ic-crumb{font-size:12.5px;color:var(--dim);margin-bottom:18px}
.ic-crumb span{color:var(--faint);margin:0 4px}
.ic-crumb b{color:var(--accent-ink)}
.ic-view{animation:icFade .25s ease}
.ic-hero{margin-bottom:22px}
.ic-eyebrow{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--dim);margin:0 0 6px}
.ic-hero h1{font-family:var(--font-display),Georgia,serif;font-size:clamp(30px,4vw,40px);font-weight:600;color:var(--heading);line-height:1.1}
.ic-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(235px,1fr));gap:14px;margin-bottom:16px}
.ic-card{text-align:left;background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--accent2);border-radius:10px;
  padding:17px 18px;color:var(--ink);transition:.15s;display:flex;flex-direction:column;gap:5px}
.ic-card:hover{border-color:var(--line-2);background:var(--panel-2)}
.ic-card-k{font-size:10.5px;letter-spacing:.15em;text-transform:uppercase;color:var(--accent-ink);font-weight:700}
.ic-card b{font-size:19px;font-weight:700;color:var(--heading)}
.ic-card small{color:var(--dim);font-size:12.5px}
.ic-panel{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:20px}
.ic-panel h2{font-family:var(--font-display),Georgia,serif;font-size:21px;font-weight:600;color:var(--heading);margin-bottom:10px}
.ic-classes{list-style:none;margin:0;padding:0}
.ic-classes li{display:flex;align-items:center;gap:14px;padding:10px 0;border-top:1px solid var(--line);font-size:14px}
.ic-classes li:first-child{border-top:none}
.ic-class-time{font-family:var(--mono);font-size:12px;color:var(--accent-ink);min-width:104px}
.ic-class-sub{font-weight:550;flex:1}
.ic-tag{font-size:11px;color:var(--dim);border:1px solid var(--line);border-radius:999px;padding:2px 9px}
.ic-foot{color:var(--faint);font-size:11.5px;padding:32px 0 12px}
/* ERP buttons (shared with AttendanceMark) */
.erp-btn{font-family:var(--sans);font-size:13.5px;font-weight:600;border-radius:10px;padding:10px 16px;cursor:pointer;
  border:1px solid var(--line-2);background:var(--panel);color:var(--heading);transition:.15s}
.erp-btn:hover:not(:disabled){border-color:var(--accent2);background:var(--accent-soft)}
.erp-btn.sm{padding:7px 11px;font-size:12.5px}
.erp-btn.submit{background:var(--primary-bg);border-color:var(--primary-bg);color:var(--primary-ink);padding:12px 26px;font-size:14.5px;font-weight:700}
.erp-btn.submit:hover:not(:disabled){background:var(--primary-bg);color:var(--primary-ink);border-color:var(--primary-bg);filter:brightness(1.06)}
.erp-btn:disabled{opacity:.5;cursor:default}
/* restyle embedded legacy tools */
.ic-root .prof-panel{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:24px;box-shadow:none}
.ic-root .prof-panel-h{display:flex;align-items:center;gap:12px;margin-bottom:12px;flex-wrap:wrap}
.ic-root .prof-panel-h h2{font-family:var(--font-display),Georgia,serif;font-size:26px;font-weight:600;color:var(--heading)}
.ic-root .prof-chip{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--accent-ink);border:1px solid var(--line-2);border-radius:999px;padding:3px 10px}
.ic-root .prof-panel-lead{color:var(--dim);font-size:13.5px;line-height:1.55;margin:0 0 16px}
.ic-root .prof-btn{font-family:var(--sans);font-size:13px;font-weight:600;border-radius:10px;padding:9px 15px;cursor:pointer;
  border:1px solid var(--line-2);background:var(--panel);color:var(--heading);transition:.15s}
.ic-root .prof-btn:hover:not(:disabled){border-color:var(--accent2);background:var(--accent-soft)}
.ic-root .prof-btn.primary{background:var(--primary-bg);border-color:var(--primary-bg);color:var(--primary-ink)}
.ic-root .prof-btn.primary:hover:not(:disabled){background:var(--primary-bg);color:var(--primary-ink);border-color:var(--primary-bg);filter:brightness(1.06)}
.ic-root .prof-btn.ghost{background:transparent}
/* phone: menu tree collapses to horizontal scroll under app bar */
@media(max-width:860px){
  .ic-shell{flex-direction:column}
  .ic-rail{position:sticky;top:61px;z-index:20;width:auto;height:auto;flex-direction:row;overflow-x:auto;
    padding:10px 12px;gap:18px;border-right:none;border-bottom:1px solid var(--rail-line)}
  .ic-menu-group{flex:none}
  .ic-menu-head{border:none;margin:0;padding:0 4px 4px}
  .ic-rail nav{flex-direction:row}
  .ic-tab{border-left:none;border-bottom:3px solid transparent;border-radius:8px;padding:8px 12px;white-space:nowrap}
  .ic-tab.on{border-bottom-color:var(--primary-bg)}
  .ic-rail-note{display:none}
  .ic-main{padding:18px 14px 14px}
  .ic-who{display:none}
  .ic-brand-sub{display:none}
}
@media(prefers-reduced-motion:reduce){.ic-view,.am{animation:none}}
@media print{.ic-appbar,.ic-rail,.ic-crumb,.ic-foot{display:none!important}}
`;
