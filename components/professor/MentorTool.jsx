"use client";

/*
 * MentorTool — full Mentor OS merged into the Instructor Console Mentor tab
 * (2026-12-17, Sid: no redirect to the standalone app; one instructor login,
 * same ERP design). Sub-views: Overview | Students | Sessions | Roadmaps &
 * Milestones | Groups | Internships | Resources | Achievements | Analytics.
 * Calendar lives in the console's own Calendar tab, fed by
 * lib/mentor-calendar.js (fetchMentorCalendarEvents), also used for the
 * Overview "Upcoming" list. All data comes from the Mentor OS tables via
 * the faculty Supabase session (RLS is_faculty()); empty tables render
 * graceful empty states. AI recommendations are read/reviewed here and
 * approved/rejected through the approve_ai_recommendation_atomic RPC;
 * generation stays server-side (cookie session + OpenRouter) and is not
 * faked in the console.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { getRoster } from "@/lib/attendance";
import { fetchMentorCalendarEvents } from "@/lib/mentor-calendar";
import {
  SessionsSection, RoadmapsSection, GroupsSection,
  InternshipsSection, ResourcesSection, AchievementsSection,
} from "./MentorSections";
import {
  CSS, arr, today, fmtDate, titleCase, clean, Empty, Badge, Bar, Kpi, FormPanel,
  statusTone, DOC_CATEGORIES, READINESS_FIELDS, READINESS_STATES,
} from "./MentorShared";

const VIEWS = [
  ["overview", "Overview"], ["students", "Students"], ["sessions", "Sessions"],
  ["roadmaps", "Roadmaps & Milestones"], ["groups", "Groups"],
  ["internships", "Internships"], ["resources", "Resources"],
  ["achievements", "Achievements"], ["analytics", "Analytics"],
];

const must = async (p) => { const r = await p; if (r?.error) throw r.error; return r; };

export default function MentorTool({ session }) {
  const me = session?.user?.id || null;
  const [view, setView] = useState("overview");
  const [d, setD] = useState(null);
  const [upcoming, setUpcoming] = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [sel, setSel] = useState(null);

  const load = useCallback(async () => {
    if (!supabaseConfigured || !supabase) { setError("Supabase is not configured."); setLoading(false); return; }
    const q = (table, build) => {
      let query = supabase.from(table).select("*");
      if (build) query = build(query);
      return query.then((r) => ({ table, ...r }), (e) => ({ table, data: null, error: e }));
    };
    try {
      const roster = await getRoster();
      const results = await Promise.all([
        q("student_profiles"),
        q("student_career_goals", (x) => x.eq("is_primary", true)),
        q("career_roles", (x) => x.order("title")),
        q("skills", (x) => x.order("name")),
        q("skill_assessments", (x) => x.order("assessed_at", { ascending: false })),
        q("sessions", (x) => x.order("session_date", { ascending: false }).limit(500)),
        q("milestones", (x) => x.order("created_at", { ascending: false }).limit(500)),
        q("milestone_tasks", (x) => x.order("order_index")),
        q("groups", (x) => x.order("name")),
        q("group_members"),
        q("internships", (x) => x.order("created_at", { ascending: false })),
        q("internship_opportunities", (x) => x.order("application_deadline", { ascending: true, nullsFirst: false })),
        q("resources", (x) => x.order("title")),
        q("achievements", (x) => x.order("date_achieved", { ascending: false, nullsFirst: false })),
        q("career_readiness"),
        q("student_documents", (x) => x.order("uploaded_at", { ascending: false })),
        q("ai_recommendations", (x) => x.order("created_at", { ascending: false }).limit(100)),
        q("roadmap_progress"),
        q("roadmap_templates"),
        q("roadmap_stage_resources"),
      ]);
      const by = {};
      const warns = [];
      for (const r of results) {
        by[r.table] = r.data || [];
        if (r.error) warns.push(`${r.table}: ${r.error.message}`);
      }
      const ratings = {};
      for (const a of by.skill_assessments) {
        ratings[a.student_id] = ratings[a.student_id] || {};
        if (ratings[a.student_id][a.skill_id] == null) ratings[a.student_id][a.skill_id] = a.rating;
      }
      setD({
        roster: roster || [],
        profiles: Object.fromEntries(by.student_profiles.map((p) => [p.student_id, p])),
        goals: Object.fromEntries(by.student_career_goals.map((g) => [g.student_id, g])),
        roles: by.career_roles,
        skills: by.skills,
        ratings,
        sessions: by.sessions,
        milestones: by.milestones,
        tasks: by.milestone_tasks,
        groups: by.groups,
        groupMembers: by.group_members,
        internships: by.internships,
        opportunities: by.internship_opportunities,
        resources: by.resources,
        achievements: by.achievements,
        readiness: Object.fromEntries(by.career_readiness.map((r) => [r.student_id, r])),
        documents: by.student_documents,
        aiRecs: by.ai_recommendations,
        roadmapProgress: by.roadmap_progress,
        roadmapTemplates: by.roadmap_templates,
        stageResources: by.roadmap_stage_resources,
      });
      setWarnings(warns);
      const to = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);
      setUpcoming(await fetchMentorCalendarEvents(supabase, { from: today(), to }));
    } catch (e) {
      setError(e?.message || "Could not load mentor data.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const run = useCallback(async (fn, okMsg) => {
    setMsg("");
    try {
      if (fn) await fn();
      await load();
      if (okMsg) setMsg(okMsg);
    } catch (e) {
      setMsg(e?.message || "Something went wrong.");
      throw e;
    }
  }, [load]);

  const helpers = useMemo(() => {
    if (!d) return {};
    const nameOf = (id) => d.roster.find((s) => s.id === id)?.full_name || "—";
    const roleById = Object.fromEntries(d.roles.map((r) => [r.id, r]));
    const goalTitle = (id) => {
      const g = d.goals[id];
      return roleById[g?.career_role_id]?.title || g?.custom_role_title || "—";
    };
    const trackOf = (id) => roleById[d.goals[id]?.career_role_id]?.slug || null;
    const avgRating = (id) => {
      const vals = Object.values(d.ratings[id] || {});
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    };
    const readinessScore = (id) => {
      const r = d.readiness[id];
      if (!r) return 0;
      return READINESS_FIELDS.filter(([f]) => ["AVAILABLE", "VERIFIED"].includes(r[f])).length;
    };
    return { nameOf, goalTitle, trackOf, avgRating, readinessScore };
  }, [d]);

  if (loading) return <div className="mt-wrap"><p className="mt-dim">Loading mentor data…</p><style>{CSS}</style></div>;
  if (error || !d) return <div className="mt-wrap"><p className="mt-err">{error || "No mentor data."}</p><style>{CSS}</style></div>;

  const goStudent = (id) => { setSel(id); setView("students"); };
  const ctx = { d, me, run, goStudent, ...helpers };

  return (
    <div className="mt-wrap">
      <div className="mt-head">
        <div>
          <h2 className="mt-title">Mentor</h2>
          <p className="mt-dim">B.Sc Aero II-A · Sem IV · {d.roster.length} students · Mentor OS, inside the instructor console</p>
        </div>
        <button className="mt-btn ghost small" onClick={() => run(null, "Mentor data refreshed.")}>↻ Refresh</button>
      </div>
      <div className="mt-subnav">
        {VIEWS.map(([id, label]) => (
          <button key={id} className={view === id ? "on" : ""} onClick={() => setView(id)}>{label}</button>
        ))}
      </div>
      {msg && <p className={/could not|error|required|invalid|failed/i.test(msg) ? "mt-err" : "mt-ok"}>{msg}</p>}
      {warnings.length > 0 && (
        <div className="mt-warn">Some mentor tables could not be read (they may not be migrated yet) — those sections show empty states: {warnings.join(" · ")}</div>
      )}

      {view === "overview" && <Overview ctx={ctx} upcoming={upcoming} setView={setView} />}
      {view === "students" && <Students ctx={ctx} sel={sel} setSel={setSel} setView={setView} />}
      {view === "sessions" && <SessionsSection ctx={ctx} />}
      {view === "roadmaps" && <RoadmapsSection ctx={ctx} />}
      {view === "groups" && <GroupsSection ctx={ctx} />}
      {view === "internships" && <InternshipsSection ctx={ctx} />}
      {view === "resources" && <ResourcesSection ctx={ctx} />}
      {view === "achievements" && <AchievementsSection ctx={ctx} />}
      {view === "analytics" && <Analytics ctx={ctx} />}
      <style>{CSS}</style>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* AI recommendations (read + approve/reject via atomic RPC)           */
/* ------------------------------------------------------------------ */
function AiRecs({ ctx, studentId = null }) {
  const { d, run, nameOf, goStudent } = ctx;
  const [busy, setBusy] = useState(null);
  const recs = d.aiRecs.filter((r) => !studentId || r.student_id === studentId);
  const pending = recs.filter((r) => r.status === "PENDING");

  async function act(rec, action) {
    setBusy(rec.id);
    try {
      await run(async () => {
        const { error } = await supabase.rpc("approve_ai_recommendation_atomic", {
          p_rec_id: rec.id,
          p_student_id: rec.student_id,
          p_action_type: action,
          p_edits: null,
          p_reason: action === "REJECT" ? "Dismissed from instructor console" : null,
        });
        if (error) throw error;
      }, action === "APPROVE" ? "Recommendation approved (milestone created if applicable)." : "Recommendation dismissed.");
    } catch { /* run() already surfaced the message */ }
    setBusy(null);
  }

  if (!recs.length) return <Empty>No AI copilot recommendations yet. Generation runs in the Mentor OS backend; approved items become milestones here.</Empty>;
  return (
    <div>
      {pending.length > 0 && <p className="mt-dim">{pending.length} pending review</p>}
      {recs.slice(0, studentId ? 10 : 8).map((r) => {
        const a = r.suggested_actions || {};
        return (
          <div key={r.id} className="mt-session">
            <div className="mt-row" style={{ alignItems: "flex-start" }}>
              <span>
                <b>{a.title || titleCase(a.type || "Recommendation")}</b>
                {!studentId && <> · <button className="mt-link" onClick={() => goStudent(r.student_id)}>{nameOf(r.student_id)}</button></>}
                <span className="mt-dim"> · {fmtDate(r.created_at)} · {r.model_name || r.provider}</span>
              </span>
              <Badge tone={statusTone(r.status)}>{titleCase(r.status)}</Badge>
            </div>
            {a.rationale && <div>{a.rationale}</div>}
            {a.suggested_action && <div className="mt-dim">Suggested: {a.suggested_action}{a.priority ? ` · Priority ${titleCase(a.priority)}` : ""}</div>}
            {r.status === "PENDING" && (
              <div className="mt-btnrow" style={{ marginTop: 6 }}>
                <button className="mt-btn small" disabled={busy === r.id} onClick={() => act(r, "APPROVE")}>Approve{a.type === "MILESTONE" ? " → milestone" : ""}</button>
                <button className="mt-btn small ghost" disabled={busy === r.id} onClick={() => act(r, "REJECT")}>Dismiss</button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Overview — mentor command center                                    */
/* ------------------------------------------------------------------ */
function Overview({ ctx, upcoming, setView }) {
  const { d, nameOf, goalTitle, avgRating, goStudent } = ctx;
  const mentored = new Set(d.sessions.map((s) => s.student_id));
  const openMilestones = d.milestones.filter((m) => !["COMPLETED", "CANCELLED"].includes(m.status) && !m.is_archived);
  const overdue = openMilestones.filter((m) => m.target_date && m.target_date < today());
  const pendingAi = d.aiRecs.filter((r) => r.status === "PENDING").length;
  const atRisk = d.roster.map((s) => {
    const avg = avgRating(s.id);
    const reasons = [];
    if (avg != null && avg < 2.5) reasons.push(`skill avg ${avg.toFixed(1)}/5`);
    if (!mentored.has(s.id)) reasons.push("no mentor session");
    if (!d.profiles[s.id]) reasons.push("no profile");
    return { s, avg, reasons };
  }).filter((x) => x.reasons.length >= 2 || (x.avg != null && x.avg < 2));

  const careerDist = useMemo(() => {
    const m = {};
    for (const s of d.roster) { const t = goalTitle(s.id); m[t] = (m[t] || 0) + 1; }
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [d, goalTitle]);

  const skillAvgs = d.skills.map((sk) => {
    const vals = d.roster.map((s) => d.ratings[s.id]?.[sk.id]).filter((v) => v != null);
    return { name: sk.name, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null, n: vals.length };
  }).filter((s) => s.avg != null).sort((a, b) => a.avg - b.avg);

  return (
    <div>
      <div className="mt-kpis">
        <Kpi k="Students" v={d.roster.length} sub={`${Object.keys(d.profiles).length} profiles`} />
        <Kpi k="Sessions logged" v={d.sessions.length} sub={`${mentored.size} students mentored`} />
        <Kpi k="Open milestones" v={openMilestones.length} sub={overdue.length ? `${overdue.length} overdue` : "none overdue"} />
        <Kpi k="Groups" v={d.groups.filter((g) => g.status !== "ARCHIVED").length} sub={`${d.groupMembers.length} memberships`} />
        <Kpi k="Internships" v={d.internships.length} sub={`${d.opportunities.filter((o) => o.is_active !== false).length} open opportunities`} />
        <Kpi k="Achievements" v={d.achievements.length} sub={`${d.achievements.filter((a) => a.is_verified).length} verified`} />
        <Kpi k="AI recommendations" v={pendingAi} sub="pending review" />
      </div>

      <div className="mt-cards">
        <div className="mt-card">
          <div className="mt-card-k">Upcoming (next 60 days)</div>
          {upcoming.length ? upcoming.slice(0, 10).map((e) => (
            <div key={e.id} className="mt-row">
              <span><b>{e.date}</b> · {e.studentId
                ? <button className="mt-link" onClick={() => goStudent(e.studentId)}>{e.title}</button>
                : e.title}</span>
              <Badge>{titleCase(e.type.replace("mentor-", ""))}</Badge>
            </div>
          )) : <Empty>Nothing dated coming up — schedule a session or set milestone target dates. These items also feed the console Calendar tab.</Empty>}
        </div>
        <div className="mt-card">
          <div className="mt-card-k">Needs attention ({atRisk.length})</div>
          {atRisk.length ? atRisk.slice(0, 10).map(({ s, reasons }) => (
            <div key={s.id} className="mt-row">
              <button className="mt-link" onClick={() => goStudent(s.id)}>{s.full_name}</button>
              <span className="mt-dim">{reasons.join(" · ")}</span>
            </div>
          )) : <Empty>No at-risk students by skill average / session coverage.</Empty>}
          {overdue.length > 0 && <p className="mt-err">{overdue.length} milestone(s) past target date — see Roadmaps &amp; Milestones.</p>}
        </div>
        <div className="mt-card">
          <div className="mt-card-k">Career goals</div>
          {careerDist.length ? careerDist.map(([t, n]) => (
            <div key={t} className="mt-row"><span>{t}</span><Bar value={n} max={d.roster.length || 1} label={n} /></div>
          )) : <Empty>No career goals recorded yet.</Empty>}
        </div>
        <div className="mt-card">
          <div className="mt-card-k">Skill self-ratings (class avg / 5, weakest first)</div>
          {skillAvgs.length ? skillAvgs.map((s) => (
            <div key={s.name} className="mt-row"><span>{s.name}</span><Bar value={s.avg} label={s.avg.toFixed(2)} /></div>
          )) : <Empty>No skill assessments yet.</Empty>}
        </div>
      </div>

      <div className="mt-grid">
        <div className="mt-panel">
          <div className="mt-panel-head">
            <span className="mt-card-k" style={{ margin: 0 }}>AI copilot recommendations</span>
            <span className="mt-dim">Approve creates the milestone; dismiss rejects. Generation is backend-only.</span>
          </div>
          <AiRecs ctx={ctx} />
        </div>
        <div className="mt-panel">
          <div className="mt-panel-head">
            <span className="mt-card-k" style={{ margin: 0 }}>Recent mentor sessions</span>
            <button className="mt-link" onClick={() => setView("sessions")}>All sessions →</button>
          </div>
          {d.sessions.length ? d.sessions.slice(0, 6).map((s) => (
            <div key={s.id} className="mt-session">
              <b>{fmtDate(s.session_date)}</b> · <button className="mt-link" onClick={() => goStudent(s.student_id)}>{nameOf(s.student_id)}</button> · {s.focus_area}
              <div className="mt-dim">{s.observations}</div>
            </div>
          )) : <Empty>No sessions logged yet.</Empty>}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Students — directory + full mentor detail                           */
/* ------------------------------------------------------------------ */
function Students({ ctx, sel, setSel, setView }) {
  const { d, me, run, nameOf, goalTitle, avgRating, readinessScore } = ctx;
  const [q, setQ] = useState("");
  const [careerFilter, setCareerFilter] = useState("all");
  const [form, setForm] = useState(null); // profile|goal|readiness|skill|session
  const [docForm, setDocForm] = useState({ title: "", category: "OTHER", file: null });
  const detailRef = useRef(null);
  // The detail panel stacks below the 43-row table at console widths, so a
  // student click updated it off-screen and looked like nothing happened
  // (Sid, 2026-12-18). Scroll it into view when it isn't already visible.
  const scrollToDetail = useCallback(() => {
    requestAnimationFrame(() => {
      const el = detailRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.top > window.innerHeight - 120 || r.bottom < 80) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }, []);
  useEffect(() => { if (sel) scrollToDetail(); }, [sel, scrollToDetail]);

  const careerDist = useMemo(() => {
    const m = {};
    for (const s of d.roster) { const t = goalTitle(s.id); m[t] = (m[t] || 0) + 1; }
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [d, goalTitle]);

  const filtered = d.roster.filter((s) =>
    (careerFilter === "all" || goalTitle(s.id) === careerFilter) &&
    (!q || `${s.full_name} ${s.reg_no}`.toLowerCase().includes(q.toLowerCase())));
  const stu = d.roster.find((s) => s.id === sel) || null;
  const p = stu ? d.profiles[stu.id] || {} : {};
  const g = stu ? d.goals[stu.id] || {} : {};
  const rd = stu ? d.readiness[stu.id] || {} : {};
  const split = (v) => String(v || "").split(",").map((x) => x.trim()).filter(Boolean);

  async function saveProfile(vals) {
    const payload = clean(vals, ["parent_phone", "emergency_contact_number", "after_graduation_plan", "five_year_vision", "why_aviation", "biggest_challenge", "mentor_help_needed", "dgca_status"]);
    payload.dream_organizations = split(vals.dream_organizations);
    payload.clubs_of_interest = split(vals.clubs_of_interest);
    payload.languages = split(vals.languages);
    payload.hobbies = split(vals.hobbies);
    await must(supabase.from("student_profiles").upsert(
      { student_id: stu.id, ...payload, provenance: "MENTOR_ENTERED", updated_at: new Date().toISOString() },
      { onConflict: "student_id" }));
    await run(null, "Student profile saved.");
  }
  async function saveGoal(vals) {
    const payload = clean(vals, ["career_role_id", "custom_role_title", "target_timeline", "mentor_notes"]);
    payload.confidence_level = vals.confidence_level ? Number(vals.confidence_level) : null;
    if (!payload.career_role_id && !payload.custom_role_title) throw new Error("Pick a career role or enter a custom goal.");
    if (g.id) await must(supabase.from("student_career_goals").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", g.id));
    else await must(supabase.from("student_career_goals").insert({ student_id: stu.id, ...payload, is_primary: true, provenance: "MENTOR_ENTERED" }));
    await run(null, "Career goal saved.");
  }
  async function saveReadiness(vals) {
    const payload = {};
    for (const [f] of READINESS_FIELDS) payload[f] = vals[f] || "NOT_REPORTED";
    payload.linkedin_url = vals.linkedin_url?.trim() || null;
    payload.verified_by = me;
    payload.verified_at = new Date().toISOString();
    await must(supabase.from("career_readiness").upsert(
      { student_id: stu.id, ...payload, updated_at: new Date().toISOString() },
      { onConflict: "student_id" }));
    await run(null, "Career readiness saved.");
  }
  async function saveSkill(vals) {
    if (!vals.skill_id || !vals.rating) throw new Error("Pick a skill and a rating.");
    await must(supabase.from("skill_assessments").insert({
      student_id: stu.id, skill_id: vals.skill_id, rating: Number(vals.rating),
      assessment_type: "MENTOR_ASSESSED", assessed_by: me,
      notes: vals.notes?.trim() || null, provenance: "MENTOR_ENTERED",
    }));
    await run(null, "Skill assessment recorded.");
  }
  async function saveSession(vals) {
    let mentorId = me;
    if (!mentorId) {
      const { data } = await supabase.auth.getUser();
      mentorId = data?.user?.id || null;
    }
    if (!mentorId) throw new Error("Your login session has expired — sign out and sign in again, then log the session.");
    await must(supabase.from("sessions").insert({
      student_id: stu.id, mentor_id: mentorId, session_date: vals.session_date || today(),
      focus_area: vals.focus_area?.trim() || "General mentoring",
      observations: vals.observations?.trim() || "Mentor session held.",
      student_commitments: vals.student_commitments?.trim() || null,
      outcome: vals.outcome?.trim() || null,
      follow_up_date: vals.follow_up_date || null,
      follow_up_notes: vals.follow_up_notes?.trim() || null,
      status: "COMPLETED",
    }));
    await run(null, "Mentor session saved.");
  }
  async function uploadDoc(e) {
    e.preventDefault();
    if (!docForm.file || !docForm.title.trim()) { await run(async () => { throw new Error("Pick a file and give it a title."); }).catch(() => {}); return; }
    const path = `${stu.id}/${Date.now()}-${docForm.file.name.replace(/[^\w.\-]+/g, "_")}`;
    await run(async () => {
      const up = await supabase.storage.from("student-documents").upload(path, docForm.file);
      if (up.error) throw up.error;
      await must(supabase.from("student_documents").insert({
        student_id: stu.id, title: docForm.title.trim(), category: docForm.category,
        storage_path: path, file_size_bytes: docForm.file.size,
        mime_type: docForm.file.type || "application/pdf", uploaded_by: me,
      }));
    }, "Document uploaded.").catch(() => {});
    setDocForm({ title: "", category: "OTHER", file: null });
  }
  async function viewDoc(doc) {
    const { data, error } = await supabase.storage.from("student-documents").createSignedUrl(doc.storage_path, 3600);
    if (error || !data?.signedUrl) { await run(async () => { throw new Error(error?.message || "Could not create a view link for this document."); }).catch(() => {}); return; }
    window.open(data.signedUrl, "_blank", "noreferrer");
  }

  const stuSessions = stu ? d.sessions.filter((s) => s.student_id === stu.id) : [];
  const stuMilestones = stu ? d.milestones.filter((m) => m.student_id === stu.id) : [];
  const stuAch = stu ? d.achievements.filter((a) => a.student_id === stu.id) : [];
  const stuIntern = stu ? d.internships.filter((i) => i.student_id === stu.id) : [];
  const stuDocs = stu ? d.documents.filter((x) => x.student_id === stu.id) : [];
  const stuGroups = stu ? d.groups.filter((gr) => d.groupMembers.some((m) => m.group_id === gr.id && m.student_id === stu.id)) : [];
  const stuRoadmap = stu ? d.roadmapProgress.filter((r) => r.student_id === stu.id) : [];

  return (
    <div>
      <div className="mt-tools">
        <input className="mt-input" placeholder="Search name / reg no" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="mt-input" value={careerFilter} onChange={(e) => setCareerFilter(e.target.value)}>
          <option value="all">All career goals</option>
          {careerDist.map(([t]) => <option key={t} value={t}>{t}</option>)}
        </select>
        <span className="mt-dim">{filtered.length} students</span>
      </div>
      <div className="mt-grid">
        <div className="mt-table-wrap">
          <table className="mt-table">
            <thead><tr><th>S.No</th><th>Reg No</th><th>Student</th><th>Career Goal</th><th>Avg Skill</th><th>Sessions</th><th>Readiness</th></tr></thead>
            <tbody>
              {filtered.map((s) => {
                const avg = avgRating(s.id);
                return (
                  <tr key={s.id} className={`clickable${sel === s.id ? " on" : ""}`} tabIndex={0} title={`Open ${s.full_name}'s mentor profile`}
                    onClick={() => { setSel(s.id); setForm(null); scrollToDetail(); }}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSel(s.id); setForm(null); scrollToDetail(); } }}>
                    <td>{s.sno}</td><td>{s.reg_no}</td><td><b>{s.full_name}</b></td>
                    <td>{goalTitle(s.id)}</td>
                    <td className={avg != null && avg < 2.5 ? "mt-low" : ""}>{avg != null ? avg.toFixed(1) : "—"}</td>
                    <td>{d.sessions.filter((x) => x.student_id === s.id).length}</td>
                    <td>{readinessScore(s.id)}/6</td>
                  </tr>
                );
              })}
              {!filtered.length && <tr><td colSpan={7} className="mt-dim" style={{ textAlign: "center" }}>No students match.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="mt-detail" ref={detailRef} style={{ scrollMarginTop: 76 }}>
          {!stu ? <p className="mt-dim">Select a student for their full mentor profile: goal, skills, readiness, documents, sessions, milestones, achievements, internships and AI recommendations.</p> : (
            <>
              <h3 className="mt-name">{stu.full_name}</h3>
              <p className="mt-dim">{stu.reg_no}{stu.email ? ` · ${stu.email}` : ""}{stu.phone ? ` · ${stu.phone}` : ""}</p>
              <dl className="mt-dl">
                <dt>Career goal</dt><dd>{goalTitle(stu.id)}{g.confidence_level ? ` (confidence ${g.confidence_level}/5)` : ""}{g.target_timeline ? ` · ${g.target_timeline}` : ""}</dd>
                <dt>Dream organisation</dt><dd>{arr(p.dream_organizations).join(", ") || "—"}</dd>
                <dt>After graduation</dt><dd>{p.after_graduation_plan || "—"}</dd>
                <dt>Five-year vision</dt><dd>{p.five_year_vision || "—"}</dd>
                <dt>Why aviation</dt><dd>{p.why_aviation || "—"}</dd>
                <dt>Clubs</dt><dd>{arr(p.clubs_of_interest).join(", ") || "—"}</dd>
                <dt>Languages</dt><dd>{arr(p.languages).join(", ") || "—"}</dd>
                <dt>Biggest challenge</dt><dd>{p.biggest_challenge || "—"}</dd>
                <dt>Mentor help needed</dt><dd>{p.mentor_help_needed || "—"}</dd>
                <dt>DGCA status</dt><dd>{p.dgca_status || "—"}</dd>
                <dt>Parent phone</dt><dd>{p.parent_phone || "—"}</dd>
                <dt>Groups</dt><dd>{stuGroups.map((gr) => gr.name).join(", ") || "—"}</dd>
                <dt>Roadmap stage</dt><dd>{stuRoadmap.length ? stuRoadmap.map((r) => `${titleCase(r.track_slug)}: ${titleCase(r.current_stage_key)}`).join(" · ") : "Not set"}</dd>
              </dl>
              <div className="mt-btnrow">
                <button className="mt-btn small ghost" onClick={() => setForm(form === "profile" ? null : "profile")}>Edit profile</button>
                <button className="mt-btn small ghost" onClick={() => setForm(form === "goal" ? null : "goal")}>Edit career goal</button>
                <button className="mt-btn small ghost" onClick={() => setForm(form === "readiness" ? null : "readiness")}>Edit readiness</button>
                <button className="mt-btn small ghost" onClick={() => setForm(form === "skill" ? null : "skill")}>Assess skill</button>
                <button className="mt-btn small" onClick={() => setForm(form === "session" ? null : "session")}>+ Log session for {stu.full_name.split(" ")[0]}</button>
              </div>

              {form === "profile" && (
                <FormPanel title="Edit mentor profile" roster={d.roster} onSave={saveProfile} onClose={() => setForm(null)}
                  fields={[
                    { key: "parent_phone", label: "Parent phone" },
                    { key: "emergency_contact_number", label: "Emergency contact" },
                    { key: "dream_organizations", label: "Dream organisations (comma separated)", wide: true },
                    { key: "after_graduation_plan", label: "After graduation plan", type: "textarea", wide: true },
                    { key: "five_year_vision", label: "Five-year vision", type: "textarea", wide: true },
                    { key: "why_aviation", label: "Why aviation", type: "textarea", wide: true },
                    { key: "clubs_of_interest", label: "Clubs (comma separated)", wide: true },
                    { key: "languages", label: "Languages (comma separated)" },
                    { key: "hobbies", label: "Hobbies (comma separated)" },
                    { key: "biggest_challenge", label: "Biggest challenge", type: "textarea", wide: true },
                    { key: "mentor_help_needed", label: "Mentor help needed", type: "textarea", wide: true },
                    { key: "dgca_status", label: "DGCA status" },
                  ]}
                  initial={{ ...p, dream_organizations: arr(p.dream_organizations).join(", "), clubs_of_interest: arr(p.clubs_of_interest).join(", "), languages: arr(p.languages).join(", "), hobbies: arr(p.hobbies).join(", ") }} />
              )}
              {form === "goal" && (
                <FormPanel title="Edit career goal" roster={d.roster} onSave={saveGoal} onClose={() => setForm(null)}
                  fields={[
                    { key: "career_role_id", label: "Career role", type: "select", options: d.roles.map((r) => ({ value: r.id, label: r.title })) },
                    { key: "custom_role_title", label: "Or custom goal" },
                    { key: "confidence_level", label: "Confidence (1–5)", type: "number", min: 1, max: 5 },
                    { key: "target_timeline", label: "Target timeline" },
                    { key: "mentor_notes", label: "Mentor notes", type: "textarea", wide: true },
                  ]}
                  initial={g} />
              )}
              {form === "readiness" && (
                <FormPanel title="Career readiness checklist" roster={d.roster} onSave={saveReadiness} onClose={() => setForm(null)}
                  fields={[
                    ...READINESS_FIELDS.map(([f, label]) => ({ key: f, label, type: "select", options: READINESS_STATES })),
                    { key: "linkedin_url", label: "LinkedIn URL", wide: true },
                  ]}
                  initial={rd} />
              )}
              {form === "skill" && (
                <FormPanel title="Record mentor skill assessment" roster={d.roster} onSave={saveSkill} onClose={() => setForm(null)}
                  fields={[
                    { key: "skill_id", label: "Skill", type: "select", required: true, options: d.skills.map((s) => ({ value: s.id, label: s.name })) },
                    { key: "rating", label: "Rating (1–5)", type: "select", required: true, options: [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) })) },
                    { key: "notes", label: "Notes", type: "textarea", wide: true },
                  ]} />
              )}
              {form === "session" && (
                <FormPanel title="Log mentor session" roster={d.roster} onSave={saveSession} onClose={() => setForm(null)} aiAssist
                  fields={[
                    { key: "session_date", label: "Date", type: "date" },
                    { key: "follow_up_date", label: "Follow-up date", type: "date" },
                    { key: "focus_area", label: "Focus area", required: true, wide: true },
                    { key: "observations", label: "Observations / remarks", type: "textarea", wide: true },
                    { key: "student_commitments", label: "Plan of action / student commitments", type: "textarea", wide: true },
                    { key: "outcome", label: "Outcome", type: "textarea", wide: true },
                    { key: "follow_up_notes", label: "Follow-up notes", type: "textarea", wide: true },
                  ]}
                  initial={{ session_date: today() }} saveLabel="Save session" />
              )}

              <div className="mt-card-k" style={{ marginTop: 14 }}>Skill ratings</div>
              {d.skills.length ? d.skills.map((sk) => {
                const v = d.ratings[stu.id]?.[sk.id];
                return <div key={sk.id} className="mt-row"><span>{sk.name}</span><Bar value={v ?? null} label={v ?? "—"} /></div>;
              }) : <Empty>No skills defined yet.</Empty>}

              <div className="mt-card-k" style={{ marginTop: 14 }}>Career readiness ({readinessScore(stu.id)}/6)</div>
              {READINESS_FIELDS.map(([f, label]) => (
                <div key={f} className="mt-row"><span>{label}</span><Badge tone={statusTone(rd[f] || "NOT_REPORTED")}>{titleCase(rd[f] || "NOT_REPORTED")}</Badge></div>
              ))}
              {rd.linkedin_url && <div className="mt-row"><span>LinkedIn</span><a href={rd.linkedin_url} target="_blank" rel="noreferrer">Open ↗</a></div>}

              <div className="mt-card-k" style={{ marginTop: 14 }}>Documents ({stuDocs.length})</div>
              {stuDocs.length ? stuDocs.map((doc) => (
                <div key={doc.id} className="mt-row">
                  <span><button className="mt-link" onClick={() => viewDoc(doc)}>{doc.title}</button> <span className="mt-dim">{titleCase(doc.category)} · {fmtDate(doc.uploaded_at)}</span></span>
                  <span>
                    {doc.is_verified ? <Badge tone="ok">Verified</Badge>
                      : <button className="mt-link" onClick={() => run(async () => must(supabase.from("student_documents").update({ is_verified: true, verified_by: me, verified_at: new Date().toISOString() }).eq("id", doc.id)), "Document verified.")}>Verify</button>}
                    <button className="mt-link danger" onClick={() => window.confirm("Delete this document?") && run(async () => {
                      await supabase.storage.from("student-documents").remove([doc.storage_path]);
                      await must(supabase.from("student_documents").delete().eq("id", doc.id));
                    }, "Document deleted.")}>Delete</button>
                  </span>
                </div>
              )) : <Empty>No documents uploaded.</Empty>}
              <form onSubmit={uploadDoc} className="mt-form">
                <input className="mt-input" placeholder="Document title" value={docForm.title} onChange={(e) => setDocForm({ ...docForm, title: e.target.value })} />
                <div className="mt-btnrow">
                  <select className="mt-input" value={docForm.category} onChange={(e) => setDocForm({ ...docForm, category: e.target.value })}>
                    {DOC_CATEGORIES.map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}
                  </select>
                  <input type="file" onChange={(e) => setDocForm({ ...docForm, file: e.target.files?.[0] || null })} />
                  <button className="mt-btn small ghost">Upload</button>
                </div>
              </form>

              <div className="mt-card-k" style={{ marginTop: 14 }}>Milestones &amp; POA ({stuMilestones.length})</div>
              {stuMilestones.length ? stuMilestones.map((m) => (
                <div key={m.id} className="mt-row">
                  <span>{m.title} <span className="mt-dim">· {m.completion_percentage || 0}%{m.target_date ? ` · due ${fmtDate(m.target_date)}` : ""}</span></span>
                  <Badge tone={statusTone(m.status)}>{titleCase(m.status)}</Badge>
                </div>
              )) : <Empty>No milestones. Add one under Roadmaps &amp; Milestones.</Empty>}

              <div className="mt-card-k" style={{ marginTop: 14 }}>Internships ({stuIntern.length}) · Achievements ({stuAch.length})</div>
              {stuIntern.map((i) => <div key={i.id} className="mt-row"><span>{i.organization}{i.role_description ? ` — ${i.role_description}` : ""}</span><Badge tone={statusTone(i.status)}>{titleCase(i.status || "APPLIED")}</Badge></div>)}
              {stuAch.map((a) => <div key={a.id} className="mt-row"><span>{a.title}</span><span className="mt-dim">{fmtDate(a.date_achieved)}</span></div>)}
              {!stuIntern.length && !stuAch.length && <Empty>None recorded yet.</Empty>}

              <div className="mt-card-k" style={{ marginTop: 14 }}>Mentor sessions ({stuSessions.length})</div>
              {stuSessions.length ? stuSessions.map((s) => (
                <div key={s.id} className="mt-session">
                  <b>{fmtDate(s.session_date)}</b> · {s.focus_area} <Badge tone={statusTone(s.status || "COMPLETED")}>{titleCase(s.status || "COMPLETED")}</Badge>
                  <div>{s.observations}</div>
                  {s.student_commitments && <div className="mt-dim">Plan: {s.student_commitments}</div>}
                </div>
              )) : <Empty>No sessions logged yet.</Empty>}

              <div className="mt-card-k" style={{ marginTop: 14 }}>AI copilot recommendations</div>
              <AiRecs ctx={ctx} studentId={stu.id} />
              <p className="mt-dim">Full lists: <button className="mt-link" onClick={() => setView("sessions")}>Sessions</button> · <button className="mt-link" onClick={() => setView("roadmaps")}>Roadmaps &amp; Milestones</button> · <button className="mt-link" onClick={() => setView("analytics")}>Analytics</button></p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Analytics — cohort + per-student, computed from loaded data         */
/* ------------------------------------------------------------------ */
function Analytics({ ctx }) {
  const { d, goalTitle, avgRating, readinessScore, goStudent } = ctx;
  const mentored = new Set(d.sessions.map((s) => s.student_id));
  const avgs = d.roster.map((s) => avgRating(s.id)).filter((v) => v != null);
  const classAvg = avgs.length ? avgs.reduce((a, b) => a + b, 0) / avgs.length : null;
  const readyAvg = d.roster.length ? d.roster.reduce((a, s) => a + readinessScore(s.id), 0) / d.roster.length : 0;

  const careerDist = useMemo(() => {
    const m = {};
    for (const s of d.roster) { const t = goalTitle(s.id); m[t] = (m[t] || 0) + 1; }
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [d, goalTitle]);

  const skillAvgs = d.skills.map((sk) => {
    const vals = d.roster.map((s) => d.ratings[s.id]?.[sk.id]).filter((v) => v != null);
    return { name: sk.name, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null, n: vals.length };
  }).sort((a, b) => (a.avg ?? 99) - (b.avg ?? 99));

  const readinessDist = READINESS_FIELDS.map(([f, label]) => ({
    label,
    available: d.roster.filter((s) => d.readiness[s.id]?.[f] === "AVAILABLE").length,
    verified: d.roster.filter((s) => d.readiness[s.id]?.[f] === "VERIFIED").length,
  }));

  const byMonth = {};
  for (const s of d.sessions) {
    const m = String(s.session_date || "").slice(0, 7);
    if (m) byMonth[m] = (byMonth[m] || 0) + 1;
  }
  const months = Object.entries(byMonth).sort().slice(-8);
  const byType = {};
  for (const s of d.sessions) { const t = s.session_type || "GENERAL_MENTORING"; byType[t] = (byType[t] || 0) + 1; }
  const milestoneByStatus = {};
  for (const m of d.milestones) milestoneByStatus[m.status] = (milestoneByStatus[m.status] || 0) + 1;

  const atRisk = d.roster.map((s) => {
    const avg = avgRating(s.id);
    const reasons = [];
    if (avg != null && avg < 2.5) reasons.push(`low skill avg (${avg.toFixed(1)})`);
    if (avg == null) reasons.push("no skill ratings");
    if (!mentored.has(s.id)) reasons.push("no mentor session");
    if (readinessScore(s.id) <= 1) reasons.push(`readiness ${readinessScore(s.id)}/6`);
    return { s, avg, reasons };
  }).filter((x) => x.reasons.length >= 2).sort((a, b) => (a.avg ?? 9) - (b.avg ?? 9));

  return (
    <div>
      <div className="mt-kpis">
        <Kpi k="Students" v={d.roster.length} sub={`${Object.keys(d.profiles).length} with profiles`} />
        <Kpi k="Class skill avg" v={classAvg != null ? `${classAvg.toFixed(2)}/5` : "—"} sub={`${avgs.length} students rated`} />
        <Kpi k="Mentor coverage" v={`${mentored.size}/${d.roster.length}`} sub={`${d.sessions.length} sessions total`} />
        <Kpi k="Avg readiness" v={`${readyAvg.toFixed(1)}/6`} sub="resume, LinkedIn, ID documents" />
        <Kpi k="Milestones done" v={`${d.milestones.filter((m) => m.status === "COMPLETED").length}/${d.milestones.length}`} sub={`${d.tasks.filter((t) => t.is_completed).length}/${d.tasks.length} POA tasks`} />
        <Kpi k="At-risk students" v={atRisk.length} sub="low skills / no sessions / low readiness" />
      </div>

      <div className="mt-cards">
        <div className="mt-card">
          <div className="mt-card-k">Career distribution</div>
          {careerDist.map(([t, n]) => <div key={t} className="mt-row"><span>{t}</span><Bar value={n} max={d.roster.length || 1} label={n} /></div>)}
        </div>
        <div className="mt-card">
          <div className="mt-card-k">Skill averages (weakest first)</div>
          {skillAvgs.length ? skillAvgs.map((s) => (
            <div key={s.name} className="mt-row"><span>{s.name} <span className="mt-dim">({s.n})</span></span><Bar value={s.avg} label={s.avg != null ? s.avg.toFixed(2) : "—"} /></div>
          )) : <Empty>No skill assessments yet.</Empty>}
        </div>
        <div className="mt-card">
          <div className="mt-card-k">Career readiness summary</div>
          {readinessDist.map((r) => (
            <div key={r.label} className="mt-row"><span>{r.label}</span><span>{r.verified} verified · {r.available} available / {d.roster.length}</span></div>
          ))}
        </div>
        <div className="mt-card">
          <div className="mt-card-k">Session activity</div>
          {months.length ? months.map(([m, n]) => <div key={m} className="mt-row"><span>{m}</span><Bar value={n} max={Math.max(...months.map((x) => x[1]))} label={n} /></div>) : <Empty>No sessions yet.</Empty>}
          {Object.entries(byType).map(([t, n]) => <div key={t} className="mt-row"><span className="mt-dim">{titleCase(t)}</span><b>{n}</b></div>)}
        </div>
        <div className="mt-card">
          <div className="mt-card-k">Milestones by status</div>
          {Object.keys(milestoneByStatus).length ? Object.entries(milestoneByStatus).map(([s, n]) => (
            <div key={s} className="mt-row"><Badge tone={statusTone(s)}>{titleCase(s)}</Badge><b>{n}</b></div>
          )) : <Empty>No milestones yet.</Empty>}
          <div className="mt-row"><span>Internships</span><b>{d.internships.length}</b></div>
          <div className="mt-row"><span>Achievements</span><b>{d.achievements.length}</b></div>
          <div className="mt-row"><span>Groups / members</span><b>{d.groups.length} / {d.groupMembers.length}</b></div>
          <div className="mt-row"><span>Resources</span><b>{d.resources.filter((r) => r.is_active !== false).length} active</b></div>
        </div>
        <div className="mt-card">
          <div className="mt-card-k">At-risk students ({atRisk.length})</div>
          {atRisk.length ? atRisk.slice(0, 12).map(({ s, reasons }) => (
            <div key={s.id} className="mt-row">
              <button className="mt-link" onClick={() => goStudent(s.id)}>{s.full_name}</button>
              <span className="mt-dim">{reasons.join(" · ")}</span>
            </div>
          )) : <Empty>Nobody flagged.</Empty>}
        </div>
      </div>

      <div className="mt-panel">
        <div className="mt-card-k">Per-student analytics</div>
        <div className="mt-table-wrap" style={{ margin: 0 }}>
          <table className="mt-table">
            <thead><tr><th>S.No</th><th>Student</th><th>Career goal</th><th>Skill avg</th><th>Sessions</th><th>Milestones done</th><th>Readiness</th><th>Achievements</th><th>Internships</th></tr></thead>
            <tbody>
              {d.roster.map((s) => {
                const avg = avgRating(s.id);
                const ms = d.milestones.filter((m) => m.student_id === s.id);
                return (
                  <tr key={s.id} className="clickable" onClick={() => goStudent(s.id)}>
                    <td>{s.sno}</td><td><b>{s.full_name}</b></td><td>{goalTitle(s.id)}</td>
                    <td style={{ minWidth: 120 }}><Bar value={avg} label={avg != null ? avg.toFixed(1) : "—"} /></td>
                    <td>{d.sessions.filter((x) => x.student_id === s.id).length}</td>
                    <td>{ms.filter((m) => m.status === "COMPLETED").length}/{ms.length}</td>
                    <td>{readinessScore(s.id)}/6</td>
                    <td>{d.achievements.filter((a) => a.student_id === s.id).length}</td>
                    <td>{d.internships.filter((i) => i.student_id === s.id).length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
