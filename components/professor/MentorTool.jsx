"use client";

/*
 * MentorTool — Mentor OS merged into the Instructor Console (2026-12-17).
 * Same tables the standalone /mentor-os app uses (students, student_profiles,
 * student_career_goals, skills/skill_assessments, sessions), restyled to the
 * maroon + gold ERP shell. Cohort summary, student directory with profile
 * detail (career goal, dream org, clubs, challenge, skill self-ratings),
 * and mentor session notes (view + add). Full Mentor OS remains at
 * /mentor-os for roadmaps, milestones, groups, internships and analytics.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { getRoster } from "@/lib/attendance";

const arr = (v) => (Array.isArray(v) ? v.filter(Boolean) : v ? [v] : []);

export default function MentorTool({ session }) {
  const [roster, setRoster] = useState([]);
  const [profiles, setProfiles] = useState({});
  const [goals, setGoals] = useState({});
  const [skills, setSkills] = useState([]);
  const [ratings, setRatings] = useState({}); // studentId -> {skillId: rating}
  const [sessions, setSessions] = useState([]);
  const [sel, setSel] = useState(null);
  const [q, setQ] = useState("");
  const [careerFilter, setCareerFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [note, setNote] = useState({ focus: "", observations: "", commitments: "" });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!supabaseConfigured || !supabase) { setError("Supabase is not configured."); setLoading(false); return; }
    try {
      const [ros, prof, goal, sk, assess, sess] = await Promise.all([
        getRoster(),
        supabase.from("student_profiles").select("*"),
        supabase.from("student_career_goals").select("*, career_roles(title, short_title)").eq("is_primary", true),
        supabase.from("skills").select("id, name").order("name"),
        supabase.from("skill_assessments").select("student_id, skill_id, rating, assessed_at").order("assessed_at", { ascending: false }),
        supabase.from("sessions").select("*").order("session_date", { ascending: false }).limit(200),
      ]);
      for (const r of [prof, goal, sk, assess, sess]) if (r.error) throw r.error;
      setRoster(ros || []);
      setProfiles(Object.fromEntries((prof.data || []).map((p) => [p.student_id, p])));
      setGoals(Object.fromEntries((goal.data || []).map((g) => [g.student_id, g])));
      setSkills(sk.data || []);
      const rt = {};
      for (const a of assess.data || []) {
        rt[a.student_id] = rt[a.student_id] || {};
        if (rt[a.student_id][a.skill_id] == null) rt[a.student_id][a.skill_id] = a.rating;
      }
      setRatings(rt);
      setSessions(sess.data || []);
    } catch (e) {
      setError(e?.message || "Could not load mentor data.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const goalTitle = (id) => {
    const g = goals[id];
    return g?.career_roles?.title || g?.custom_role_title || "—";
  };
  const avgRating = (id) => {
    const vals = Object.values(ratings[id] || {});
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  };

  const careerDist = useMemo(() => {
    const m = {};
    for (const s of roster) { const t = goalTitle(s.id); m[t] = (m[t] || 0) + 1; }
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roster, goals]);

  const skillAvgs = useMemo(() => skills.map((sk) => {
    const vals = roster.map((s) => ratings[s.id]?.[sk.id]).filter((v) => v != null);
    return { name: sk.name, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null, n: vals.length };
  }).filter((s) => s.avg != null).sort((a, b) => a.avg - b.avg), [skills, roster, ratings]);

  const filtered = roster.filter((s) =>
    (careerFilter === "all" || goalTitle(s.id) === careerFilter) &&
    (!q || `${s.full_name} ${s.reg_no}`.toLowerCase().includes(q.toLowerCase())));

  const selStudent = roster.find((s) => s.id === sel) || null;
  const selSessions = sessions.filter((s) => s.student_id === sel);

  async function addSession(e) {
    e.preventDefault();
    if (!selStudent || !note.focus.trim() || !note.observations.trim()) return;
    setSaving(true); setMsg("");
    try {
      const mentorId = session?.user?.id;
      if (!mentorId) throw new Error("Sign in again to save mentor notes.");
      const { error: err } = await supabase.from("sessions").insert({
        student_id: selStudent.id,
        mentor_id: mentorId,
        focus_area: note.focus.trim(),
        observations: note.observations.trim(),
        student_commitments: note.commitments.trim() || null,
      });
      if (err) throw err;
      setNote({ focus: "", observations: "", commitments: "" });
      setMsg("Mentor session saved.");
      await load();
    } catch (err) { setMsg(err?.message || "Could not save session."); }
    finally { setSaving(false); }
  }

  if (loading) return <div className="mt-wrap"><p className="mt-dim">Loading mentor data…</p><style>{CSS}</style></div>;
  if (error) return <div className="mt-wrap"><p className="mt-err">{error}</p><style>{CSS}</style></div>;

  const p = selStudent ? profiles[selStudent.id] || {} : {};

  return (
    <div className="mt-wrap">
      <div className="mt-head">
        <div>
          <h2 className="mt-title">Mentor Dashboard</h2>
          <p className="mt-dim">B.Sc Aero II-A · Sem IV · {roster.length} students · merged from Mentor OS</p>
        </div>
        <a className="mt-btn ghost" href="/mentor-os" target="_blank" rel="noreferrer">Open full Mentor OS ↗</a>
      </div>

      <div className="mt-cards">
        <div className="mt-card">
          <div className="mt-card-k">Career goals</div>
          {careerDist.length ? careerDist.map(([t, n]) => (
            <div key={t} className="mt-row"><span>{t}</span><b>{n}</b></div>
          )) : <p className="mt-dim">No career goals recorded yet.</p>}
        </div>
        <div className="mt-card">
          <div className="mt-card-k">Skill self-ratings (class avg / 5)</div>
          {skillAvgs.length ? skillAvgs.map((s) => (
            <div key={s.name} className="mt-row"><span>{s.name}</span><b className={s.avg < 3 ? "mt-low" : ""}>{s.avg.toFixed(2)}</b></div>
          )) : <p className="mt-dim">No skill assessments yet.</p>}
        </div>
        <div className="mt-card">
          <div className="mt-card-k">Mentoring activity</div>
          <div className="mt-row"><span>Sessions logged</span><b>{sessions.length}</b></div>
          <div className="mt-row"><span>Students mentored</span><b>{new Set(sessions.map((s) => s.student_id)).size}</b></div>
          <div className="mt-row"><span>Profiles complete</span><b>{Object.keys(profiles).length}/{roster.length}</b></div>
        </div>
      </div>

      <div className="mt-tools">
        <input className="mt-input" placeholder="Search name / reg no" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="mt-input" value={careerFilter} onChange={(e) => setCareerFilter(e.target.value)}>
          <option value="all">All career goals</option>
          {careerDist.map(([t]) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="mt-grid">
        <div className="mt-table-wrap">
          <table className="mt-table">
            <thead><tr><th>S.No</th><th>Reg No</th><th>Student</th><th>Career Goal</th><th>Dream Org</th><th style={{ textAlign: "right" }}>Avg Skill</th></tr></thead>
            <tbody>
              {filtered.map((s) => {
                const avg = avgRating(s.id);
                return (
                  <tr key={s.id} className={sel === s.id ? "on" : ""} onClick={() => setSel(s.id)}>
                    <td>{s.sno}</td><td>{s.reg_no}</td><td><b>{s.full_name}</b></td>
                    <td>{goalTitle(s.id)}</td>
                    <td>{arr(profiles[s.id]?.dream_organizations)[0] || "—"}</td>
                    <td style={{ textAlign: "right" }} className={avg != null && avg < 2.5 ? "mt-low" : ""}>{avg != null ? avg.toFixed(1) : "—"}</td>
                  </tr>
                );
              })}
              {!filtered.length && <tr><td colSpan={6} className="mt-dim" style={{ textAlign: "center" }}>No students match.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="mt-detail">
          {!selStudent ? (
            <p className="mt-dim">Select a student to see their mentor profile, skill ratings and session notes.</p>
          ) : (
            <>
              <h3 className="mt-name">{selStudent.full_name}</h3>
              <p className="mt-dim">{selStudent.reg_no}{selStudent.email ? ` · ${selStudent.email}` : ""}{selStudent.phone ? ` · ${selStudent.phone}` : ""}</p>
              <dl className="mt-dl">
                <dt>Career goal</dt><dd>{goalTitle(selStudent.id)}</dd>
                <dt>Dream organisation</dt><dd>{arr(p.dream_organizations).join(", ") || "—"}</dd>
                <dt>After graduation</dt><dd>{p.after_graduation_plan || "—"}</dd>
                <dt>Clubs</dt><dd>{arr(p.clubs_of_interest).join(", ") || "—"}</dd>
                <dt>Languages</dt><dd>{arr(p.languages).join(", ") || "—"}</dd>
                <dt>Biggest challenge</dt><dd>{p.biggest_challenge || "—"}</dd>
                <dt>Mentor help needed</dt><dd>{p.mentor_help_needed || "—"}</dd>
                <dt>Parent phone</dt><dd>{p.parent_phone || "—"}</dd>
              </dl>
              <div className="mt-card-k" style={{ marginTop: 12 }}>Skill self-ratings</div>
              {skills.map((sk) => {
                const v = ratings[selStudent.id]?.[sk.id];
                return (
                  <div key={sk.id} className="mt-row"><span>{sk.name}</span>
                    <span className="mt-bar"><span style={{ width: `${((v || 0) / 5) * 100}%` }} /></span>
                    <b>{v ?? "—"}</b></div>
                );
              })}
              <div className="mt-card-k" style={{ marginTop: 12 }}>Mentor sessions</div>
              {selSessions.length ? selSessions.map((s) => (
                <div key={s.id} className="mt-session">
                  <b>{s.session_date}</b> · {s.focus_area}
                  <div>{s.observations}</div>
                  {s.student_commitments && <div className="mt-dim">Plan: {s.student_commitments}</div>}
                </div>
              )) : <p className="mt-dim">No sessions logged yet.</p>}
              <form onSubmit={addSession} className="mt-form">
                <input className="mt-input" placeholder="Focus area (e.g. Career plan)" value={note.focus}
                  onChange={(e) => setNote({ ...note, focus: e.target.value })} required />
                <textarea className="mt-input" placeholder="Observations / remarks" rows={3} value={note.observations}
                  onChange={(e) => setNote({ ...note, observations: e.target.value })} required />
                <textarea className="mt-input" placeholder="Plan of action / student commitments" rows={2} value={note.commitments}
                  onChange={(e) => setNote({ ...note, commitments: e.target.value })} />
                <button className="mt-btn" disabled={saving}>{saving ? "Saving…" : "Save mentor session"}</button>
                {msg && <p className="mt-dim">{msg}</p>}
              </form>
            </>
          )}
        </div>
      </div>
      <style>{CSS}</style>
    </div>
  );
}

const CSS = `
.mt-wrap{font-family:Inter,system-ui,sans-serif;color:#26221c}
.mt-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.mt-title{font-family:Newsreader,Georgia,serif;font-size:22px;margin:0;color:#4a1220}
.mt-dim{color:#7a7264;font-size:12.5px;margin:4px 0}
.mt-err{color:#b03a34}
.mt-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-bottom:14px}
.mt-card{background:#fff;border:1px solid #e5ddcb;border-top:3px solid #c9a227;border-radius:10px;padding:12px 14px}
.mt-card-k{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#7a1f33;margin-bottom:8px}
.mt-row{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13px;padding:3px 0}
.mt-low{color:#b03a34}
.mt-tools{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.mt-input{border:1px solid #ddd3ba;border-radius:8px;padding:8px 10px;font-size:13px;background:#fff;font-family:inherit}
.mt-grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(280px,1fr);gap:14px;align-items:start}
@media(max-width:900px){.mt-grid{grid-template-columns:1fr}}
.mt-table-wrap{overflow-x:auto;background:#fff;border:1px solid #e5ddcb;border-radius:10px}
.mt-table{width:100%;border-collapse:collapse;font-size:12.5px}
.mt-table th{background:#4a1220;color:#f3e9d2;text-align:left;padding:8px}
.mt-table td{padding:7px 8px;border-bottom:1px solid #efe8d8}
.mt-table tbody tr{cursor:pointer}
.mt-table tbody tr:hover{background:#faf5e9}
.mt-table tr.on{background:#f7ecd2}
.mt-detail{background:#fff;border:1px solid #e5ddcb;border-radius:10px;padding:14px}
.mt-name{font-family:Newsreader,Georgia,serif;font-size:18px;margin:0;color:#4a1220}
.mt-dl{display:grid;grid-template-columns:130px 1fr;gap:5px 10px;font-size:13px;margin:10px 0}
.mt-dl dt{color:#7a7264}.mt-dl dd{margin:0}
.mt-bar{flex:1;height:5px;background:#efe8d8;border-radius:99px;overflow:hidden}
.mt-bar span{display:block;height:100%;background:#7a1f33}
.mt-session{border-left:3px solid #c9a227;background:#faf5e9;border-radius:0 8px 8px 0;padding:8px 10px;font-size:13px;margin-bottom:8px}
.mt-form{display:flex;flex-direction:column;gap:8px;margin-top:12px}
.mt-btn{background:#7a1f33;color:#f3e9d2;font-weight:600;border:none;border-bottom:2px solid #c9a227;padding:9px 16px;border-radius:8px;cursor:pointer;font-size:13px;text-decoration:none;display:inline-block}
.mt-btn.ghost{background:transparent;color:#7a1f33;border:1px solid #d8c9a3}
.mt-btn:disabled{opacity:.6;cursor:default}
`;
