"use client";

/*
 * MentorShared — shared constants, small UI pieces and CSS for the Mentor
 * tab of the Instructor Console (full Mentor OS merge, 2026-12-17).
 * Maroon + gold ERP style matching the console shell.
 */
import { useEffect, useRef, useState } from "react";

export const arr = (v) => (Array.isArray(v) ? v.filter(Boolean) : v ? [v] : []);
export const today = () => new Date().toISOString().slice(0, 10);
export const fmtDate = (v) => (v ? String(v).slice(0, 10) : "—");
export const titleCase = (v) =>
  String(v || "—").toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export const SESSION_TYPES = ["GENERAL_MENTORING", "CAREER_GUIDANCE", "ACADEMIC_SUPPORT", "CAREER_READINESS", "INTERNSHIP", "PLACEMENT", "SKILL_DEVELOPMENT", "DOCUMENTATION", "FOLLOW_UP", "OTHER"];
export const SESSION_STATUSES = ["PLANNED", "IN_PROGRESS", "COMPLETED", "CANCELLED", "HISTORICAL"];
export const MILESTONE_STATUSES = ["NOT_STARTED", "ACTIVE", "SUBMITTED", "UNDER_REVIEW", "COMPLETED", "BLOCKED", "CANCELLED"];
export const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
export const GROUP_CATEGORIES = ["CAREER", "SKILLS", "READINESS", "DOCUMENTATION", "INTERVIEW", "INTERNSHIP", "ACADEMIC_SUPPORT", "LANGUAGE", "PLACEMENT", "OTHER"];
export const INTERNSHIP_STATUSES = ["SAVED", "RECOMMENDED", "APPLIED", "INTERVIEW", "SELECTED", "REJECTED", "COMPLETED"];
export const WORK_MODES = ["ON_SITE", "REMOTE", "HYBRID"];
export const RESOURCE_TYPES = ["COURSE", "DOCUMENT", "TOOL", "VIDEO", "GUIDE", "OFFICIAL_PORTAL", "CERTIFICATION_PREP"];
export const ACHIEVEMENT_CATEGORIES = ["CERTIFICATION", "COMPETITION", "PROJECT", "WORKSHOP", "DGCA_EXAM", "ATHLETICS", "LEADERSHIP", "ACADEMIC_HONOR", "OTHER"];
export const DOC_CATEGORIES = ["RESUME", "PASSPORT", "DRIVING_LICENSE", "PAN_CARD", "AADHAAR_CARD", "DGCA_RESULT", "INTERNSHIP_CERTIFICATE", "INDUSTRIAL_VISIT_CERTIFICATE", "MEDICAL_ASSESSMENT", "OTHER"];
export const READINESS_FIELDS = [
  ["resume_status", "Resume"], ["linkedin_status", "LinkedIn"], ["passport_status", "Passport"],
  ["driving_license_status", "Driving licence"], ["pan_card_status", "PAN card"], ["aadhaar_card_status", "Aadhaar card"],
];
export const READINESS_STATES = ["NOT_REPORTED", "AVAILABLE", "VERIFIED"];

export function Empty({ children }) {
  return <p className="mt-dim" style={{ padding: "10px 2px" }}>{children}</p>;
}

export function Badge({ children, tone }) {
  return <span className={`mt-badge${tone ? ` ${tone}` : ""}`}>{children}</span>;
}

export function statusTone(s) {
  if (["COMPLETED", "VERIFIED", "SELECTED", "APPROVED", "ACTIVE"].includes(s)) return "ok";
  if (["BLOCKED", "REJECTED", "CANCELLED"].includes(s)) return "bad";
  if (["PLANNED", "PENDING", "UNDER_REVIEW", "SUBMITTED", "INTERVIEW"].includes(s)) return "warn";
  return "";
}

export function Bar({ value, max = 5, label }) {
  const pct = value == null ? 0 : Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <span className="mt-barwrap">
      <span className="mt-bar"><span style={{ width: `${pct}%` }} /></span>
      {label != null && <b className={value != null && value < max * 0.5 ? "mt-low" : ""}>{label}</b>}
    </span>
  );
}

export function Kpi({ k, v, sub }) {
  return (
    <div className="mt-kpi">
      <div className="mt-kpi-v">{v}</div>
      <div className="mt-card-k" style={{ margin: 0 }}>{k}</div>
      {sub && <div className="mt-dim">{sub}</div>}
    </div>
  );
}

/* Inline form panel: fields = [{key,label,type:'text|textarea|select|date|number|checkbox|student',options,required,placeholder,rows}]
   onSave(values) may throw; panel closes on success. */
export function FormPanel({ title, fields, initial = {}, roster = [], onSave, onClose, saveLabel = "Save", aiAssist = false }) {
  const [vals, setVals] = useState(() => {
    const o = {};
    for (const f of fields) o[f.key] = initial[f.key] ?? (f.type === "checkbox" ? false : "");
    return o;
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [keywords, setKeywords] = useState("");
  const [tone, setTone] = useState("professional and supportive");
  const [drafting, setDrafting] = useState(false);
  const [aiMsg, setAiMsg] = useState("");
  const set = (k, v) => setVals((s) => ({ ...s, [k]: v }));
  const panelRef = useRef(null);
  // Opening a form must be visible: it often renders below a long table,
  // so without this the click looks like it did nothing (Sid, 2026-12-18).
  useEffect(() => {
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  async function buildWithAi() {
    if (!keywords.trim() || drafting) return;
    setDrafting(true); setAiMsg(""); setErr("");
    try {
      const { draftEmail } = await import("@/lib/coordinator-mail");
      const studentName = roster.find((s) => s.id === vals.student_id)?.full_name;
      const brief = (studentName ? `Student: ${studentName}. ` : "") + keywords.trim();
      const d = await draftEmail({ brief, tone, mode: "mentor-session" });
      if (d?.error) throw new Error(d.error);
      setVals((s) => ({
        ...s,
        ...(d.focus_area ? { focus_area: d.focus_area } : {}),
        ...(d.observations ? { observations: d.observations } : {}),
        ...(d.student_commitments ? { student_commitments: d.student_commitments } : {}),
        ...(d.outcome && "outcome" in s ? { outcome: d.outcome } : {}),
        ...(d.follow_up_notes && "follow_up_notes" in s ? { follow_up_notes: d.follow_up_notes } : {}),
      }));
      setAiMsg("AI draft filled below — review and edit before saving.");
    } catch (ex) {
      const m = ex?.message || "";
      setAiMsg(m === "draft_unconfigured"
        ? "AI drafting isn't configured on the server yet (OPENROUTER_API_KEY) — you can still fill and save manually."
        : `AI draft failed (${m || "unknown error"}) — you can still fill and save manually.`);
    } finally { setDrafting(false); }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr("");
    try { await onSave(vals); onClose(); }
    catch (ex) {
      const detail = [ex?.message, ex?.details, ex?.hint].filter(Boolean).join(" — ");
      setErr(detail || "Could not save."); setBusy(false);
    }
  }

  return (
    <form ref={panelRef} className="mt-panel mt-formpanel" onSubmit={submit} style={{ scrollMarginTop: 76 }}>
      <div className="mt-panel-head">
        <span className="mt-card-k" style={{ margin: 0 }}>{title}</span>
        <button type="button" className="mt-link" onClick={onClose}>Close ✕</button>
      </div>
      {aiAssist && (
        <div className="mt-ai-box">
          <span className="mt-card-k" style={{ margin: 0 }}>✦ AI keywords</span>
          <div className="mt-ai-row">
            <input className="mt-input" style={{ flex: "1 1 220px" }} value={keywords}
              placeholder="Keywords, e.g. low attendance, discussed ATC prep, agreed weekly study plan"
              onChange={(e) => setKeywords(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); buildWithAi(); } }} />
            <select className="mt-input" style={{ flex: "0 1 200px" }} value={tone} onChange={(e) => setTone(e.target.value)} aria-label="Tone">
              <option value="professional and supportive">Professional / supportive</option>
              <option value="polite and concerned">Polite / concerned</option>
              <option value="formal">Formal</option>
              <option value="firm and supportive">Firm / supportive</option>
              <option value="short and direct">Short / direct</option>
            </select>
            <button type="button" className="mt-btn small" disabled={drafting || !keywords.trim()} onClick={buildWithAi}>
              {drafting ? "Building…" : "✦ Build with AI"}
            </button>
          </div>
          {aiMsg && <p className="mt-dim" style={{ margin: "6px 0 0" }}>{aiMsg}</p>}
        </div>
      )}
      <div className="mt-formgrid">
        {fields.map((f) => (
          <label key={f.key} className={`mt-field${f.wide ? " wide" : ""}`}>
            <span>{f.label}{f.required ? " *" : ""}</span>
            {f.type === "textarea" ? (
              <textarea className="mt-input" rows={f.rows || 3} value={vals[f.key]} placeholder={f.placeholder || ""}
                onChange={(e) => set(f.key, e.target.value)} required={f.required} />
            ) : f.type === "select" ? (
              <select className="mt-input" value={vals[f.key]} onChange={(e) => set(f.key, e.target.value)} required={f.required}>
                <option value="">{f.placeholder || "Select…"}</option>
                {(f.options || []).map((o) => {
                  const v = typeof o === "object" ? o.value : o;
                  const l = typeof o === "object" ? o.label : titleCase(o);
                  return <option key={v} value={v}>{l}</option>;
                })}
              </select>
            ) : f.type === "student" ? (
              <>
                <select className="mt-input" value={vals[f.key]} onChange={(e) => set(f.key, e.target.value)} required={f.required} aria-label={f.label}>
                  <option value="">Select student…</option>
                  {roster.map((s) => <option key={s.id} value={s.id}>{s.sno}. {s.full_name} ({s.reg_no})</option>)}
                </select>
                {vals[f.key] ? (
                  <span className="mt-selected-note">
                    ✓ Selected: {roster.find((s) => s.id === vals[f.key])?.full_name || "student"}
                    {roster.find((s) => s.id === vals[f.key])?.reg_no ? ` (${roster.find((s) => s.id === vals[f.key]).reg_no})` : ""}
                    {" "}— fill the details below, then save.
                  </span>
                ) : (
                  <span className="mt-dim" style={{ margin: 0 }}>Pick a student to continue.</span>
                )}
              </>
            ) : f.type === "checkbox" ? (
              <input type="checkbox" checked={!!vals[f.key]} onChange={(e) => set(f.key, e.target.checked)} />
            ) : (
              <input className="mt-input" type={f.type || "text"} value={vals[f.key]} placeholder={f.placeholder || ""}
                min={f.min} max={f.max} step={f.step}
                onChange={(e) => set(f.key, e.target.value)} required={f.required} />
            )}
          </label>
        ))}
      </div>
      {err && <p className="mt-err">{err}</p>}
      <div className="mt-btnrow">
        <button className="mt-btn" disabled={busy}>{busy ? "Saving…" : saveLabel}</button>
        <button type="button" className="mt-btn ghost" onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}

export const clean = (vals, keys) => {
  const o = {};
  for (const k of keys) {
    let v = vals[k];
    if (typeof v === "string") v = v.trim() || null;
    o[k] = v === undefined ? null : v;
  }
  return o;
};

export const CSS = `
.mt-wrap{font-family:Inter,system-ui,sans-serif;color:var(--ink);min-width:0;max-width:100%}
.mt-wrap *{box-sizing:border-box}
.mt-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:10px}
.mt-head>div{min-width:0}
.mt-title{font-family:Newsreader,Georgia,serif;font-size:22px;margin:0;color:var(--heading);overflow-wrap:anywhere}
.mt-dim{color:var(--dim);font-size:12.5px;margin:4px 0;overflow-wrap:anywhere}
.mt-err{color:var(--red);font-size:13px;overflow-wrap:anywhere}
.mt-ok{color:var(--green);font-size:13px;overflow-wrap:anywhere}
.mt-subnav{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px;border-bottom:2px solid var(--line);padding-bottom:8px}
.mt-subnav button{background:transparent;border:1px solid var(--line-2);color:var(--accent-ink);font-weight:600;font-size:12.5px;padding:7px 12px;border-radius:99px;cursor:pointer;font-family:inherit;max-width:100%}
.mt-subnav button.on{background:var(--bar-bg);color:var(--bar-ink);border-color:var(--bar-bg);box-shadow:inset 0 -2px 0 var(--accent2)}
.mt-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr));gap:12px;margin-bottom:14px}
.mt-card{background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--accent2);border-radius:10px;padding:12px 14px;min-width:0;overflow-wrap:anywhere}
.mt-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:12px;margin-bottom:14px}
.mt-kpi{background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--accent2);border-radius:10px;padding:12px 14px;min-width:0}
.mt-kpi-v{font-family:Newsreader,Georgia,serif;font-size:26px;color:var(--heading);line-height:1.1;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.mt-panel{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:14px;margin-bottom:14px;min-width:0;overflow-wrap:anywhere}
.mt-panel-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap}
.mt-panel-head>*{min-width:0}
.mt-card-k{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--accent-ink);margin-bottom:8px;overflow-wrap:anywhere}
.mt-row{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13px;padding:3px 0;flex-wrap:wrap}
.mt-row>*{min-width:0}
.mt-row>span:first-child,.mt-row>button:first-child{overflow-wrap:anywhere}
.mt-low{color:var(--red)}
.mt-tools{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;align-items:center}
.mt-tools>*{min-width:0;max-width:100%}
.mt-tools>input.mt-input{flex:1 1 190px;max-width:330px}
.mt-tools>select.mt-input{flex:0 1 auto;max-width:min(100%,360px);text-overflow:ellipsis}
.mt-input{border:1px solid var(--line);border-radius:8px;padding:8px 10px;font-size:13px;background:var(--panel);color:var(--ink);font-family:inherit;box-sizing:border-box;max-width:100%;min-width:0}
.mt-input::placeholder{color:var(--dim);opacity:1}
select.mt-input option,select.mt-input optgroup{color:var(--ink);background:var(--panel)}
.mt-input:disabled{color:var(--dim);-webkit-text-fill-color:var(--dim);opacity:1}
textarea.mt-input{resize:vertical}
.mt-grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:14px;align-items:start}
.mt-grid>*{min-width:0}
@media(max-width:1250px){.mt-grid{grid-template-columns:minmax(0,1fr)}}
.mt-table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;background:var(--panel);border:1px solid var(--line);border-radius:10px;margin-bottom:14px;max-width:100%}
.mt-table{width:100%;min-width:840px;border-collapse:collapse;font-size:12.5px}
.mt-table th{background:var(--bar-bg);color:var(--bar-ink);text-align:left;padding:8px;white-space:nowrap}
.mt-table td{padding:7px 8px;border-bottom:1px solid var(--bg-2);vertical-align:top;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.mt-table td .mt-input{max-width:170px}
.mt-table td .mt-link{text-align:left}
.mt-table tbody tr.clickable{cursor:pointer}
.mt-table tbody tr.clickable:hover{background:var(--panel-2)}
.mt-table tr.on{background:var(--gold-soft);box-shadow:inset 4px 0 0 var(--primary-bg)}
.mt-table tr.on td{font-weight:600}
.mt-selected-note{color:var(--green);font-size:12.5px;font-weight:600;overflow-wrap:anywhere}
.mt-detail{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:14px;min-width:0;overflow-wrap:anywhere}
.mt-detail input[type=file]{max-width:100%;min-width:0}
.mt-name{font-family:Newsreader,Georgia,serif;font-size:18px;margin:0;color:var(--heading);overflow-wrap:anywhere}
.mt-dl{display:grid;grid-template-columns:140px minmax(0,1fr);gap:5px 10px;font-size:13px;margin:10px 0}
.mt-dl dt{color:var(--dim);overflow-wrap:anywhere}.mt-dl dd{margin:0;min-width:0;overflow-wrap:anywhere}
@media(max-width:560px){.mt-dl{grid-template-columns:104px minmax(0,1fr)}}
.mt-barwrap{display:flex;align-items:center;gap:8px;flex:0 1 170px;min-width:96px}
.mt-table .mt-barwrap{flex:1 1 auto}
.mt-bar{flex:1;height:5px;background:var(--bg-2);border-radius:99px;overflow:hidden;display:block;min-width:44px}
.mt-bar span{display:block;height:100%;background:var(--primary-bg)}
.mt-barwrap b{font-variant-numeric:tabular-nums;white-space:nowrap}
.mt-session{border-left:3px solid var(--accent2);background:var(--panel-2);border-radius:0 8px 8px 0;padding:8px 10px;font-size:13px;margin-bottom:8px;overflow-wrap:anywhere;min-width:0}
.mt-form{display:flex;flex-direction:column;gap:8px;margin-top:12px;min-width:0}
.mt-formgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr));gap:10px;margin-bottom:10px}
.mt-ai-box{border:1px dashed var(--accent2);border-radius:10px;padding:10px 12px;margin-bottom:12px;background:var(--panel-2,var(--panel));min-width:0}
.mt-ai-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px;min-width:0}
.mt-ai-row .mt-input{min-width:0}
.mt-field{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--dim);font-weight:600;min-width:0}
.mt-field.wide{grid-column:1/-1}
.mt-field .mt-input{width:100%}
.mt-btn{background:var(--primary-bg);color:var(--primary-ink);font-weight:600;border:none;border-bottom:2px solid var(--accent2);padding:9px 16px;border-radius:8px;cursor:pointer;font-size:13px;text-decoration:none;display:inline-block;font-family:inherit;max-width:100%;overflow-wrap:anywhere}
.mt-btn.ghost{background:transparent;color:var(--accent-ink);border:1px solid var(--line-2)}
.mt-btn.small{padding:5px 10px;font-size:12px}
.mt-btn:disabled{opacity:.6;cursor:default}
.mt-btnrow{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.mt-btnrow>*{min-width:0;max-width:100%}
.mt-link{background:none;border:none;color:var(--accent-ink);font-weight:600;cursor:pointer;font-size:12.5px;padding:2px 4px;font-family:inherit;overflow-wrap:anywhere;max-width:100%}
.mt-link.danger{color:var(--red)}
.mt-badge{display:inline-block;font-size:10.5px;font-weight:700;letter-spacing:.04em;padding:2px 8px;border-radius:99px;background:var(--bg-2);color:var(--accent-ink);white-space:nowrap;max-width:100%}
.mt-badge.ok{background:var(--green-soft);color:var(--green)}
.mt-badge.bad{background:var(--red-soft);color:var(--red)}
.mt-badge.warn{background:var(--gold-soft);color:var(--gold-ink)}
.mt-stage{border:1px solid var(--line);border-left:3px solid var(--line-2);border-radius:0 8px 8px 0;padding:10px 12px;margin-bottom:8px;background:var(--panel);min-width:0;overflow-wrap:anywhere}
.mt-stage select.mt-input{max-width:min(100%,360px)}
.mt-stage.current{border-left-color:var(--accent2);background:var(--panel-2)}
.mt-check{display:flex;gap:8px;align-items:flex-start;font-size:13px;padding:3px 0;overflow-wrap:anywhere}
.mt-check>span{min-width:0}
.mt-warn{background:var(--gold-soft);border:1px solid var(--line-2);border-radius:8px;padding:8px 12px;font-size:12.5px;margin-bottom:12px;overflow-wrap:anywhere}
@media(max-width:640px){.mt-cards,.mt-kpis{grid-template-columns:minmax(0,1fr)}.mt-kpi-v{font-size:23px}.mt-panel,.mt-detail,.mt-card{padding:11px}.mt-tools>input.mt-input{max-width:none;flex-basis:100%}}
`;
