"use client";
/* Phase 3 — teacher dashboard for Aerospace Propulsion (24DBAR41).
 * Data: GET /api/propulsion/teacher (workspace-admin only; the underlying
 * prop_dashboard() RPC re-checks cw_is_admin() in SQL). All analytics are
 * computed here from students + recent events + per-session time. */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { UNITS, ALL_SESSIONS, SESSION_COUNT, COURSE } from "../../../lib/propulsion/curriculum";
import { createClient } from "@/lib/supabase/client";
import { supabase as consoleSupabase } from "@/lib/supabase";

const SESSION_TITLE = Object.fromEntries(ALL_SESSIONS.map((s) => [s.id, s.title]));
const unitOf = (sid) => Number(String(sid || "").split(".")[0]) || 0;
const DAY = 24 * 60 * 60 * 1000;

function istDateKey(d) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
function fmtWhen(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  const today = istDateKey(new Date());
  const key = istDateKey(d);
  const time = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true }).format(d);
  if (key === today) return "Today " + time;
  if (key === istDateKey(new Date(Date.now() - DAY))) return "Yesterday " + time;
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" }).format(d) + ", " + time;
}
function fmtDate(iso) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}
function fmtDur(sec) {
  if (!sec) return "0m";
  const m = Math.round(sec / 60);
  if (m < 60) return m + "m";
  return Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m";
}
const pctOf = (n, d) => (d ? Math.round((n / d) * 100) : 0);

const EVENT_LABEL = {
  identify: "Identified on device",
  overview_view: "Viewed overview",
  session_open: "Opened session",
  session_complete: "Completed session",
  quiz: "Knowledge check",
  exam: "Exam",
  tutor_question: "Asked the tutor",
  lab_open: "Opened engine labs",
  pdf_download: "Downloaded PDF",
};
function eventText(ev) {
  const base = EVENT_LABEL[ev.type] || ev.type;
  if (ev.type === "quiz") return `${base} ${ev.session_id} — ${ev.score}/${ev.total}`;
  if (ev.type === "exam") return `${base} — ${ev.detail || "exam"}: ${ev.score}/${ev.total} (${pctOf(ev.score, ev.total)}%)`;
  if (ev.type === "tutor_question") return `${base}${ev.session_id ? " (" + ev.session_id + ")" : ""}: “${ev.detail || ""}”`;
  if (ev.type === "pdf_download") return `${base} — ${ev.detail || ""}`;
  if (ev.session_id) return `${base} ${ev.session_id} · ${SESSION_TITLE[ev.session_id] || ""}`;
  return base;
}

/* Derive per-student + class analytics from the RPC payload. */
function derive(data) {
  const students = data?.students || [];
  const events = data?.events || [];
  const sessionTime = data?.session_time || [];
  const byReg = new Map();
  for (const s of students) {
    byReg.set(s.reg_no, {
      ...s,
      completed: new Set(),
      quizScore: 0, quizTotal: 0, quizAttempts: 0,
      exams: [], tutorQuestions: [], tutorCount: 0,
      pdfCount: 0, labCount: 0, opens: 0, seconds: 0,
      openedSessions: new Set(), timeline: [], scores: [],
    });
  }
  for (const ev of events) {
    const st = byReg.get(ev.reg_no);
    if (!st) continue;
    st.timeline.push(ev);
    if (ev.type === "session_complete" && ev.session_id) st.completed.add(ev.session_id);
    else if (ev.type === "quiz") {
      st.quizAttempts += 1;
      st.quizScore += ev.score || 0;
      st.quizTotal += ev.total || 0;
      st.scores.push(ev);
    } else if (ev.type === "exam") { st.exams.push(ev); st.scores.push(ev); }
    else if (ev.type === "tutor_question") { st.tutorCount += 1; st.tutorQuestions.push(ev); }
    else if (ev.type === "pdf_download") st.pdfCount += 1;
    else if (ev.type === "lab_open") st.labCount += 1;
  }
  for (const t of sessionTime) {
    const st = byReg.get(t.reg_no);
    if (!st) continue;
    st.seconds += Number(t.seconds) || 0;
    st.opens += Number(t.opens) || 0;
    if (t.opens > 0) st.openedSessions.add(t.session_id);
  }
  const rows = [...byReg.values()].map((st) => {
    const perUnit = UNITS.map((u) =>
      pctOf(u.sessions.filter((s) => st.completed.has(s.id)).length, u.sessions.length));
    return {
      ...st,
      perUnit,
      // Viewed (opened) is first-class: a student who viewed 10 sessions
      // but completed 0 is active, and the table must say so.
      viewed: st.openedSessions.size,
      overall: pctOf(st.completed.size, SESSION_COUNT),
      quizAvg: st.quizTotal ? pctOf(st.quizScore, st.quizTotal) : null,
    };
  });

  // Recent activity feed: latest identified events, views included —
  // not just completions. Events arrive newest-first from the RPC.
  const nameByReg = new Map(students.map((s) => [s.reg_no, s.name]));
  const recent = events.slice(0, 40).map((ev) => ({
    ...ev,
    studentName: nameByReg.get(ev.reg_no) || ev.reg_no,
  }));

  // Anonymous aggregate usage (students who haven't identified yet).
  const anon = data?.anon || null;
  const anonByType = Object.fromEntries(
    (anon?.by_type || []).map((t) => [t.type, t]));
  const anonTotal = anon?.events_total || 0;
  // Most-viewed including anonymous opens (RPC-combined); fall back to
  // identified-only derivation if an older payload has no anon block.
  const mostViewedCombined = (anon?.most_viewed || []).map((v) => ({
    sid: v.session_id,
    opens: Number(v.opens) || 0,
    anonOpens: Number(v.anon_opens) || 0,
    viewers: Number(v.viewers) || 0,
  }));

  const now = Date.now();
  const todayKey = istDateKey(new Date());
  const activeToday = rows.filter((r) => r.last_active && istDateKey(new Date(r.last_active)) === todayKey).length;
  const activeWeek = rows.filter((r) => r.last_active && now - new Date(r.last_active).getTime() < 7 * DAY).length;

  // Most-viewed sessions (opens + distinct viewers).
  const viewMap = new Map();
  for (const t of sessionTime) {
    if (!t.opens) continue;
    const v = viewMap.get(t.session_id) || { sid: t.session_id, opens: 0, viewers: 0, seconds: 0 };
    v.opens += Number(t.opens) || 0;
    v.viewers += 1;
    v.seconds += Number(t.seconds) || 0;
    viewMap.set(t.session_id, v);
  }
  const mostViewed = [...viewMap.values()].sort((a, b) => b.opens - a.opens).slice(0, 10);

  // Per-unit funnel.
  const funnel = UNITS.map((u) => {
    const started = rows.filter((r) => u.sessions.some((s) => r.openedSessions.has(s.id))).length;
    const finishedUnit = rows.filter((r) => u.sessions.every((s) => r.completed.has(s.id))).length;
    const completions = rows.reduce((n, r) => n + u.sessions.filter((s) => r.completed.has(s.id)).length, 0);
    return {
      unit: u, started, finishedUnit,
      avgPct: rows.length ? Math.round(rows.reduce((n, r) => n + r.perUnit[u.id - 1], 0) / rows.length) : 0,
      completionPct: pctOf(completions, rows.length * u.sessions.length),
    };
  });

  // Weakest sessions by knowledge-check score.
  const quizMap = new Map();
  for (const ev of events) {
    if (ev.type !== "quiz" || !ev.session_id) continue;
    const q = quizMap.get(ev.session_id) || { sid: ev.session_id, score: 0, total: 0, attempts: 0, students: new Set() };
    q.score += ev.score || 0; q.total += ev.total || 0; q.attempts += 1; q.students.add(ev.reg_no);
    quizMap.set(ev.session_id, q);
  }
  const weakest = [...quizMap.values()]
    .map((q) => ({ ...q, students: q.students.size, avg: pctOf(q.score, q.total) }))
    .sort((a, b) => a.avg - b.avg || b.attempts - a.attempts)
    .slice(0, 10);

  // Tutor volume: total, last 7 days, per-day (IST) for the last 14 days.
  const tutorEvents = events.filter((e) => e.type === "tutor_question");
  const tutorWeek = tutorEvents.filter((e) => now - new Date(e.created_at).getTime() < 7 * DAY).length;
  const tutorDays = [];
  for (let i = 13; i >= 0; i--) {
    const key = istDateKey(new Date(now - i * DAY));
    tutorDays.push({ key, count: tutorEvents.filter((e) => istDateKey(new Date(e.created_at)) === key).length });
  }
  const tutorBySession = new Map();
  for (const e of tutorEvents) {
    const k = e.session_id || "overview";
    tutorBySession.set(k, (tutorBySession.get(k) || 0) + 1);
  }
  const tutorTop = [...tutorBySession.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const inactive = rows.filter((r) =>
    !r.last_active || now - new Date(r.last_active).getTime() >= 7 * DAY || r.openedSessions.size === 0);

  return {
    rows, activeToday, activeWeek, recent, anonByType, anonTotal,
    mostViewed: mostViewedCombined.length ? mostViewedCombined : mostViewed,
    funnel, weakest, tutorTotal: tutorEvents.length, tutorWeek, tutorDays, tutorTop, inactive,
  };
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export default function TeacherDashboard({ adminEmail, embedded = false }) {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState("overall");
  const [sortDir, setSortDir] = useState(-1);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (embedded) {
        if (!consoleSupabase) throw new Error("not configured");
        const { data: payload, error: rpcError } = await consoleSupabase.rpc("prop_dashboard");
        if (rpcError) throw rpcError;
        setData(payload);
      } else {
        const r = await fetch("/api/propulsion/teacher", { cache: "no-store" });
        if (r.status === 401 || r.status === 403) { router.refresh(); return; }
        if (!r.ok) throw new Error("load failed");
        setData(await r.json());
      }
    } catch (e) {
      setError("Could not load dashboard data. Check your connection and refresh.");
    } finally {
      setLoading(false);
    }
  }, [router, embedded]);
  useEffect(() => { load(); }, [load]);

  const a = useMemo(() => (data ? derive(data) : null), [data]);

  const visibleRows = useMemo(() => {
    if (!a) return [];
    const q = search.trim().toLowerCase();
    const filtered = q
      ? a.rows.filter((r) => (r.name + " " + r.reg_no + " " + r.section).toLowerCase().includes(q))
      : a.rows.slice();
    const val = (r) => {
      if (sortKey.startsWith("unit")) return r.perUnit[Number(sortKey.slice(4)) - 1];
      switch (sortKey) {
        case "name": return r.name.toLowerCase();
        case "reg": return r.reg_no;
        case "section": return (r.section || "").toLowerCase();
        case "quiz": return r.quizAvg ?? -1;
        case "tutor": return r.tutorCount;
        case "viewed": return r.viewed;
        case "time": return r.seconds;
        case "last": return r.last_active ? new Date(r.last_active).getTime() : 0;
        default: return r.overall;
      }
    };
    filtered.sort((x, y) => {
      const vx = val(x), vy = val(y);
      const cmp = typeof vx === "string" ? vx.localeCompare(vy) : vx - vy;
      return cmp * sortDir || x.name.localeCompare(y.name);
    });
    return filtered;
  }, [a, search, sortKey, sortDir]);

  const sel = a && selected ? a.rows.find((r) => r.reg_no === selected) : null;

  const toggleSort = (key) => {
    if (key === sortKey) setSortDir((d) => -d);
    else { setSortKey(key); setSortDir(key === "name" || key === "reg" || key === "section" ? 1 : -1); }
  };
  const arrow = (key) => (sortKey === key ? (sortDir === 1 ? " ↑" : " ↓") : "");

  const exportCsv = () => {
    if (!a) return;
    const head = ["Name", "Register number", "Section",
      "Sessions viewed", "Session opens", "Time on sessions", "Last active",
      ...UNITS.map((u) => `Unit ${u.code} %`), "Overall %", "Sessions completed",
      "Quiz average %", "Quiz attempts", "Exams attempted", "Tutor questions",
      "PDF downloads", "Lab opens", "First seen"];
    const lines = [head.map(csvCell).join(",")];
    for (const r of visibleRows) {
      lines.push([
        r.name, r.reg_no, r.section,
        r.viewed, r.opens, fmtDur(r.seconds),
        r.last_active ? new Date(r.last_active).toISOString() : "",
        ...r.perUnit, r.overall, r.completed.size,
        r.quizAvg ?? "", r.quizAttempts, r.exams.length, r.tutorCount,
        r.pdfCount, r.labCount, fmtDate(r.first_seen),
      ].map(csvCell).join(","));
    }
    const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `propulsion-class-${istDateKey(new Date())}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const signOut = async () => {
    try { await createClient().auth.signOut(); } catch (e) {}
    router.refresh();
  };

  const todayLong = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(new Date());

  return (
    <div className={"ptd" + (embedded ? " ptd-embedded" : "")}>
      <style dangerouslySetInnerHTML={{ __html: DASH_CSS }} />
      <div className="ptd-screen">
        <header className="ptd-head">
          <div>
            <span className="ptd-eyebrow">{COURSE.title} · {COURSE.code}</span>
            <h1>{embedded ? "SME Dashboard" : "Teacher dashboard"}</h1>
            <p className="ptd-sub">{COURSE.program} · Instructor {COURSE.instructor} · {SESSION_COUNT} sessions</p>
          </div>
          <div className="ptd-head-actions">
            <button className="ptd-ghost" onClick={load} disabled={loading}>{loading ? "Loading…" : "↻ Refresh"}</button>
            <button className="ptd-ghost" onClick={exportCsv} disabled={!a || !visibleRows.length}>⤓ CSV export</button>
            <button className="ptd-ghost" onClick={() => window.print()} disabled={!a}>⎙ Print class report</button>
            {!embedded && <button className="ptd-ghost" onClick={signOut}>Sign out{adminEmail ? ` (${adminEmail})` : ""}</button>}
          </div>
        </header>

        {error && <div className="ptd-error" role="alert">{error}</div>}
        {loading && !data && <div className="ptd-empty">Loading class activity…</div>}

        {a && a.rows.length === 0 && (
          <div className="ptd-empty">
            <b>No registered students yet.</b>
            <p>When students open <a href="/propulsion">/propulsion</a> and enter their name and register
            number, their named activity will appear here. Until then, usage still shows below as
            anonymous counts — views and tutor questions with no name attached.</p>
          </div>
        )}

        {a && (
          <>
            <section className="ptd-stats">
              <div className="ptd-stat"><b>{a.rows.length}</b><span>Registered students</span></div>
              <div className="ptd-stat"><b>{a.activeToday}</b><span>Active today</span></div>
              <div className="ptd-stat"><b>{a.activeWeek}</b><span>Active this week</span></div>
              <div className="ptd-stat"><b>{a.anonByType.overview_view?.today || 0}</b><span>Anonymous visits today</span></div>
              <div className="ptd-stat"><b>{a.rows.length ? Math.round(a.rows.reduce((n, r) => n + r.overall, 0) / a.rows.length) : 0}%</b><span>Average completion</span></div>
              <div className="ptd-stat"><b>{a.tutorTotal}</b><span>Tutor questions ({a.tutorWeek} this week)</span></div>
              <div className="ptd-stat"><b>{fmtDur(a.rows.reduce((n, r) => n + r.seconds, 0))}</b><span>Total time on sessions</span></div>
            </section>

            <section className="ptd-card ptd-recent">
              <h2>Recent activity <small>(latest first — views count, not just completions)</small></h2>
              {a.recent.length === 0 ? (
                <p className="ptd-none">No named activity yet. Anonymous usage is counted in the panel below.</p>
              ) : (
                <ul className="ptd-feed">
                  {a.recent.map((ev, i) => (
                    <li key={i}>
                      <span className="ptd-feed-when">{fmtWhen(ev.created_at)}</span>
                      <span className="ptd-feed-who">{ev.studentName}</span>
                      <span className="ptd-feed-what">{eventText(ev)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="ptd-grid">
              <div className="ptd-card">
                <h2>Per-unit funnel</h2>
                {a.funnel.map((f) => (
                  <div key={f.unit.id} className="ptd-funnel-row">
                    <div className="ptd-funnel-top">
                      <b>Unit {f.unit.code} · {f.unit.title}</b>
                      <span>{f.completionPct}% of all sessions done</span>
                    </div>
                    <div className="ptd-bar"><i style={{ width: f.completionPct + "%" }} /></div>
                    <small>{f.started}/{a.rows.length} started · {f.finishedUnit} finished the unit · class average {f.avgPct}%</small>
                  </div>
                ))}
              </div>

              <div className="ptd-card">
                <h2>Most-viewed sessions</h2>
                {a.mostViewed.length === 0 ? <p className="ptd-none">No session views yet.</p> : (
                  <ol className="ptd-rank">
                    {a.mostViewed.map((v) => (
                      <li key={v.sid}>
                        <span className="ptd-rank-id">{v.sid}</span>
                        <span className="ptd-rank-t">{SESSION_TITLE[v.sid] || ""}</span>
                        <span className="ptd-rank-n">{v.opens} opens{v.anonOpens ? ` (${v.anonOpens} anonymous)` : ""} · {v.viewers} students{v.seconds ? ` · ${fmtDur(v.seconds)}` : ""}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="ptd-card">
                <h2>Weakest sessions <small>(knowledge-check average)</small></h2>
                {a.weakest.length === 0 ? <p className="ptd-none">No knowledge checks attempted yet.</p> : (
                  <ol className="ptd-rank">
                    {a.weakest.map((w) => (
                      <li key={w.sid}>
                        <span className="ptd-rank-id">{w.sid}</span>
                        <span className="ptd-rank-t">{SESSION_TITLE[w.sid] || ""}</span>
                        <span className={"ptd-rank-n" + (w.avg < 50 ? " bad" : w.avg < 70 ? " warn" : "")}>
                          {w.avg}% · {w.attempts} attempts · {w.students} students
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="ptd-card">
                <h2>Tutor volume <small>(last 14 days)</small></h2>
                <div className="ptd-tutor-bars" aria-label="Tutor questions per day">
                  {a.tutorDays.map((d) => {
                    const max = Math.max(1, ...a.tutorDays.map((x) => x.count));
                    return (
                      <div key={d.key} className="ptd-tutor-col" title={`${d.key}: ${d.count} questions`}>
                        <i style={{ height: Math.max(3, (d.count / max) * 64) + "px" }} />
                        <span>{d.count || ""}</span>
                      </div>
                    );
                  })}
                </div>
                {a.tutorTop.length > 0 && (
                  <p className="ptd-none">Most asked about: {a.tutorTop.map(([k, n]) =>
                    `${k === "overview" ? "course overview" : k} (${n})`).join(" · ")}</p>
                )}
              </div>

              <div className="ptd-card">
                <h2>Anonymous usage <small>(before students identify — counts only, no names)</small></h2>
                <table className="ptd-anon">
                  <thead>
                    <tr><th></th><th>Today</th><th>7 days</th><th>All time</th></tr>
                  </thead>
                  <tbody>
                    {[
                      ["overview_view", "Overview visits"],
                      ["session_open", "Session views"],
                      ["tutor_question", "Tutor questions"],
                      ["pdf_download", "PDF downloads"],
                      ["exam", "Exam attempts"],
                    ].map(([type, label]) => {
                      const t = a.anonByType[type] || {};
                      return (
                        <tr key={type}>
                          <td>{label}</td>
                          <td>{t.today || 0}</td>
                          <td>{t.week || 0}</td>
                          <td>{t.total || 0}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="ptd-none">
                  {a.anonTotal} anonymous events in total. Most-viewed sessions
                  (left) already include anonymous opens.
                </p>
              </div>
            </section>

            {a.rows.length > 0 && (
            <section className="ptd-card ptd-class">
              <div className="ptd-class-head">
                <h2>Class ({visibleRows.length}{search ? ` of ${a.rows.length}` : ""})</h2>
                <input className="ptd-search" value={search} onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, register number or section…" aria-label="Search students" />
              </div>
              <div className="ptd-table-wrap">
                <table className="ptd-table">
                  <thead>
                    <tr>
                      <th><button onClick={() => toggleSort("name")}>Student{arrow("name")}</button></th>
                      <th><button onClick={() => toggleSort("reg")}>Reg no.{arrow("reg")}</button></th>
                      <th><button onClick={() => toggleSort("section")}>Section{arrow("section")}</button></th>
                      <th className="num"><button onClick={() => toggleSort("viewed")}>Viewed{arrow("viewed")}</button></th>
                      <th className="num"><button onClick={() => toggleSort("time")}>Time{arrow("time")}</button></th>
                      <th><button onClick={() => toggleSort("last")}>Last active{arrow("last")}</button></th>
                      {UNITS.map((u) => (
                        <th key={u.id} className="num"><button onClick={() => toggleSort("unit" + u.id)}>U{u.code}{arrow("unit" + u.id)}</button></th>
                      ))}
                      <th className="num"><button onClick={() => toggleSort("overall")}>Overall{arrow("overall")}</button></th>
                      <th className="num"><button onClick={() => toggleSort("quiz")}>Quiz avg{arrow("quiz")}</button></th>
                      <th className="num"><button onClick={() => toggleSort("tutor")}>Tutor Qs{arrow("tutor")}</button></th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((r) => (
                      <tr key={r.reg_no} className={selected === r.reg_no ? "sel" : ""}
                        onClick={() => setSelected(selected === r.reg_no ? null : r.reg_no)}
                        title="Tap for student detail">
                        <td className="ptd-name">{r.name}</td>
                        <td className="mono">{r.reg_no}</td>
                        <td>{r.section || "—"}</td>
                        <td className="num"><b>{r.viewed}</b>/{SESSION_COUNT}<span className="ptd-mini-bar"><i style={{ width: pctOf(r.viewed, SESSION_COUNT) + "%" }} /></span></td>
                        <td className="num">{fmtDur(r.seconds)}</td>
                        <td>{fmtWhen(r.last_active)}</td>
                        {r.perUnit.map((p, i) => <td key={i} className="num">{p}%</td>)}
                        <td className="num"><b>{r.overall}%</b><span className="ptd-mini-bar"><i style={{ width: r.overall + "%" }} /></span></td>
                        <td className="num">{r.quizAvg == null ? "—" : r.quizAvg + "%"}</td>
                        <td className="num">{r.tutorCount}</td>
                      </tr>
                    ))}
                    {visibleRows.length === 0 && (
                      <tr><td colSpan={14} className="ptd-none">No students match “{search}”.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="ptd-hint">Tap a student for their timeline, scores and tutor questions. Viewed = sessions opened, whether completed or not.</p>
            </section>
            )}

            {sel && (
              <section className="ptd-card ptd-detail">
                <div className="ptd-class-head">
                  <h2>{sel.name} <small>{sel.reg_no}{sel.section ? " · " + sel.section : ""}</small></h2>
                  <button className="ptd-ghost" onClick={() => setSelected(null)}>Close ✕</button>
                </div>
                <p className="ptd-sub">
                  {sel.viewed}/{SESSION_COUNT} sessions viewed · {sel.completed.size} complete ({sel.overall}%) ·
                  {" "}{fmtDur(sel.seconds)} on sessions · {sel.opens} session opens ·
                  {" "}quiz average {sel.quizAvg == null ? "—" : sel.quizAvg + "%"} ({sel.quizAttempts} attempts) ·
                  {" "}{sel.exams.length} exams · {sel.tutorCount} tutor questions ·
                  {" "}{sel.pdfCount} PDF downloads · {sel.labCount} lab opens ·
                  {" "}first seen {fmtDate(sel.first_seen)} · last active {fmtWhen(sel.last_active)}
                </p>
                <h3>Completion by session</h3>
                {UNITS.map((u) => (
                  <div key={u.id} className="ptd-unit-chips">
                    <span className="ptd-unit-lbl">Unit {u.code}</span>
                    {u.sessions.map((s) => (
                      <span key={s.id}
                        className={"ptd-chip" + (sel.completed.has(s.id) ? " done" : sel.openedSessions.has(s.id) ? " opened" : "")}
                        title={`${s.id} ${s.title}${sel.completed.has(s.id) ? " — complete" : sel.openedSessions.has(s.id) ? " — opened" : ""}`}>
                        {s.id}
                      </span>
                    ))}
                  </div>
                ))}
                <p className="ptd-hint">Green = complete · outlined = opened, not completed.</p>

                <div className="ptd-detail-grid">
                  <div>
                    <h3>Scores</h3>
                    {sel.scores.length === 0 ? <p className="ptd-none">No quiz or exam attempts yet.</p> : (
                      <ul className="ptd-list">
                        {sel.scores.slice(0, 40).map((ev, i) => (
                          <li key={i}><span>{fmtWhen(ev.created_at)}</span>{eventText(ev)}</li>
                        ))}
                      </ul>
                    )}
                    <h3>Tutor questions</h3>
                    {sel.tutorQuestions.length === 0 ? <p className="ptd-none">No tutor questions yet.</p> : (
                      <ul className="ptd-list">
                        {sel.tutorQuestions.slice(0, 40).map((ev, i) => (
                          <li key={i}><span>{fmtWhen(ev.created_at)}{ev.session_id ? " · " + ev.session_id : ""}</span>“{ev.detail}”</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div>
                    <h3>Timeline</h3>
                    {sel.timeline.length === 0 ? <p className="ptd-none">No activity recorded yet.</p> : (
                      <ul className="ptd-list">
                        {sel.timeline.slice(0, 100).map((ev, i) => (
                          <li key={i}><span>{fmtWhen(ev.created_at)}</span>{eventText(ev)}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>
            )}
          </>
        )}
        <footer className="ptd-foot">
          {embedded ? <a href="/propulsion" target="_blank" rel="noreferrer">Open Propulsion module ↗</a> : <a href="/propulsion">← Propulsion</a>}
          {data?.generated_at && <span>Data as of {fmtWhen(data.generated_at)} IST</span>}
        </footer>
      </div>

      {/* ── printable class report (print CSS only) ── */}
      {a && (
        <div className="ptd-print" aria-hidden="true">
          <h1>{COURSE.title} ({COURSE.code}) — Class Report</h1>
          <p>{COURSE.program} · Instructor {COURSE.instructor}</p>
          <p>Generated {todayLong} (IST)</p>
          <h2>Summary</h2>
          <p>
            {a.rows.length} registered students · {a.activeToday} active today · {a.activeWeek} active this week ·
            average completion {a.rows.length ? Math.round(a.rows.reduce((n, r) => n + r.overall, 0) / a.rows.length) : 0}% ·
            {a.tutorTotal} tutor questions in total ({a.tutorWeek} this week).
          </p>
          <p>
            Anonymous usage (before students identify, counts only):
            {" "}{a.anonByType.overview_view?.total || 0} overview visits ·
            {" "}{a.anonByType.session_open?.total || 0} session views ·
            {" "}{a.anonByType.tutor_question?.total || 0} tutor questions ·
            {" "}{a.anonByType.pdf_download?.total || 0} PDF downloads ·
            {" "}{a.anonByType.exam?.total || 0} exam attempts, all time.
          </p>
          <h2>Completion by unit</h2>
          <table>
            <thead><tr><th>Unit</th><th>Started</th><th>Finished unit</th><th>Class average</th><th>All sessions done</th></tr></thead>
            <tbody>
              {a.funnel.map((f) => (
                <tr key={f.unit.id}>
                  <td>Unit {f.unit.code} · {f.unit.title}</td>
                  <td>{f.started}/{a.rows.length}</td>
                  <td>{f.finishedUnit}</td>
                  <td>{f.avgPct}%</td>
                  <td>{f.completionPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h2>Weak sessions (knowledge-check average)</h2>
          {a.weakest.length === 0 ? <p>No knowledge checks attempted yet.</p> : (
            <table>
              <thead><tr><th>Session</th><th>Title</th><th>Average</th><th>Attempts</th><th>Students</th></tr></thead>
              <tbody>
                {a.weakest.map((w) => (
                  <tr key={w.sid}><td>{w.sid}</td><td>{SESSION_TITLE[w.sid] || ""}</td><td>{w.avg}%</td><td>{w.attempts}</td><td>{w.students}</td></tr>
                ))}
              </tbody>
            </table>
          )}
          <h2>Inactive students (7+ days, or never opened a session)</h2>
          {a.inactive.length === 0 ? <p>Everyone has been active in the last 7 days.</p> : (
            <table>
              <thead><tr><th>Name</th><th>Register number</th><th>Section</th><th>Overall</th><th>Last active</th></tr></thead>
              <tbody>
                {a.inactive.map((r) => (
                  <tr key={r.reg_no}>
                    <td>{r.name}</td><td>{r.reg_no}</td><td>{r.section || "—"}</td>
                    <td>{r.overall}%</td>
                    <td>{r.openedSessions.size === 0 ? "Never opened a session" : fmtDate(r.last_active)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

const DASH_CSS = `
.ptd{min-height:100dvh;background:#0d1510;color:#f4eee9;
  font-family:var(--font-sans),Inter,system-ui,sans-serif;padding:28px clamp(14px,3vw,40px) 48px}
.ptd *{box-sizing:border-box}
.ptd-eyebrow{font-family:var(--font-mono),ui-monospace,monospace;font-size:9.5px;letter-spacing:.16em;
  text-transform:uppercase;color:#22c55e;font-weight:700}
.ptd-head{display:flex;justify-content:space-between;align-items:flex-end;gap:18px;flex-wrap:wrap;max-width:1280px;margin:0 auto}
.ptd-head h1{margin:6px 0 4px;font-size:32px;letter-spacing:-.02em}
.ptd-sub{margin:0;font-size:13.5px;color:#c8b9af;line-height:1.55}
.ptd-head-actions{display:flex;gap:8px;flex-wrap:wrap}
.ptd-ghost{background:#1a2a1f;border:1px solid #38503f;color:#c8b9af;border-radius:10px;padding:9px 14px;
  font-size:13px;font-weight:700;cursor:pointer;font-family:inherit}
.ptd-ghost:hover:not(:disabled){border-color:#22c55e;color:#f4eee9}
.ptd-ghost:disabled{opacity:.5;cursor:default}
.ptd-error{max-width:1280px;margin:20px auto 0;padding:14px 16px;border-radius:12px;
  background:rgba(248,113,113,.12);border:1px solid rgba(248,113,113,.45);color:#fecaca;font-size:14px}
.ptd-empty{max-width:1280px;margin:28px auto 0;padding:28px;border-radius:16px;background:#15211a;
  border:1px solid #2c4234;font-size:14.5px;line-height:1.6;color:#c8b9af}
.ptd-empty b{color:#f4eee9;font-size:17px}
.ptd-empty a{color:#22c55e}
.ptd-stats{max-width:1280px;margin:24px auto 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
.ptd-stat{background:#15211a;border:1px solid #2c4234;border-radius:14px;padding:16px 18px}
.ptd-stat b{display:block;font-size:28px;letter-spacing:-.02em;color:#4ade80}
.ptd-stat span{display:block;margin-top:3px;font-size:12px;color:#8f8078;font-weight:600}
.ptd-recent{max-width:1280px;margin:14px auto 0}
.ptd-feed{list-style:none;margin:0;padding:0;max-height:340px;overflow-y:auto}
.ptd-feed li{display:flex;gap:14px;align-items:baseline;padding:7px 0;border-bottom:1px solid #223128;font-size:13.5px}
.ptd-feed li:last-child{border-bottom:0}
.ptd-feed-when{color:#8f8078;font-size:11.5px;font-family:var(--font-mono),ui-monospace,monospace;white-space:nowrap;min-width:118px}
.ptd-feed-who{color:#4ade80;font-weight:700;white-space:nowrap}
.ptd-feed-what{color:#c8b9af}
.ptd-anon{width:100%;border-collapse:collapse;font-size:13.5px}
.ptd-anon th{text-align:right;color:#22c55e;font-family:var(--font-mono),ui-monospace,monospace;
  font-size:10px;letter-spacing:.08em;text-transform:uppercase;padding:6px 8px;border-bottom:1px solid #38503f}
.ptd-anon th:first-child{text-align:left}
.ptd-anon td{padding:8px;border-bottom:1px solid #223128;color:#c8b9af;text-align:right;font-variant-numeric:tabular-nums}
.ptd-anon td:first-child{text-align:left;color:#f4eee9}
.ptd-anon tr:last-child td{border-bottom:0}
.ptd-grid{max-width:1280px;margin:14px auto 0;display:grid;grid-template-columns:1fr 1fr;gap:14px}
.ptd-card{background:#15211a;border:1px solid #2c4234;border-radius:16px;padding:20px 22px}
.ptd-card h2{margin:0 0 14px;font-size:17px;letter-spacing:-.01em}
.ptd-card h2 small{color:#8f8078;font-size:12px;font-weight:600}
.ptd-card h3{margin:20px 0 10px;font-size:14px;color:#4ade80}
.ptd-none{font-size:13.5px;color:#8f8078;line-height:1.55;margin:6px 0}
.ptd-funnel-row{margin-bottom:14px}
.ptd-funnel-top{display:flex;justify-content:space-between;gap:12px;font-size:13.5px}
.ptd-funnel-top span{color:#4ade80;font-weight:700;white-space:nowrap}
.ptd-funnel-row small{display:block;margin-top:5px;color:#8f8078;font-size:12px}
.ptd-bar{height:8px;border-radius:5px;background:#1a2a1f;border:1px solid #223128;overflow:hidden;margin-top:7px}
.ptd-bar i{display:block;height:100%;background:linear-gradient(120deg,#86efac,#16a34a);border-radius:5px}
.ptd-rank{list-style:none;margin:0;padding:0}
.ptd-rank li{display:flex;align-items:baseline;gap:10px;padding:7px 0;border-bottom:1px solid #223128;font-size:13.5px}
.ptd-rank li:last-child{border-bottom:0}
.ptd-rank-id{font-family:var(--font-mono),ui-monospace,monospace;font-weight:700;color:#22c55e;min-width:34px}
.ptd-rank-t{flex:1;color:#f4eee9}
.ptd-rank-n{color:#8f8078;font-size:12.5px;white-space:nowrap}
.ptd-rank-n.warn{color:#fbbf24}.ptd-rank-n.bad{color:#f87171}
.ptd-tutor-bars{display:flex;align-items:flex-end;gap:6px;height:92px;padding-top:6px}
.ptd-tutor-col{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;height:100%}
.ptd-tutor-col i{display:block;width:100%;max-width:26px;background:linear-gradient(180deg,#4ade80,#15803d);border-radius:4px 4px 0 0}
.ptd-tutor-col span{font-size:10.5px;color:#8f8078;font-family:var(--font-mono),ui-monospace,monospace;min-height:13px}
.ptd-class{max-width:1280px;margin:14px auto 0}
.ptd-class-head{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap}
.ptd-class-head h2{margin:0}
.ptd-class-head h2 small{color:#8f8078;font-size:13px}
.ptd-search{background:#1a2a1f;border:1px solid #2c4234;border-radius:10px;color:#f4eee9;
  padding:10px 14px;font-size:14px;min-width:min(340px,100%);outline:none;font-family:inherit}
.ptd-search:focus{border-color:#22c55e}
.ptd-table-wrap{overflow-x:auto;margin-top:14px}
.ptd-table{width:100%;border-collapse:collapse;font-size:13.5px;min-width:900px}
.ptd-table th{text-align:left;padding:0;border-bottom:1px solid #38503f}
.ptd-table th button{background:none;border:0;color:#22c55e;font-family:var(--font-mono),ui-monospace,monospace;
  font-size:10px;letter-spacing:.08em;text-transform:uppercase;font-weight:700;padding:10px 10px;cursor:pointer;white-space:nowrap}
.ptd-table th.num,.ptd-table td.num{text-align:right}
.ptd-table td{padding:11px 10px;border-bottom:1px solid #223128;color:#c8b9af;vertical-align:middle}
.ptd-table tbody tr{cursor:pointer}
.ptd-table tbody tr:hover td{background:#1a2a1f}
.ptd-table tbody tr.sel td{background:rgba(34,197,94,.1)}
.ptd-name{color:#f4eee9;font-weight:700}
.ptd-table .mono{font-family:var(--font-mono),ui-monospace,monospace;font-size:12.5px}
.ptd-mini-bar{display:block;height:4px;border-radius:3px;background:#1f3025;margin-top:5px;overflow:hidden;min-width:52px}
.ptd-mini-bar i{display:block;height:100%;background:#22c55e}
.ptd-hint{font-size:12px;color:#8f8078;margin:12px 0 0}
.ptd-detail{max-width:1280px;margin:14px auto 0;border-color:#22c55e}
.ptd-unit-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px}
.ptd-unit-lbl{font-family:var(--font-mono),ui-monospace,monospace;font-size:10.5px;font-weight:700;
  color:#8f8078;min-width:52px;text-transform:uppercase;letter-spacing:.06em}
.ptd-chip{font-family:var(--font-mono),ui-monospace,monospace;font-size:11.5px;padding:5px 9px;border-radius:7px;
  background:#1a2a1f;border:1px solid #223128;color:#8f8078}
.ptd-chip.opened{border-color:#22c55e;color:#c8b9af;background:transparent}
.ptd-chip.done{background:rgba(34,197,94,.18);border-color:transparent;color:#4ade80;font-weight:700}
.ptd-detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px 28px}
.ptd-list{list-style:none;margin:0;padding:0;font-size:13.5px;line-height:1.5;color:#c8b9af}
.ptd-list li{padding:7px 0;border-bottom:1px solid #223128}
.ptd-list li span{display:block;font-size:11.5px;color:#8f8078;font-family:var(--font-mono),ui-monospace,monospace;margin-bottom:2px}
.ptd-foot{max-width:1280px;margin:22px auto 0;display:flex;justify-content:space-between;gap:14px;
  font-size:12.5px;color:#8f8078}
.ptd-foot a{color:#8f8078;text-decoration:none;font-weight:700}
.ptd-foot a:hover{color:#22c55e}
.ptd-print{display:none}
@media(max-width:900px){
  .ptd-grid,.ptd-detail-grid{grid-template-columns:1fr}
  .ptd-feed li{flex-wrap:wrap;gap:2px 10px}
  .ptd-feed-when{min-width:0}
  .ptd-head h1{font-size:26px}
  .ptd-rank-n{white-space:normal;text-align:right}
}
@media print{
  .ptd{background:#fff;color:#111;padding:0}
  .ptd-screen{display:none}
  .ptd-print{display:block;font-family:Georgia,serif;font-size:13px;line-height:1.55}
  .ptd-print h1{font-size:21px;margin:0 0 4px}
  .ptd-print h2{font-size:15px;margin:22px 0 8px;border-bottom:2px solid #16a34a;padding-bottom:4px}
  .ptd-print p{margin:4px 0}
  .ptd-print table{width:100%;border-collapse:collapse;margin-top:6px}
  .ptd-print th,.ptd-print td{border:1px solid #bbb;padding:6px 9px;text-align:left;font-size:12.5px}
  .ptd-print th{background:#e8f5ec}
}
/* ── embedded in instructor console as SME Dashboard: coral+teal theme,
      follows console light/dark CSS variables ── */
.ptd-embedded{min-height:0;background:transparent;color:var(--ink);padding:0;font-family:var(--sans)}
.ptd-embedded .ptd-head,.ptd-embedded .ptd-stats,.ptd-embedded .ptd-recent,.ptd-embedded .ptd-grid,
.ptd-embedded .ptd-class,.ptd-embedded .ptd-detail,.ptd-embedded .ptd-foot,
.ptd-embedded .ptd-empty,.ptd-embedded .ptd-error{max-width:none}
.ptd-embedded .ptd-eyebrow{color:var(--accent-ink)}
.ptd-embedded .ptd-head h1{font-family:var(--font-display),Georgia,serif;color:var(--heading);font-size:28px}
.ptd-embedded .ptd-sub{color:var(--dim)}
.ptd-embedded .ptd-ghost{background:var(--panel);border-color:var(--line-2);color:var(--heading)}
.ptd-embedded .ptd-ghost:hover:not(:disabled){border-color:var(--accent2);background:var(--gold-soft);color:var(--heading)}
.ptd-embedded .ptd-card,.ptd-embedded .ptd-stat,.ptd-embedded .ptd-empty{
  background:var(--panel);border-color:var(--line);border-radius:10px}
.ptd-embedded .ptd-stat{border-top:3px solid var(--accent2)}
.ptd-embedded .ptd-stat b{color:var(--heading)}
.ptd-embedded .ptd-stat span,.ptd-embedded .ptd-none,.ptd-embedded .ptd-hint,
.ptd-embedded .ptd-feed-when,.ptd-embedded .ptd-rank-n,.ptd-embedded .ptd-funnel-row small,
.ptd-embedded .ptd-card h2 small,.ptd-embedded .ptd-class-head h2 small,
.ptd-embedded .ptd-unit-lbl,.ptd-embedded .ptd-list li span{color:var(--dim)}
.ptd-embedded .ptd-card h2,.ptd-embedded .ptd-rank-t,.ptd-embedded .ptd-name,
.ptd-embedded .ptd-anon td:first-child,.ptd-embedded .ptd-empty b{color:var(--ink)}
.ptd-embedded .ptd-card h3,.ptd-embedded .ptd-feed-who,.ptd-embedded .ptd-funnel-top span,
.ptd-embedded .ptd-rank-id,.ptd-embedded .ptd-anon th,.ptd-embedded .ptd-table th button,
.ptd-embedded .ptd-empty a{color:var(--accent-ink)}
.ptd-embedded .ptd-feed li,.ptd-embedded .ptd-rank li,.ptd-embedded .ptd-anon td,
.ptd-embedded .ptd-table td,.ptd-embedded .ptd-list li{border-bottom-color:var(--line)}
.ptd-embedded .ptd-feed-what,.ptd-embedded .ptd-anon td,.ptd-embedded .ptd-table td,
.ptd-embedded .ptd-list,.ptd-embedded .ptd-empty{color:var(--ink-soft)}
.ptd-embedded .ptd-anon th,.ptd-embedded .ptd-table th{border-bottom-color:var(--line-2)}
.ptd-embedded .ptd-bar{background:var(--bg-2);border-color:var(--line)}
.ptd-embedded .ptd-bar i{background:linear-gradient(120deg,var(--accent2),var(--primary-bg))}
.ptd-embedded .ptd-tutor-col i{background:linear-gradient(180deg,var(--accent2),var(--primary-bg))}
.ptd-embedded .ptd-tutor-col span{color:var(--dim)}
.ptd-embedded .ptd-search{background:var(--panel-2);border-color:var(--line-2);color:var(--ink)}
.ptd-embedded .ptd-search:focus{border-color:var(--accent2)}
.ptd-embedded .ptd-table tbody tr:hover td{background:var(--panel-2)}
.ptd-embedded .ptd-table tbody tr.sel td{background:var(--gold-soft)}
.ptd-embedded .ptd-mini-bar{background:var(--bg-2)}
.ptd-embedded .ptd-mini-bar i{background:var(--accent2)}
.ptd-embedded .ptd-detail{border-color:var(--accent2)}
.ptd-embedded .ptd-chip{background:var(--panel-2);border-color:var(--line);color:var(--dim)}
.ptd-embedded .ptd-chip.opened{border-color:var(--accent-ink);color:var(--ink-soft)}
.ptd-embedded .ptd-chip.done{background:var(--gold-soft);color:var(--gold-ink)}
.ptd-embedded .ptd-foot,.ptd-embedded .ptd-foot a{color:var(--dim)}
.ptd-embedded .ptd-foot a:hover{color:var(--accent-ink)}
.ptd-embedded .ptd-error{background:var(--red-soft);border-color:var(--line-2);color:var(--red-ink)}
@media print{.ptd-embedded{background:#fff;color:#111}}
`;
