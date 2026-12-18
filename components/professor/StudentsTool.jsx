"use client";

/*
 * StudentsTool — Student Directory for the Instructor Console (2026-12-17).
 * B.Sc Aero II-A roster with contact + parent details, neatly categorised
 * by career goal, attendance band, club interest and support/contact
 * flags. Click a student for the full profile drawer. Data joins live in
 * lib/students-directory.js; faculty-only via existing RLS.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  loadStudentDirectory, directoryCategories, matchesCategory, directoryCsv,
} from "@/lib/students-directory";

const initials = (name) =>
  String(name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();


/* Quick actions (2026-12-17): call / WhatsApp / email / copy. Links only —
 * nothing is sent automatically. Indian numbers get the 91 prefix for wa.me. */
const waNumber = (phone) => {
  const d = String(phone || "").replace(/\D/g, "");
  if (!d) return "";
  return d.length === 10 ? "91" + d : d;
};
function QuickActions({ s, compact }) {
  const [copied, setCopied] = useState("");
  const copy = async (label, value) => {
    try { await navigator.clipboard.writeText(String(value)); setCopied(label);
      setTimeout(() => setCopied(""), 1500); } catch {}
  };
  const btn = (label, href, title) => href ? (
    <a key={label} className="sd-qa" href={href} target={href.startsWith("http") ? "_blank" : undefined}
      rel="noreferrer" title={title} onClick={(e) => e.stopPropagation()}>{label}</a>
  ) : null;
  return (
    <span className={"sd-qas" + (compact ? " compact" : "")}>
      {btn("Call", s.phone && `tel:${s.phone}`, "Call student")}
      {btn("Call parent", s.parentPhone && `tel:${s.parentPhone}`, "Call parent")}
      {btn("WhatsApp", s.phone && `https://wa.me/${waNumber(s.phone)}`, "WhatsApp student")}
      {btn("WA parent", s.parentPhone && `https://wa.me/${waNumber(s.parentPhone)}`, "WhatsApp parent")}
      {btn("Email", s.email && `mailto:${s.email}`, "Email student")}
      <button type="button" className="sd-qa" title="Copy register number"
        onClick={(e) => { e.stopPropagation(); copy("reg", s.reg_no); }}>
        {copied === "reg" ? "Copied" : "Copy reg"}
      </button>
      {s.phone && (
        <button type="button" className="sd-qa" title="Copy student phone"
          onClick={(e) => { e.stopPropagation(); copy("phone", s.phone); }}>
          {copied === "phone" ? "Copied" : "Copy phone"}
        </button>
      )}
    </span>
  );
}

export default function StudentsTool() {
  const [students, setStudents] = useState([]);
  const [skills, setSkills] = useState([]);
  const [hasAttendance, setHasAttendance] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState(null); // {type, value, label}
  const [sort, setSort] = useState("sno");
  const [sel, setSel] = useState(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const d = await loadStudentDirectory();
      setStudents(d.students); setSkills(d.skills); setHasAttendance(d.hasAttendance);
    } catch (e) {
      setError(e?.message || "Could not load the student directory.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const categories = useMemo(() => directoryCategories(students), [students]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = students.filter((s) =>
      matchesCategory(s, cat) &&
      (!needle || `${s.full_name} ${s.reg_no} ${s.phone || ""} ${s.email || ""}`
        .toLowerCase().includes(needle)));
    return [...rows].sort((a, b) =>
      sort === "name"
        ? String(a.full_name).localeCompare(String(b.full_name))
        : (a.sno ?? 999) - (b.sno ?? 999));
  }, [students, cat, q, sort]);

  const selStudent = students.find((s) => s.id === sel) || null;
  const isActive = (c) => cat && cat.type === c.type && cat.value === c.value;

  function exportCsv() {
    const blob = new Blob([directoryCsv(filtered)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `student-directory${cat ? "-" + cat.value.replace(/[^\w-]+/g, "-") : ""}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <div className="sd-wrap"><p className="sd-dim">Loading student directory…</p><style>{CSS}</style></div>;
  if (error) return (
    <div className="sd-wrap"><p className="sd-err">{error}</p>
      <button className="sd-btn ghost" onClick={load}>Retry</button><style>{CSS}</style></div>
  );

  return (
    <div className="sd-wrap">
      <div className="sd-head">
        <div>
          <h2 className="sd-title">Student Directory</h2>
          <p className="sd-dim">
            B.Sc Aero II-A · Sem IV · {students.length} students
            {cat ? ` · ${filtered.length} in “${cat.label}”` : ""}
            {!hasAttendance ? " · attendance bands appear once marking starts" : ""}
          </p>
        </div>
        <button className="sd-btn" onClick={exportCsv} disabled={!filtered.length}>
          Export CSV{cat ? " (filtered)" : ""}
        </button>
      </div>

      {/* ── neat categories ── */}
      <div className="sd-cats">
        <div className="sd-cat-group">
          <span className="sd-cat-head">All</span>
          <button className={"sd-chip" + (!cat ? " on" : "")} onClick={() => setCat(null)}>
            Whole class <b>{students.length}</b>
          </button>
        </div>
        {categories.map((g) => (
          <div key={g.group} className="sd-cat-group">
            <span className="sd-cat-head">{g.group}</span>
            {g.items.map((c) => (
              <button key={c.type + c.value}
                className={"sd-chip" + (isActive(c) ? " on" : "") +
                  (c.type === "band" && c.value === "watch" ? " warn" : "")}
                onClick={() => setCat(isActive(c) ? null : c)}>
                {c.label} <b>{c.n}</b>
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="sd-tools">
        <input className="sd-input grow" placeholder="Search name / reg no / phone / email"
          value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="sd-input" value={sort} onChange={(e) => setSort(e.target.value)}
          aria-label="Sort directory">
          <option value="sno">Sort: S.No</option>
          <option value="name">Sort: Name</option>
        </select>
        {(cat || q) && (
          <button className="sd-btn ghost" onClick={() => { setCat(null); setQ(""); }}>Clear filters</button>
        )}
      </div>

      <div className="sd-grid">
        <div className="sd-table-wrap">
          <table className="sd-table">
            <thead>
              <tr>
                <th>S.No</th><th>Student</th><th>Reg No</th><th>Phone</th>
                <th>Email</th><th>Parent Phone</th><th>Career Goal</th>
                <th style={{ textAlign: "right" }}>Att %</th><th>Quick actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} className={sel === s.id ? "on" : ""} onClick={() => setSel(s.id)}>
                  <td>{s.sno}</td>
                  <td>
                    <span className="sd-person">
                      <span className="sd-avatar" aria-hidden>{initials(s.full_name)}</span>
                      <b>{s.full_name}</b>
                    </span>
                  </td>
                  <td className="sd-num">{s.reg_no}</td>
                  <td className="sd-num">{s.phone ? <a className="sd-tel" href={`tel:${s.phone}`} onClick={(e) => e.stopPropagation()}>{s.phone}</a> : "—"}</td>
                  <td className="sd-email">{s.email || "—"}</td>
                  <td className="sd-num">{s.parentPhone ? <a className="sd-tel" href={`tel:${s.parentPhone}`} onClick={(e) => e.stopPropagation()}>{s.parentPhone}</a> : <span className="sd-warn">missing</span>}</td>
                  <td>{s.careerGoal}</td>
                  <td style={{ textAlign: "right" }}
                    className={s.band === "watch" ? "sd-warn" : ""}>
                    {s.attendancePct != null ? `${s.attendancePct}%` : "—"}
                  </td>
                  <td><QuickActions s={s} compact /></td>
                </tr>
              ))}
              {!filtered.length && (
                <tr><td colSpan={9} className="sd-dim" style={{ textAlign: "center" }}>
                  {students.length ? "No students match this category / search."
                    : "No students in the roster yet — import the class list to populate the directory."}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ── student detail drawer ── */}
        <aside className="sd-detail">
          {!selStudent ? (
            <p className="sd-dim">Select a student to see contact details, parent /
              emergency contacts, career goal, skill self-ratings and attendance.</p>
          ) : (
            <>
              <div className="sd-person big">
                <span className="sd-avatar big" aria-hidden>{initials(selStudent.full_name)}</span>
                <div>
                  <h3 className="sd-name">{selStudent.full_name}</h3>
                  <p className="sd-dim">{selStudent.reg_no} · S.No {selStudent.sno} · B.Sc Aero II-A</p>
                </div>
              </div>

              <div className="sd-sec">Quick actions</div>
              <QuickActions s={selStudent} />
              <div className="sd-sec">Contact</div>
              <dl className="sd-dl">
                <dt>Phone</dt><dd className="sd-num">{selStudent.phone ? <a className="sd-tel" href={`tel:${selStudent.phone}`}>{selStudent.phone}</a> : "—"}</dd>
                <dt>Email</dt><dd>{selStudent.email || "—"}</dd>
                <dt>Parent phone</dt><dd className="sd-num">{selStudent.parentPhone ? <a className="sd-tel" href={`tel:${selStudent.parentPhone}`}>{selStudent.parentPhone}</a> : "—"}</dd>
                <dt>Emergency</dt>
                <dd>{selStudent.emergencyPhone
                  ? `${selStudent.emergencyPhone}${selStudent.emergencyRelation ? ` (${selStudent.emergencyRelation})` : ""}`
                  : "—"}</dd>
                {(selStudent.fatherName || selStudent.motherName) && (<>
                  <dt>Parents</dt>
                  <dd>{[selStudent.fatherName, selStudent.motherName].filter(Boolean).join(" · ")}</dd>
                </>)}
                {selStudent.preferredContact.length > 0 && (<>
                  <dt>Prefers</dt><dd>{selStudent.preferredContact.join(", ")}</dd>
                </>)}
              </dl>

              <div className="sd-sec">Career & profile</div>
              <dl className="sd-dl">
                <dt>Career goal</dt><dd>{selStudent.careerGoal}</dd>
                <dt>Dream org</dt><dd>{selStudent.dreamOrgs.join(", ") || "—"}</dd>
                <dt>After graduation</dt><dd>{selStudent.afterGraduation || "—"}</dd>
                <dt>Clubs</dt><dd>{selStudent.clubs.join(", ") || "—"}</dd>
                <dt>Languages</dt><dd>{selStudent.languages.join(", ") || "—"}</dd>
                <dt>Learning style</dt><dd>{selStudent.learningStyles.join(", ") || "—"}</dd>
                <dt>Challenge</dt><dd>{selStudent.biggestChallenge || "—"}</dd>
                <dt>Mentor help</dt><dd>{selStudent.mentorHelpNeeded || "—"}</dd>
              </dl>

              <div className="sd-sec">Attendance</div>
              {selStudent.attendancePct != null ? (
                <>
                  <p className="sd-dim">
                    <b className={selStudent.band === "watch" ? "sd-warn" : ""}>
                      {selStudent.attendancePct}%</b> over {selStudent.attendanceDays} marked
                    day{selStudent.attendanceDays === 1 ? "" : "s"}
                  </p>
                  {selStudent.recentAbsences.length > 0 && (
                    <ul className="sd-abs">
                      {selStudent.recentAbsences.map((a, i) => (
                        <li key={i}>{a.day} — {a.type || a.status}{a.reason ? ` · ${a.reason}` : ""}</li>
                      ))}
                    </ul>
                  )}
                </>
              ) : <p className="sd-dim">No attendance marked yet this semester.</p>}

              <div className="sd-sec">Skill self-ratings (/ 5)</div>
              {skills.length && selStudent.avgSkill != null ? skills.map((sk) => {
                const v = selStudent.ratings[sk.id];
                return (
                  <div key={sk.id} className="sd-row"><span>{sk.name}</span>
                    <span className="sd-bar"><span style={{ width: `${((v || 0) / 5) * 100}%` }} /></span>
                    <b>{v ?? "—"}</b></div>
                );
              }) : <p className="sd-dim">No skill self-assessment recorded.</p>}
            </>
          )}
        </aside>
      </div>
      <style>{CSS}</style>
    </div>
  );
}

const CSS = `
.sd-wrap{font-family:Inter,system-ui,sans-serif;color:var(--ink)}
.sd-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.sd-title{font-family:Newsreader,Georgia,serif;font-size:22px;margin:0;color:var(--heading)}
.sd-dim{color:var(--dim);font-size:12.5px;margin:4px 0}
.sd-err{color:var(--red)}
.sd-warn{color:var(--red);font-weight:600}
.sd-cats{background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--accent2);border-radius:10px;
  padding:10px 14px;margin-bottom:12px;display:flex;flex-direction:column;gap:8px}
.sd-cat-group{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.sd-cat-head{font-size:10.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;
  color:var(--accent-ink);min-width:118px}
.sd-chip{border:1px solid var(--line);background:var(--panel-2);color:var(--ink-soft);border-radius:999px;
  padding:5px 11px;font-size:12.5px;cursor:pointer;font-family:inherit;transition:.13s}
.sd-chip b{color:var(--accent-ink)}
.sd-chip:hover{border-color:var(--accent2)}
.sd-chip.on{background:var(--bar-bg);border-color:var(--bar-bg);color:var(--bar-ink)}
.sd-chip.on b{color:var(--accent2)}
.sd-chip.warn{border-color:var(--red)}
.sd-tools{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.sd-input{border:1px solid var(--line);border-radius:8px;padding:8px 10px;font-size:13px;background:var(--panel);font-family:inherit}
.sd-input.grow{flex:1;min-width:200px}
.sd-grid{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px;align-items:start}
@media(max-width:1500px){.sd-grid{grid-template-columns:minmax(0,1fr)}}
.sd-table-wrap{overflow-x:auto;background:var(--panel);border:1px solid var(--line);border-radius:10px}
.sd-table{width:100%;min-width:900px;border-collapse:collapse;font-size:12.5px}
.sd-table th{background:var(--bar-bg);color:var(--bar-ink);text-align:left;padding:8px}
.sd-table td{padding:7px 8px;border-bottom:1px solid var(--bg-2);vertical-align:top;overflow-wrap:anywhere}
.sd-table th{white-space:nowrap}
.sd-num{white-space:nowrap;font-variant-numeric:tabular-nums;letter-spacing:.01em}
.sd-tel{color:inherit;text-decoration:none;font-variant-numeric:tabular-nums;white-space:nowrap}
.sd-tel:hover{color:var(--accent-ink);text-decoration:underline}
.sd-table tbody tr{cursor:pointer}
.sd-table tbody tr:hover{background:var(--panel-2)}
.sd-table tr.on{background:var(--gold-soft)}
.sd-email{min-width:170px;overflow-wrap:anywhere;word-break:break-word}
.sd-person{display:inline-flex;align-items:center;gap:9px;min-width:150px}
.sd-person b{overflow-wrap:anywhere}
.sd-person.big{display:flex}
.sd-avatar{width:28px;height:28px;flex:none;border-radius:50%;background:var(--bar-bg);color:var(--bar-ink);
  border:1.5px solid var(--accent2);font-size:10.5px;font-weight:700;display:inline-flex;
  align-items:center;justify-content:center}
.sd-avatar.big{width:44px;height:44px;font-size:15px}
.sd-detail{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:14px;position:sticky;top:84px}
@media(max-width:1500px){.sd-detail{position:static}}
.sd-name{font-family:Newsreader,Georgia,serif;font-size:19px;margin:0;color:var(--heading)}
.sd-sec{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--accent-ink);
  margin:14px 0 6px;padding-bottom:4px;border-bottom:1px solid var(--bg-2)}
.sd-dl{display:grid;grid-template-columns:118px 1fr;gap:5px 10px;font-size:13px;margin:0}
.sd-dl dt{color:var(--dim)}.sd-dl dd{margin:0;overflow-wrap:anywhere;min-width:0}
.sd-abs{margin:4px 0;padding-left:18px;font-size:12.5px;color:var(--ink-soft)}
.sd-row{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13px;padding:3px 0}
.sd-bar{flex:1;height:5px;background:var(--bg-2);border-radius:99px;overflow:hidden}
.sd-bar span{display:block;height:100%;background:var(--primary-bg)}
.sd-btn{background:var(--primary-bg);color:var(--primary-ink);font-weight:600;border:none;border-bottom:2px solid var(--accent2);
  padding:9px 16px;border-radius:8px;cursor:pointer;font-size:13px;font-family:inherit}
.sd-btn.ghost{background:transparent;color:var(--accent-ink);border:1px solid var(--line-2)}
.sd-btn:disabled{opacity:.55;cursor:default}
.sd-qas{display:inline-flex;gap:4px;flex-wrap:wrap}
.sd-qa{border:1px solid var(--line-2);background:var(--panel-2);color:var(--accent-ink);border-radius:10px;
  padding:4px 8px;font-size:11px;font-weight:600;cursor:pointer;font-family:inherit;
  text-decoration:none;white-space:nowrap}
.sd-qa:hover{border-color:var(--accent2);background:var(--gold-soft)}
.sd-qas.compact .sd-qa{padding:3px 6px;font-size:10.5px}
`;
