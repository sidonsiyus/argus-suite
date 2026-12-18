"use client";

/*
 * MentorSections — Sessions, Roadmaps & Milestones (incl. POA tasks),
 * Groups, Internships, Resources and Achievements sub-views of the Mentor
 * tab (full Mentor OS merge, 2026-12-17). All CRUD goes straight to the
 * Mentor OS tables via the console's faculty Supabase session (RLS:
 * is_faculty()). ctx is supplied by MentorTool: { d, me, run, nameOf }.
 */
import { useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { ROADMAPS } from "@/lib/mentor-os/roadmaps";
import {
  arr, today, fmtDate, titleCase, clean, Empty, Badge, Bar, FormPanel, statusTone,
  SESSION_TYPES, SESSION_STATUSES, MILESTONE_STATUSES, PRIORITIES, GROUP_CATEGORIES,
  INTERNSHIP_STATUSES, WORK_MODES, RESOURCE_TYPES, ACHIEVEMENT_CATEGORIES,
} from "./MentorShared";

const must = async (p) => { const r = await p; if (r?.error) throw r.error; return r; };
const confirmDel = (what) => typeof window === "undefined" || window.confirm(`Delete ${what}? This cannot be undone.`);

/* ------------------------------------------------------------------ */
/* Sessions                                                            */
/* ------------------------------------------------------------------ */
export function SessionsSection({ ctx }) {
  const { d, me, run, nameOf, goStudent } = ctx;
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [form, setForm] = useState(null); // 'new' | session row

  const rows = d.sessions.filter((s) =>
    (status === "all" || (s.status || "COMPLETED") === status) &&
    (type === "all" || (s.session_type || "GENERAL_MENTORING") === type) &&
    (!q || `${nameOf(s.student_id)} ${s.focus_area} ${s.observations}`.toLowerCase().includes(q.toLowerCase())));

  const fields = [
    { key: "student_id", label: "Student", type: "student", required: true },
    { key: "session_type", label: "Type", type: "select", options: SESSION_TYPES },
    { key: "status", label: "Status", type: "select", options: SESSION_STATUSES },
    { key: "session_date", label: "Session date", type: "date" },
    { key: "scheduled_at", label: "Scheduled at (for planned)", type: "datetime-local" },
    { key: "duration_minutes", label: "Duration (minutes)", type: "number", min: 5, max: 480 },
    { key: "focus_area", label: "Focus area", required: true, wide: true },
    { key: "observations", label: "Observations / remarks", type: "textarea", wide: true },
    { key: "student_commitments", label: "Plan of action / student commitments", type: "textarea", wide: true },
    { key: "outcome", label: "Outcome", type: "textarea", wide: true },
    { key: "follow_up_date", label: "Follow-up date", type: "date" },
    { key: "follow_up_notes", label: "Follow-up notes", type: "textarea", wide: true },
  ];

  async function save(vals) {
    const payload = clean(vals, ["student_id", "session_type", "status", "session_date", "focus_area", "observations", "student_commitments", "outcome", "follow_up_date", "follow_up_notes"]);
    if (!payload.student_id) throw new Error("Pick a student first.");
    payload.session_type = payload.session_type || "GENERAL_MENTORING";
    payload.status = payload.status || "COMPLETED";
    payload.session_date = payload.session_date || today();
    payload.focus_area = payload.focus_area || "General mentoring";
    payload.observations = payload.observations || (payload.status === "PLANNED" ? "Scheduled session." : "Mentor session held.");
    payload.duration_minutes = Number(vals.duration_minutes) || 30;
    payload.scheduled_at = vals.scheduled_at ? new Date(vals.scheduled_at).toISOString() : null;
    if (form === "new") {
      // Resolve mentor id at save time — never rely on a possibly-stale prop.
      let mentorId = me;
      if (!mentorId) {
        const { data } = await supabase.auth.getUser();
        mentorId = data?.user?.id || null;
      }
      if (!mentorId) throw new Error("Your login session has expired — sign out and sign in again, then log the session.");
      await must(supabase.from("sessions").insert({ ...payload, mentor_id: mentorId }));
    } else {
      await must(supabase.from("sessions").update(payload).eq("id", form.id));
    }
    await run(null, form === "new" ? "Mentor session saved." : "Session updated.");
  }

  return (
    <div>
      <div className="mt-tools">
        <input className="mt-input" placeholder="Search student / focus / notes" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="mt-input" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses</option>
          {SESSION_STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
        </select>
        <select className="mt-input" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="all">All types</option>
          {SESSION_TYPES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
        </select>
        <button className="mt-btn small" onClick={() => setForm("new")}>+ Log / schedule session</button>
        <span className="mt-dim">{rows.length} of {d.sessions.length} sessions</span>
      </div>
      {form && (
        <FormPanel title={form === "new" ? "New mentor session" : "Edit session"} fields={fields} roster={d.roster} aiAssist saveLabel="Save session"
          initial={form === "new" ? { session_date: today(), status: "COMPLETED", session_type: "GENERAL_MENTORING", duration_minutes: 30 }
            : { ...form, scheduled_at: form.scheduled_at ? String(form.scheduled_at).slice(0, 16) : "" }}
          onSave={save} onClose={() => setForm(null)} />
      )}
      {!rows.length ? <Empty>No mentor sessions match. Log the first session with the button above.</Empty> : (
        <div className="mt-table-wrap"><table className="mt-table">
          <thead><tr><th>Date</th><th>Student</th><th>Type</th><th>Focus</th><th>Observations / plan</th><th>Status</th><th>Follow-up</th><th></th></tr></thead>
          <tbody>{rows.map((s) => (
            <tr key={s.id}>
              <td style={{ whiteSpace: "nowrap" }}>{fmtDate(s.status === "PLANNED" && s.scheduled_at ? s.scheduled_at : s.session_date)}</td>
              <td><button className="mt-link" onClick={() => goStudent(s.student_id)}>{nameOf(s.student_id)}</button></td>
              <td>{titleCase(s.session_type || "GENERAL_MENTORING")}</td>
              <td><b>{s.focus_area}</b></td>
              <td>{s.observations}{s.student_commitments && <div className="mt-dim">Plan: {s.student_commitments}</div>}{s.outcome && <div className="mt-dim">Outcome: {s.outcome}</div>}</td>
              <td><Badge tone={statusTone(s.status || "COMPLETED")}>{titleCase(s.status || "COMPLETED")}</Badge></td>
              <td>{fmtDate(s.follow_up_date)}</td>
              <td>
                <button className="mt-link" onClick={() => setForm(s)}>Edit</button>
                {s.status === "PLANNED" && <button className="mt-link" onClick={() => run(async () => must(supabase.from("sessions").update({ status: "COMPLETED", session_date: today() }).eq("id", s.id)), "Session marked completed.")}>Complete</button>}
                {s.status !== "CANCELLED" && s.status === "PLANNED" && <button className="mt-link" onClick={() => run(async () => must(supabase.from("sessions").update({ status: "CANCELLED" }).eq("id", s.id)), "Session cancelled.")}>Cancel</button>}
                <button className="mt-link danger" onClick={() => confirmDel("this session") && run(async () => must(supabase.from("sessions").delete().eq("id", s.id)), "Session deleted.")}>Delete</button>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Roadmaps & Milestones (incl. POA tasks)                             */
/* ------------------------------------------------------------------ */
export function RoadmapsSection({ ctx }) {
  const { d, me, run, nameOf, goStudent, trackOf, goalTitle } = ctx;
  const [tab, setTab] = useState("tracks");
  const [track, setTrack] = useState(null);
  const [mq, setMq] = useState("");
  const [mStatus, setMStatus] = useState("all");
  const [mForm, setMForm] = useState(null);
  const [openMilestone, setOpenMilestone] = useState(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [templateEdit, setTemplateEdit] = useState(null);
  const [stageStudent, setStageStudent] = useState("");
  const [stageKey, setStageKey] = useState("");
  const [stageResource, setStageResource] = useState({});

  const tracks = useMemo(() => {
    const tpl = Object.fromEntries(d.roadmapTemplates.map((t) => [t.track_slug, t]));
    const slugs = new Set([...Object.keys(ROADMAPS), ...d.roadmapTemplates.map((t) => t.track_slug)]);
    return [...slugs].map((slug) => {
      const seed = ROADMAPS[slug];
      const t = tpl[slug];
      return {
        slug,
        title: seed?.title || titleCase(slug),
        authority: seed?.authority || "",
        summary: seed?.summary || "",
        stages: (t?.stages?.length ? t.stages : seed?.stages) || [],
        examGuidance: t?.exam_guidance || "",
        source: t ? t.source || "MENTOR_EDITED" : "SEED",
        templateRow: t || null,
      };
    });
  }, [d.roadmapTemplates]);

  const progressOf = (studentId, slug) =>
    d.roadmapProgress.find((p) => p.student_id === studentId && p.track_slug === slug)?.current_stage_key || null;

  const studentsOnTrack = (slug) => d.roster.filter((s) =>
    trackOf(s.id) === slug || d.roadmapProgress.some((p) => p.student_id === s.id && p.track_slug === slug));

  const selTrack = tracks.find((t) => t.slug === track) || tracks[0] || null;

  async function setStage(studentId, slug, key) {
    if (!studentId || !key) throw new Error("Pick a student and a stage.");
    await must(supabase.from("roadmap_progress").upsert(
      { student_id: studentId, track_slug: slug, current_stage_key: key, updated_by: me, updated_at: new Date().toISOString() },
      { onConflict: "student_id,track_slug" }));
    await run(null, "Roadmap stage updated.");
  }

  async function saveTemplate(vals) {
    let stages;
    try { stages = JSON.parse(vals.stages); } catch { throw new Error("Stages must be valid JSON."); }
    if (!Array.isArray(stages) || !stages.length || stages.some((s) => !s.key || !s.title))
      throw new Error("Stages JSON must be a non-empty array of {key, title, phase, objective, criteria[]}.");
    const payload = { track_slug: selTrack.slug, stages, exam_guidance: vals.exam_guidance?.trim() || null, source: "MENTOR_EDITED", updated_by: me, updated_at: new Date().toISOString() };
    if (selTrack.templateRow) await must(supabase.from("roadmap_templates").update({ ...payload, version: (selTrack.templateRow.version || 1) + 1 }).eq("id", selTrack.templateRow.id));
    else await must(supabase.from("roadmap_templates").insert(payload));
    await run(null, "Roadmap template saved.");
  }

  const milestones = d.milestones.filter((m) =>
    (mStatus === "all" || m.status === mStatus) &&
    (!mq || `${nameOf(m.student_id)} ${m.title} ${m.category}`.toLowerCase().includes(mq.toLowerCase())));

  const mFields = [
    { key: "student_id", label: "Student", type: "student", required: true },
    { key: "title", label: "Title (plan of action)", required: true, wide: true },
    { key: "category", label: "Category", required: true, placeholder: "e.g. Aviation Career Development" },
    { key: "priority", label: "Priority", type: "select", options: PRIORITIES },
    { key: "status", label: "Status", type: "select", options: MILESTONE_STATUSES },
    { key: "target_date", label: "Target date", type: "date" },
    { key: "completion_percentage", label: "Completion %", type: "number", min: 0, max: 100 },
    { key: "description", label: "Description / gap addressed", type: "textarea", wide: true },
    { key: "success_criteria", label: "Success criteria", type: "textarea", required: true, wide: true },
    { key: "mentor_feedback", label: "Mentor feedback", type: "textarea", wide: true },
  ];

  async function saveMilestone(vals) {
    const payload = clean(vals, ["student_id", "title", "category", "priority", "status", "target_date", "description", "success_criteria", "mentor_feedback"]);
    payload.priority = payload.priority || "MEDIUM";
    payload.status = payload.status || "NOT_STARTED";
    payload.completion_percentage = Math.max(0, Math.min(100, Number(vals.completion_percentage) || 0));
    if (payload.status === "COMPLETED") payload.completion_percentage = 100;
    if (mForm === "new") {
      await must(supabase.from("milestones").insert({ ...payload, created_by: me, provenance: "MENTOR_ENTERED" }));
    } else {
      const prev = mForm;
      await must(supabase.from("milestones").update({ ...payload, updated_at: new Date().toISOString(), completed_at: payload.status === "COMPLETED" ? new Date().toISOString() : prev.completed_at }).eq("id", prev.id));
      if (prev.status !== payload.status) {
        await supabase.from("milestone_status_history").insert({ milestone_id: prev.id, from_status: prev.status, to_status: payload.status, changed_by: me });
      }
    }
    await run(null, mForm === "new" ? "Milestone / plan of action created." : "Milestone updated.");
  }

  async function addTask(milestoneId) {
    if (!taskTitle.trim()) return;
    const n = d.tasks.filter((t) => t.milestone_id === milestoneId).length;
    await run(async () => must(supabase.from("milestone_tasks").insert({ milestone_id: milestoneId, title: taskTitle.trim(), order_index: n })), "Task added.");
    setTaskTitle("");
  }

  return (
    <div>
      <div className="mt-tools">
        <button className={`mt-btn small ${tab === "tracks" ? "" : "ghost"}`} onClick={() => setTab("tracks")}>Career roadmaps</button>
        <button className={`mt-btn small ${tab === "milestones" ? "" : "ghost"}`} onClick={() => setTab("milestones")}>Milestones &amp; POA tasks ({d.milestones.length})</button>
        <button className={`mt-btn small ${tab === "report" ? "" : "ghost"}`} onClick={() => setTab("report")}>Roadmap report</button>
      </div>

      {tab === "tracks" && (
        <div>
          <div className="mt-tools">
            <select className="mt-input" value={selTrack?.slug || ""} onChange={(e) => { setTrack(e.target.value); setTemplateEdit(null); }}>
              {tracks.map((t) => <option key={t.slug} value={t.slug}>{t.title} ({studentsOnTrack(t.slug).length} students)</option>)}
            </select>
            {selTrack && <Badge>{selTrack.source === "SEED" ? "Seed template" : `Template: ${titleCase(selTrack.source)}`}</Badge>}
            {selTrack && <button className="mt-btn small ghost" onClick={() => setTemplateEdit(selTrack)}>Edit template stages</button>}
          </div>
          {templateEdit && selTrack && (
            <FormPanel title={`Edit roadmap template — ${selTrack.title}`} roster={d.roster}
              fields={[
                { key: "stages", label: "Stages JSON [{key,title,phase,objective,criteria[]}]", type: "textarea", rows: 12, wide: true, required: true },
                { key: "exam_guidance", label: "Exam guidance", type: "textarea", rows: 3, wide: true },
              ]}
              initial={{ stages: JSON.stringify(selTrack.stages, null, 2), exam_guidance: selTrack.examGuidance }}
              onSave={saveTemplate} onClose={() => setTemplateEdit(null)} />
          )}
          {selTrack && (
            <>
              <p className="mt-dim">{selTrack.authority}{selTrack.summary ? ` · ${selTrack.summary}` : ""}</p>
              {selTrack.examGuidance && <div className="mt-session"><b>Exam guidance:</b> {selTrack.examGuidance}</div>}
              {selTrack.stages.map((st, i) => {
                const here = studentsOnTrack(selTrack.slug).filter((s) => progressOf(s.id, selTrack.slug) === st.key);
                const mats = d.stageResources.filter((r) => r.track_slug === selTrack.slug && r.stage_key === st.key);
                return (
                  <div key={st.key} className={`mt-stage${here.length ? " current" : ""}`}>
                    <div className="mt-row" style={{ alignItems: "flex-start" }}>
                      <span><b>{i + 1}. {st.title}</b> <span className="mt-dim">{st.phase}</span></span>
                      <Badge tone={here.length ? "warn" : ""}>{here.length} student{here.length === 1 ? "" : "s"} here</Badge>
                    </div>
                    {st.objective && <div className="mt-dim">{st.objective}</div>}
                    {arr(st.criteria).map((c) => <div key={c} className="mt-dim">• {c}</div>)}
                    {here.length > 0 && <div style={{ fontSize: 12.5, marginTop: 4 }}>{here.map((s) => (
                      <button key={s.id} className="mt-link" onClick={() => goStudent(s.id)}>{s.full_name}</button>))}</div>}
                    <div style={{ fontSize: 12.5, marginTop: 4 }}>
                      {mats.map((r) => {
                        const res = d.resources.find((x) => x.id === r.resource_id);
                        return (
                          <span key={r.id} style={{ marginRight: 8 }}>
                            {res?.url ? <a href={res.url} target="_blank" rel="noreferrer">{res.title}</a> : res?.title || "Resource"}
                            <button className="mt-link danger" onClick={() => run(async () => must(supabase.from("roadmap_stage_resources").delete().eq("id", r.id)), "Stage resource removed.")}>✕</button>
                          </span>
                        );
                      })}
                      <select className="mt-input" style={{ padding: "4px 6px", fontSize: 12 }} value={stageResource[st.key] || ""}
                        onChange={(e) => setStageResource({ ...stageResource, [st.key]: e.target.value })}>
                        <option value="">Attach resource…</option>
                        {d.resources.filter((r) => r.is_active !== false).map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
                      </select>
                      <button className="mt-link" disabled={!stageResource[st.key]}
                        onClick={() => run(async () => must(supabase.from("roadmap_stage_resources").insert({ track_slug: selTrack.slug, stage_key: st.key, resource_id: stageResource[st.key], created_by: me })), "Resource attached to stage.")}>Attach</button>
                    </div>
                  </div>
                );
              })}
              <div className="mt-panel">
                <div className="mt-card-k">Set a student&apos;s stage on this track</div>
                <div className="mt-tools" style={{ margin: 0 }}>
                  <select className="mt-input" value={stageStudent} onChange={(e) => setStageStudent(e.target.value)}>
                    <option value="">Select student…</option>
                    {d.roster.map((s) => <option key={s.id} value={s.id}>{s.sno}. {s.full_name} — {goalTitle(s.id)}</option>)}
                  </select>
                  <select className="mt-input" value={stageKey} onChange={(e) => setStageKey(e.target.value)}>
                    <option value="">Select stage…</option>
                    {selTrack.stages.map((st) => <option key={st.key} value={st.key}>{st.title}</option>)}
                  </select>
                  <button className="mt-btn small" onClick={() => run(() => setStage(stageStudent, selTrack.slug, stageKey))}>Save stage</button>
                </div>
                <div style={{ marginTop: 10 }}>
                  {studentsOnTrack(selTrack.slug).length ? studentsOnTrack(selTrack.slug).map((s) => {
                    const key = progressOf(s.id, selTrack.slug);
                    const st = selTrack.stages.find((x) => x.key === key);
                    return <div key={s.id} className="mt-row"><button className="mt-link" onClick={() => goStudent(s.id)}>{s.full_name}</button><span>{st ? st.title : "Stage not set"}</span></div>;
                  }) : <Empty>No students on this track yet — set a stage above or update a student&apos;s career goal.</Empty>}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {tab === "report" && (
        <div className="mt-table-wrap"><table className="mt-table">
          <thead><tr><th>Track</th><th>Students</th><th>Stage set</th><th>Avg stage</th><th>Distribution</th></tr></thead>
          <tbody>{tracks.map((t) => {
            const studs = studentsOnTrack(t.slug);
            const idx = studs.map((s) => t.stages.findIndex((x) => x.key === progressOf(s.id, t.slug))).filter((i) => i >= 0);
            return (
              <tr key={t.slug}>
                <td><b>{t.title}</b></td><td>{studs.length}</td><td>{idx.length}</td>
                <td>{idx.length ? `${(idx.reduce((a, b) => a + b, 0) / idx.length + 1).toFixed(1)} / ${t.stages.length}` : "—"}</td>
                <td>{t.stages.map((st) => `${st.title}: ${studs.filter((s) => progressOf(s.id, t.slug) === st.key).length}`).join(" · ")}</td>
              </tr>
            );
          })}</tbody>
        </table></div>
      )}

      {tab === "milestones" && (
        <div>
          <div className="mt-tools">
            <input className="mt-input" placeholder="Search student / milestone" value={mq} onChange={(e) => setMq(e.target.value)} />
            <select className="mt-input" value={mStatus} onChange={(e) => setMStatus(e.target.value)}>
              <option value="all">All statuses</option>
              {MILESTONE_STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
            </select>
            <button className="mt-btn small" onClick={() => setMForm("new")}>+ New milestone / POA</button>
            <span className="mt-dim">{milestones.length} shown</span>
          </div>
          {mForm && (
            <FormPanel title={mForm === "new" ? "New milestone / plan of action" : "Edit milestone"} fields={mFields} roster={d.roster}
              initial={mForm === "new" ? { priority: "MEDIUM", status: "NOT_STARTED", category: "Aviation Career Development" } : mForm}
              onSave={saveMilestone} onClose={() => setMForm(null)} />
          )}
          {!milestones.length ? <Empty>No milestones yet. Create a plan of action for a student above.</Empty> : (
            <div className="mt-table-wrap"><table className="mt-table">
              <thead><tr><th>Student</th><th>Milestone</th><th>Priority</th><th>Status</th><th>Progress</th><th>Target</th><th>Tasks</th><th></th></tr></thead>
              <tbody>{milestones.map((m) => {
                const tasks = d.tasks.filter((t) => t.milestone_id === m.id).sort((a, b) => (a.order_index || 0) - (b.order_index || 0));
                const done = tasks.filter((t) => t.is_completed).length;
                const open = openMilestone === m.id;
                return [
                  <tr key={m.id} className={open ? "on" : ""}>
                    <td><button className="mt-link" onClick={() => goStudent(m.student_id)}>{nameOf(m.student_id)}</button></td>
                    <td><b>{m.title}</b>{m.is_ai_suggested && <> <Badge>AI suggested</Badge></>}<div className="mt-dim">{m.category}{m.description ? ` · ${m.description}` : ""}</div></td>
                    <td><Badge tone={m.priority === "CRITICAL" || m.priority === "HIGH" ? "warn" : ""}>{titleCase(m.priority)}</Badge></td>
                    <td>
                      <select className="mt-input" style={{ padding: "4px 6px", fontSize: 12 }} value={m.status}
                        onChange={(e) => run(async () => {
                          const st = e.target.value;
                          await must(supabase.from("milestones").update({ status: st, completion_percentage: st === "COMPLETED" ? 100 : m.completion_percentage, completed_at: st === "COMPLETED" ? new Date().toISOString() : m.completed_at, updated_at: new Date().toISOString() }).eq("id", m.id));
                          await supabase.from("milestone_status_history").insert({ milestone_id: m.id, from_status: m.status, to_status: st, changed_by: me });
                        }, "Milestone status updated.")}>
                        {MILESTONE_STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
                      </select>
                    </td>
                    <td style={{ minWidth: 110 }}><Bar value={m.completion_percentage || 0} max={100} label={`${m.completion_percentage || 0}%`} /></td>
                    <td>{fmtDate(m.target_date)}</td>
                    <td>{done}/{tasks.length}</td>
                    <td>
                      <button className="mt-link" onClick={() => setOpenMilestone(open ? null : m.id)}>{open ? "Hide tasks" : "Tasks"}</button>
                      <button className="mt-link" onClick={() => setMForm(m)}>Edit</button>
                      <button className="mt-link danger" onClick={() => confirmDel("this milestone and its tasks") && run(async () => {
                        await must(supabase.from("milestone_tasks").delete().eq("milestone_id", m.id));
                        await must(supabase.from("milestones").delete().eq("id", m.id));
                      }, "Milestone deleted.")}>Delete</button>
                    </td>
                  </tr>,
                  open && (
                    <tr key={`${m.id}-tasks`}><td colSpan={8} style={{ background: "var(--panel-2)" }}>
                      <div className="mt-dim"><b>Success criteria:</b> {m.success_criteria}{m.mentor_feedback ? <> · <b>Mentor feedback:</b> {m.mentor_feedback}</> : null}</div>
                      {tasks.length ? tasks.map((t) => (
                        <div key={t.id} className="mt-check">
                          <input type="checkbox" checked={!!t.is_completed}
                            onChange={(e) => run(async () => must(supabase.from("milestone_tasks").update({ is_completed: e.target.checked, completed_at: e.target.checked ? new Date().toISOString() : null, completed_by: e.target.checked ? me : null, updated_at: new Date().toISOString() }).eq("id", t.id)), "Task updated.")} />
                          <span style={{ textDecoration: t.is_completed ? "line-through" : "none" }}>{t.title}</span>
                          <button className="mt-link danger" onClick={() => run(async () => must(supabase.from("milestone_tasks").delete().eq("id", t.id)), "Task deleted.")}>✕</button>
                        </div>
                      )) : <Empty>No POA tasks yet.</Empty>}
                      <div className="mt-tools" style={{ margin: "8px 0 0" }}>
                        <input className="mt-input" placeholder="New POA task…" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTask(m.id); } }} />
                        <button className="mt-btn small" onClick={() => addTask(m.id)}>Add task</button>
                      </div>
                    </td></tr>
                  ),
                ];
              })}</tbody>
            </table></div>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Groups                                                              */
/* ------------------------------------------------------------------ */
export function GroupsSection({ ctx }) {
  const { d, me, run, nameOf, goStudent } = ctx;
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null);
  const [sel, setSel] = useState(null);
  const [addStudent, setAddStudent] = useState("");

  const membersOf = (gid) => d.groupMembers.filter((m) => m.group_id === gid);
  const rows = d.groups.filter((g) => !q || `${g.name} ${g.category} ${g.description || ""}`.toLowerCase().includes(q.toLowerCase()));
  const selGroup = d.groups.find((g) => g.id === sel) || null;

  const fields = [
    { key: "name", label: "Group name", required: true },
    { key: "category", label: "Category", type: "select", options: GROUP_CATEGORIES },
    { key: "status", label: "Status", type: "select", options: ["ACTIVE", "ARCHIVED"] },
    { key: "career_role_id", label: "Career track (optional)", type: "select", options: d.roles.map((r) => ({ value: r.id, label: r.title })) },
    { key: "description", label: "Description", type: "textarea", wide: true },
  ];

  async function save(vals) {
    const payload = clean(vals, ["name", "category", "status", "career_role_id", "description"]);
    payload.category = payload.category || "OTHER";
    payload.status = payload.status || "ACTIVE";
    if (form === "new") await must(supabase.from("groups").insert({ ...payload, created_by: me }));
    else await must(supabase.from("groups").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", form.id));
    await run(null, form === "new" ? "Group created." : "Group updated.");
  }

  return (
    <div>
      <div className="mt-tools">
        <input className="mt-input" placeholder="Search groups" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="mt-btn small" onClick={() => setForm("new")}>+ New group</button>
        <span className="mt-dim">{rows.length} groups</span>
      </div>
      {form && <FormPanel title={form === "new" ? "New group" : "Edit group"} fields={fields} roster={d.roster}
        initial={form === "new" ? { category: "CAREER", status: "ACTIVE" } : form} onSave={save} onClose={() => setForm(null)} />}
      <div className="mt-grid">
        <div>
          {!rows.length ? <Empty>No groups yet. Create one to mentor students by career track or theme.</Empty> : (
            <div className="mt-table-wrap"><table className="mt-table">
              <thead><tr><th>Group</th><th>Category</th><th>Members</th><th>Status</th><th></th></tr></thead>
              <tbody>{rows.map((g) => (
                <tr key={g.id} className={`clickable${sel === g.id ? " on" : ""}`} onClick={() => setSel(g.id)}>
                  <td><b>{g.name}</b>{g.description && <div className="mt-dim">{g.description}</div>}</td>
                  <td>{titleCase(g.category)}</td>
                  <td>{membersOf(g.id).length}</td>
                  <td><Badge tone={statusTone(g.status)}>{titleCase(g.status)}</Badge></td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <button className="mt-link" onClick={() => setForm(g)}>Edit</button>
                    <button className="mt-link" onClick={() => run(async () => must(supabase.from("groups").update({ status: g.status === "ARCHIVED" ? "ACTIVE" : "ARCHIVED" }).eq("id", g.id)), "Group status updated.")}>{g.status === "ARCHIVED" ? "Restore" : "Archive"}</button>
                    <button className="mt-link danger" onClick={() => confirmDel("this group") && run(async () => must(supabase.from("groups").delete().eq("id", g.id)), "Group deleted.")}>Delete</button>
                  </td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </div>
        <div className="mt-detail">
          {!selGroup ? <p className="mt-dim">Select a group to manage its members.</p> : (
            <>
              <h3 className="mt-name">{selGroup.name}</h3>
              <p className="mt-dim">{titleCase(selGroup.category)} · {titleCase(selGroup.status)}{selGroup.description ? ` · ${selGroup.description}` : ""}</p>
              <div className="mt-card-k" style={{ marginTop: 10 }}>Members ({membersOf(selGroup.id).length})</div>
              {membersOf(selGroup.id).length ? membersOf(selGroup.id).map((m) => (
                <div key={m.student_id} className="mt-row">
                  <button className="mt-link" onClick={() => goStudent(m.student_id)}>{nameOf(m.student_id)}</button>
                  <button className="mt-link danger" onClick={() => run(async () => must(supabase.from("group_members").delete().eq("group_id", selGroup.id).eq("student_id", m.student_id)), "Member removed.")}>Remove</button>
                </div>
              )) : <Empty>No members yet.</Empty>}
              <div className="mt-tools" style={{ marginTop: 10 }}>
                <select className="mt-input" value={addStudent} onChange={(e) => setAddStudent(e.target.value)}>
                  <option value="">Add student…</option>
                  {d.roster.filter((s) => !membersOf(selGroup.id).some((m) => m.student_id === s.id))
                    .map((s) => <option key={s.id} value={s.id}>{s.sno}. {s.full_name}</option>)}
                </select>
                <button className="mt-btn small" disabled={!addStudent}
                  onClick={() => run(async () => { await must(supabase.from("group_members").insert({ group_id: selGroup.id, student_id: addStudent, created_by: me })); setAddStudent(""); }, "Member added.")}>Add</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Internships (opportunities + student records)                       */
/* ------------------------------------------------------------------ */
export function InternshipsSection({ ctx }) {
  const { d, me, run, nameOf, goStudent } = ctx;
  const [tab, setTab] = useState("records");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [form, setForm] = useState(null);
  const [oppForm, setOppForm] = useState(null);

  const rows = d.internships.filter((i) =>
    (status === "all" || (i.status || "APPLIED") === status) &&
    (!q || `${nameOf(i.student_id)} ${i.organization} ${i.role_description || ""}`.toLowerCase().includes(q.toLowerCase())));
  const opps = d.opportunities.filter((o) => !q || `${o.organization} ${o.title} ${o.location || ""}`.toLowerCase().includes(q.toLowerCase()));

  const fields = [
    { key: "student_id", label: "Student", type: "student", required: true },
    { key: "organization", label: "Organisation", required: true },
    { key: "role_description", label: "Role", wide: true },
    { key: "status", label: "Status", type: "select", options: INTERNSHIP_STATUSES },
    { key: "applied_date", label: "Applied date", type: "date" },
    { key: "start_date", label: "Start date", type: "date" },
    { key: "end_date", label: "End date", type: "date" },
    { key: "is_verified", label: "Verified", type: "checkbox" },
    { key: "mentor_notes", label: "Mentor notes", type: "textarea", wide: true },
  ];
  const oppFields = [
    { key: "organization", label: "Organisation", required: true },
    { key: "title", label: "Opportunity title", required: true },
    { key: "location", label: "Location" },
    { key: "work_mode", label: "Work mode", type: "select", options: WORK_MODES },
    { key: "application_deadline", label: "Application deadline", type: "date" },
    { key: "application_url", label: "Application URL" },
    { key: "description", label: "Description", type: "textarea", wide: true },
    { key: "requirements", label: "Requirements", type: "textarea", wide: true },
  ];

  async function save(vals) {
    const payload = clean(vals, ["student_id", "organization", "role_description", "status", "applied_date", "start_date", "end_date", "mentor_notes"]);
    payload.status = payload.status || "APPLIED";
    payload.is_verified = !!vals.is_verified;
    if (payload.is_verified) { payload.verified_by = me; payload.verified_at = new Date().toISOString(); }
    if (form === "new") await must(supabase.from("internships").insert({ ...payload, created_by: me, provenance: "MENTOR_ENTERED" }));
    else await must(supabase.from("internships").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", form.id));
    await run(null, form === "new" ? "Internship recorded." : "Internship updated.");
  }
  async function saveOpp(vals) {
    const payload = clean(vals, ["organization", "title", "location", "work_mode", "application_deadline", "application_url", "description", "requirements"]);
    payload.work_mode = payload.work_mode || "ON_SITE";
    if (oppForm === "new") await must(supabase.from("internship_opportunities").insert({ ...payload, created_by: me }));
    else await must(supabase.from("internship_opportunities").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", oppForm.id));
    await run(null, oppForm === "new" ? "Opportunity added." : "Opportunity updated.");
  }

  return (
    <div>
      <div className="mt-tools">
        <button className={`mt-btn small ${tab === "records" ? "" : "ghost"}`} onClick={() => setTab("records")}>Student internships ({d.internships.length})</button>
        <button className={`mt-btn small ${tab === "opps" ? "" : "ghost"}`} onClick={() => setTab("opps")}>Opportunities ({d.opportunities.length})</button>
        <input className="mt-input" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        {tab === "records" && (
          <>
            <select className="mt-input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All statuses</option>
              {INTERNSHIP_STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
            </select>
            <button className="mt-btn small" onClick={() => setForm("new")}>+ Record internship</button>
          </>
        )}
        {tab === "opps" && <button className="mt-btn small" onClick={() => setOppForm("new")}>+ New opportunity</button>}
      </div>
      {form && <FormPanel title={form === "new" ? "Record student internship" : "Edit internship"} fields={fields} roster={d.roster}
        initial={form === "new" ? { status: "APPLIED" } : form} onSave={save} onClose={() => setForm(null)} />}
      {oppForm && <FormPanel title={oppForm === "new" ? "New internship opportunity" : "Edit opportunity"} fields={oppFields} roster={d.roster}
        initial={oppForm === "new" ? { work_mode: "ON_SITE" } : oppForm} onSave={saveOpp} onClose={() => setOppForm(null)} />}

      {tab === "records" && (!rows.length ? <Empty>No student internships recorded yet.</Empty> : (
        <div className="mt-table-wrap"><table className="mt-table">
          <thead><tr><th>Student</th><th>Organisation / role</th><th>Status</th><th>Applied</th><th>Period</th><th>Verified</th><th></th></tr></thead>
          <tbody>{rows.map((i) => (
            <tr key={i.id}>
              <td><button className="mt-link" onClick={() => goStudent(i.student_id)}>{nameOf(i.student_id)}</button></td>
              <td><b>{i.organization}</b>{i.role_description && <div className="mt-dim">{i.role_description}</div>}{i.mentor_notes && <div className="mt-dim">{i.mentor_notes}</div>}</td>
              <td>
                <select className="mt-input" style={{ padding: "4px 6px", fontSize: 12 }} value={i.status || "APPLIED"}
                  onChange={(e) => run(async () => must(supabase.from("internships").update({ status: e.target.value, updated_at: new Date().toISOString() }).eq("id", i.id)), "Internship status updated.")}>
                  {INTERNSHIP_STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
                </select>
              </td>
              <td>{fmtDate(i.applied_date)}</td>
              <td style={{ whiteSpace: "nowrap" }}>{fmtDate(i.start_date)} → {fmtDate(i.end_date)}</td>
              <td>{i.is_verified ? <Badge tone="ok">Verified</Badge> : <button className="mt-link" onClick={() => run(async () => must(supabase.from("internships").update({ is_verified: true, verified_by: me, verified_at: new Date().toISOString() }).eq("id", i.id)), "Internship verified.")}>Verify</button>}</td>
              <td>
                <button className="mt-link" onClick={() => setForm(i)}>Edit</button>
                <button className="mt-link danger" onClick={() => confirmDel("this internship record") && run(async () => must(supabase.from("internships").delete().eq("id", i.id)), "Internship deleted.")}>Delete</button>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      ))}

      {tab === "opps" && (!opps.length ? <Empty>No internship opportunities listed yet.</Empty> : (
        <div className="mt-table-wrap"><table className="mt-table">
          <thead><tr><th>Opportunity</th><th>Location / mode</th><th>Deadline</th><th>Apply</th><th>Status</th><th></th></tr></thead>
          <tbody>{opps.map((o) => (
            <tr key={o.id}>
              <td><b>{o.title}</b><div className="mt-dim">{o.organization}{o.description ? ` · ${o.description}` : ""}</div></td>
              <td>{o.location || "—"} · {titleCase(o.work_mode)}</td>
              <td>{fmtDate(o.application_deadline)}</td>
              <td>{o.application_url ? <a href={o.application_url} target="_blank" rel="noreferrer">Open ↗</a> : "—"}</td>
              <td><Badge tone={o.is_active === false ? "bad" : "ok"}>{o.is_active === false ? "Archived" : "Open"}</Badge></td>
              <td>
                <button className="mt-link" onClick={() => setOppForm(o)}>Edit</button>
                <button className="mt-link" onClick={() => run(async () => must(supabase.from("internship_opportunities").update({ is_active: o.is_active === false }).eq("id", o.id)), "Opportunity updated.")}>{o.is_active === false ? "Restore" : "Archive"}</button>
                <button className="mt-link danger" onClick={() => confirmDel("this opportunity") && run(async () => must(supabase.from("internship_opportunities").delete().eq("id", o.id)), "Opportunity deleted.")}>Delete</button>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Resources                                                           */
/* ------------------------------------------------------------------ */
export function ResourcesSection({ ctx }) {
  const { d, me, run, nameOf } = ctx;
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [cat, setCat] = useState("all");
  const [form, setForm] = useState(null);
  const [linkFor, setLinkFor] = useState(null);
  const [linkMilestone, setLinkMilestone] = useState("");

  const cats = [...new Set(d.resources.map((r) => r.category).filter(Boolean))].sort();
  const rows = d.resources.filter((r) =>
    (type === "all" || r.resource_type === type) &&
    (cat === "all" || r.category === cat) &&
    (!q || `${r.title} ${r.provider || ""} ${r.description || ""} ${arr(r.tags).join(" ")}`.toLowerCase().includes(q.toLowerCase())));

  const fields = [
    { key: "title", label: "Title", required: true, wide: true },
    { key: "url", label: "URL", wide: true },
    { key: "category", label: "Category", required: true, placeholder: "e.g. DGCA Exams" },
    { key: "resource_type", label: "Type", type: "select", options: RESOURCE_TYPES },
    { key: "provider", label: "Provider" },
    { key: "tags", label: "Tags (comma separated)" },
    { key: "description", label: "Description", type: "textarea", wide: true },
    { key: "is_public", label: "Public to students", type: "checkbox" },
  ];

  async function save(vals) {
    const payload = clean(vals, ["title", "url", "category", "resource_type", "provider", "description"]);
    payload.resource_type = payload.resource_type || "GUIDE";
    payload.tags = String(vals.tags || "").split(",").map((t) => t.trim()).filter(Boolean);
    payload.is_public = !!vals.is_public;
    if (form === "new") await must(supabase.from("resources").insert({ ...payload, created_by: me, provenance: "MENTOR_ENTERED" }));
    else await must(supabase.from("resources").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", form.id));
    await run(null, form === "new" ? "Resource added." : "Resource updated.");
  }

  return (
    <div>
      <div className="mt-tools">
        <input className="mt-input" placeholder="Search resources" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="mt-input" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="all">All categories</option>{cats.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="mt-input" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="all">All types</option>{RESOURCE_TYPES.map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}
        </select>
        <button className="mt-btn small" onClick={() => setForm("new")}>+ New resource</button>
        <span className="mt-dim">{rows.length} resources</span>
      </div>
      {form && <FormPanel title={form === "new" ? "New resource" : "Edit resource"} fields={fields} roster={d.roster}
        initial={form === "new" ? { resource_type: "GUIDE", is_public: true } : { ...form, tags: arr(form.tags).join(", ") }}
        onSave={save} onClose={() => setForm(null)} />}
      {linkFor && (
        <div className="mt-panel">
          <div className="mt-card-k">Link “{linkFor.title}” to a milestone</div>
          <div className="mt-tools" style={{ margin: 0 }}>
            <select className="mt-input" value={linkMilestone} onChange={(e) => setLinkMilestone(e.target.value)}>
              <option value="">Select milestone…</option>
              {d.milestones.filter((m) => !["COMPLETED", "CANCELLED"].includes(m.status))
                .map((m) => <option key={m.id} value={m.id}>{nameOf(m.student_id)} — {m.title}</option>)}
            </select>
            <button className="mt-btn small" disabled={!linkMilestone}
              onClick={() => run(async () => {
                await must(supabase.from("milestone_resources").insert({ milestone_id: linkMilestone, resource_id: linkFor.id, title: linkFor.title, url: linkFor.url, assigned_by: me, added_by: me }));
                setLinkFor(null); setLinkMilestone("");
              }, "Resource linked to milestone.")}>Link</button>
            <button className="mt-btn small ghost" onClick={() => setLinkFor(null)}>Cancel</button>
          </div>
          {!d.milestones.length && <Empty>No milestones exist yet — create one under Roadmaps &amp; Milestones first.</Empty>}
        </div>
      )}
      {!rows.length ? <Empty>No resources yet. Add guides, portals, courses and videos for students.</Empty> : (
        <div className="mt-table-wrap"><table className="mt-table">
          <thead><tr><th>Resource</th><th>Category</th><th>Type</th><th>Provider</th><th>Status</th><th></th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}>
              <td>{r.url ? <a href={r.url} target="_blank" rel="noreferrer"><b>{r.title}</b> ↗</a> : <b>{r.title}</b>}
                {r.description && <div className="mt-dim">{r.description}</div>}
                {arr(r.tags).length > 0 && <div className="mt-dim">{arr(r.tags).join(" · ")}</div>}</td>
              <td>{r.category}</td>
              <td>{titleCase(r.resource_type)}</td>
              <td>{r.provider || "—"}</td>
              <td><Badge tone={r.is_active === false ? "bad" : "ok"}>{r.is_active === false ? "Archived" : "Active"}</Badge></td>
              <td>
                <button className="mt-link" onClick={() => setLinkFor(r)}>Link to milestone</button>
                <button className="mt-link" onClick={() => setForm(r)}>Edit</button>
                <button className="mt-link" onClick={() => run(async () => must(supabase.from("resources").update({ is_active: r.is_active === false }).eq("id", r.id)), "Resource updated.")}>{r.is_active === false ? "Restore" : "Archive"}</button>
                <button className="mt-link danger" onClick={() => confirmDel("this resource") && run(async () => must(supabase.from("resources").delete().eq("id", r.id)), "Resource deleted.")}>Delete</button>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Achievements                                                        */
/* ------------------------------------------------------------------ */
export function AchievementsSection({ ctx }) {
  const { d, me, run, nameOf, goStudent } = ctx;
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [form, setForm] = useState(null);

  const rows = d.achievements.filter((a) =>
    (cat === "all" || a.category === cat) &&
    (!q || `${nameOf(a.student_id)} ${a.title} ${a.issued_by || ""}`.toLowerCase().includes(q.toLowerCase())));

  const fields = [
    { key: "student_id", label: "Student", type: "student", required: true },
    { key: "title", label: "Title", required: true, wide: true },
    { key: "category", label: "Category", type: "select", options: ACHIEVEMENT_CATEGORIES },
    { key: "issued_by", label: "Issued by" },
    { key: "date_achieved", label: "Date achieved", type: "date" },
    { key: "is_verified", label: "Verified", type: "checkbox" },
    { key: "description", label: "Description", type: "textarea", wide: true },
    { key: "notes", label: "Notes", type: "textarea", wide: true },
  ];

  async function save(vals) {
    const payload = clean(vals, ["student_id", "title", "category", "issued_by", "date_achieved", "description", "notes"]);
    payload.category = payload.category || "OTHER";
    payload.is_verified = !!vals.is_verified;
    if (payload.is_verified) { payload.verified_by = me; payload.verified_at = new Date().toISOString(); }
    if (form === "new") await must(supabase.from("achievements").insert({ ...payload, created_by: me, provenance: "MENTOR_ENTERED" }));
    else await must(supabase.from("achievements").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", form.id));
    await run(null, form === "new" ? "Achievement recorded." : "Achievement updated.");
  }

  return (
    <div>
      <div className="mt-tools">
        <input className="mt-input" placeholder="Search achievements" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="mt-input" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="all">All categories</option>{ACHIEVEMENT_CATEGORIES.map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}
        </select>
        <button className="mt-btn small" onClick={() => setForm("new")}>+ Record achievement</button>
        <span className="mt-dim">{rows.length} achievements</span>
      </div>
      {form && <FormPanel title={form === "new" ? "Record achievement" : "Edit achievement"} fields={fields} roster={d.roster}
        initial={form === "new" ? { category: "CERTIFICATION", date_achieved: today() } : form} onSave={save} onClose={() => setForm(null)} />}
      {!rows.length ? <Empty>No achievements recorded yet.</Empty> : (
        <div className="mt-table-wrap"><table className="mt-table">
          <thead><tr><th>Student</th><th>Achievement</th><th>Category</th><th>Issued by</th><th>Date</th><th>Verified</th><th></th></tr></thead>
          <tbody>{rows.map((a) => (
            <tr key={a.id}>
              <td><button className="mt-link" onClick={() => goStudent(a.student_id)}>{nameOf(a.student_id)}</button></td>
              <td><b>{a.title}</b>{(a.description || a.notes) && <div className="mt-dim">{a.description || a.notes}</div>}</td>
              <td>{titleCase(a.category)}</td>
              <td>{a.issued_by || "—"}</td>
              <td>{fmtDate(a.date_achieved)}</td>
              <td>{a.is_verified ? <Badge tone="ok">Verified</Badge> : <button className="mt-link" onClick={() => run(async () => must(supabase.from("achievements").update({ is_verified: true, verified_by: me, verified_at: new Date().toISOString() }).eq("id", a.id)), "Achievement verified.")}>Verify</button>}</td>
              <td>
                <button className="mt-link" onClick={() => setForm(a)}>Edit</button>
                <button className="mt-link danger" onClick={() => confirmDel("this achievement") && run(async () => must(supabase.from("achievements").delete().eq("id", a.id)), "Achievement deleted.")}>Delete</button>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </div>
  );
}
