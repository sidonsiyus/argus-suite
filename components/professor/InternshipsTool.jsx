"use client";

/*
 * InternshipsTool — internship tracker for the Instructor Console
 * (2026-12-17). Per-student records: organisation, role, period,
 * status (applied/ongoing/completed/withdrawn), guide, remarks.
 * Summary counts, status/organisation filters, CSV export.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  loadInternships, saveInternship, deleteInternship, internshipsCsv,
  INTERNSHIP_STATUSES, STATUS_LABEL,
} from "@/lib/internships";

const BLANK = {
  id: null, student_id: "", organization: "", role_description: "",
  start_date: "", end_date: "", applied_date: "", status: "APPLIED",
  guide_name: "", remarks: "",
};

export default function InternshipsTool() {
  const [roster, setRoster] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [orgFilter, setOrgFilter] = useState("");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null); // null = form closed
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const d = await loadInternships();
      setRoster(d.roster); setRows(d.rows);
    } catch (e) {
      setError(e?.message || "Could not load internships.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const orgs = useMemo(
    () => [...new Set(rows.map((r) => r.organization))].sort(), [rows]);
  const counts = useMemo(() => {
    const c = { total: rows.length };
    for (const s of INTERNSHIP_STATUSES) c[s.value] = rows.filter((r) => r.status === s.value).length;
    c.students = new Set(rows.map((r) => r.student_id)).size;
    return c;
  }, [rows]);

  const filtered = rows.filter((r) =>
    (!statusFilter || r.status === statusFilter) &&
    (!orgFilter || r.organization === orgFilter) &&
    (!q.trim() || `${r.studentName} ${r.regNo} ${r.organization} ${r.role_description || ""}`
      .toLowerCase().includes(q.trim().toLowerCase())));

  async function submit(e) {
    e.preventDefault();
    setSaving(true); setMsg("");
    try {
      await saveInternship(form);
      setForm(null);
      setMsg(form.id ? "Internship updated." : "Internship added.");
      await load();
    } catch (err) {
      setMsg(err?.message || "Could not save.");
    } finally { setSaving(false); }
  }

  async function remove(r) {
    if (!window.confirm(`Delete ${r.studentName}'s internship at ${r.organization}?`)) return;
    try { await deleteInternship(r.id); setMsg("Deleted."); await load(); }
    catch (err) { setMsg(err?.message || "Could not delete."); }
  }

  function exportCsv() {
    const blob = new Blob([internshipsCsv(filtered)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "internships.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  const f = (k) => ({
    value: form?.[k] ?? "",
    onChange: (e) => setForm({ ...form, [k]: e.target.value }),
  });

  if (loading) return <div className="it-wrap"><p className="it-dim">Loading internships…</p><style>{CSS}</style></div>;

  return (
    <div className="it-wrap">
      <div className="it-head">
        <div>
          <h2 className="it-title">Internship Tracker</h2>
          <p className="it-dim">B.Sc Aero II-A · Sem IV — {counts.total} record{counts.total === 1 ? "" : "s"} · {counts.students} student{counts.students === 1 ? "" : "s"}</p>
        </div>
        <div className="it-actions">
          <button className="it-btn ghost" onClick={exportCsv} disabled={!filtered.length}>Export CSV</button>
          <button className="it-btn" onClick={() => { setForm({ ...BLANK }); setMsg(""); }}>+ Add internship</button>
        </div>
      </div>

      <div className="it-strip">
        {INTERNSHIP_STATUSES.map((s) => (
          <button key={s.value}
            className={"it-stat" + (statusFilter === s.value ? " on" : "")}
            onClick={() => setStatusFilter(statusFilter === s.value ? "" : s.value)}>
            <b>{counts[s.value] || 0}</b><span>{s.label}</span>
          </button>
        ))}
      </div>

      {error && <p className="it-err">{error} <button className="it-btn ghost" onClick={load}>Retry</button></p>}
      {msg && <p className="it-msg">{msg}</p>}

      {form && (
        <form className="it-form" onSubmit={submit}>
          <h3>{form.id ? "Edit internship" : "Add internship"}</h3>
          <div className="it-grid">
            <label>Student *
              <select required {...f("student_id")}>
                <option value="">Select student…</option>
                {roster.map((s) => (
                  <option key={s.id} value={s.id}>{s.sno}. {s.full_name} ({s.reg_no})</option>
                ))}
              </select>
            </label>
            <label>Organisation *
              <input required placeholder="e.g. Salem Airport, AAI" {...f("organization")} />
            </label>
            <label>Role
              <input placeholder="e.g. Operations intern" {...f("role_description")} />
            </label>
            <label>Status
              <select {...f("status")}>
                {INTERNSHIP_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
            <label>Applied date<input type="date" {...f("applied_date")} /></label>
            <label>Start date<input type="date" {...f("start_date")} /></label>
            <label>End date<input type="date" {...f("end_date")} /></label>
            <label>Guide / mentor<input placeholder="Name" {...f("guide_name")} /></label>
            <label className="wide">Remarks<input placeholder="Notes, certificate status…" {...f("remarks")} /></label>
          </div>
          <div className="it-actions">
            <button className="it-btn" disabled={saving}>{saving ? "Saving…" : "Save internship"}</button>
            <button type="button" className="it-btn ghost" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="it-tools">
        <input className="it-input grow" placeholder="Search student / reg no / organisation"
          value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="it-input" value={orgFilter} onChange={(e) => setOrgFilter(e.target.value)}>
          <option value="">All organisations</option>
          {orgs.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        {(statusFilter || orgFilter || q) && (
          <button className="it-btn ghost" onClick={() => { setStatusFilter(""); setOrgFilter(""); setQ(""); }}>
            Clear filters
          </button>
        )}
      </div>

      <div className="it-table-wrap">
        <table className="it-table">
          <thead>
            <tr><th>S.No</th><th>Student</th><th>Organisation</th><th>Role</th>
              <th>Status</th><th>Period</th><th>Guide</th><th>Remarks</th><th></th></tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td>{r.sno === 999 ? "—" : r.sno}</td>
                <td><b>{r.studentName}</b><br /><span className="it-dim">{r.regNo}</span></td>
                <td>{r.organization}</td>
                <td>{r.role_description || "—"}</td>
                <td><span className={"it-pill st-" + r.status}>{STATUS_LABEL[r.status] || r.status}</span></td>
                <td>{[r.start_date, r.end_date].filter(Boolean).join(" → ") || "—"}</td>
                <td>{r.guide_name || "—"}</td>
                <td className="it-remarks">{r.remarks || r.mentor_notes || "—"}</td>
                <td className="it-row-actions">
                  <button className="it-mini" onClick={() => setForm({
                    id: r.id, student_id: r.student_id, organization: r.organization,
                    role_description: r.role_description || "", start_date: r.start_date || "",
                    end_date: r.end_date || "", applied_date: r.applied_date || "",
                    status: r.status, guide_name: r.guide_name || "",
                    remarks: r.remarks || r.mentor_notes || "",
                  })}>Edit</button>
                  <button className="it-mini danger" onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
            {!filtered.length && (
              <tr><td colSpan={9} className="it-dim" style={{ textAlign: "center", padding: 18 }}>
                {rows.length
                  ? "No internships match these filters."
                  : "No internship records yet. Click “+ Add internship” to enter the first one — nothing is pre-filled."}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
      <style>{CSS}</style>
    </div>
  );
}

const CSS = `
.it-wrap{font-family:Inter,system-ui,sans-serif;color:var(--ink)}
.it-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.it-title{font-family:Newsreader,Georgia,serif;font-size:22px;margin:0;color:var(--heading)}
.it-dim{color:var(--dim);font-size:12.5px;margin:4px 0}
.it-err{color:var(--red)}.it-msg{color:var(--green);font-size:13px}
.it-actions{display:flex;gap:8px;flex-wrap:wrap}
.it-btn{background:var(--primary-bg);color:var(--primary-ink);font-weight:600;border:none;border-bottom:2px solid var(--accent2);
  padding:9px 16px;border-radius:8px;cursor:pointer;font-size:13px;font-family:inherit}
.it-btn.ghost{background:transparent;color:var(--accent-ink);border:1px solid var(--line-2)}
.it-btn:disabled{opacity:.55;cursor:default}
.it-strip{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.it-stat{flex:1;min-width:110px;background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--accent2);
  border-radius:10px;padding:10px 12px;cursor:pointer;text-align:left;font-family:inherit}
.it-stat b{display:block;font-size:20px;color:var(--heading)}
.it-stat span{font-size:11.5px;color:var(--dim)}
.it-stat.on{border-color:var(--accent-ink);background:var(--panel-2)}
.it-form{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:14px;margin-bottom:12px}
.it-form h3{margin:0 0 10px;font-family:Newsreader,Georgia,serif;color:var(--heading)}
.it-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:12px}
.it-grid label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600;color:var(--accent-ink)}
.it-grid label.wide{grid-column:span 2}
.it-grid input,.it-grid select,.it-input{border:1px solid var(--line);border-radius:8px;padding:8px 10px;
  font-size:13px;background:var(--panel);font-family:inherit;color:var(--ink);font-weight:400}
.it-tools{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.it-input.grow{flex:1;min-width:200px}
.it-table-wrap{overflow-x:auto;background:var(--panel);border:1px solid var(--line);border-radius:10px}
.it-table{width:100%;border-collapse:collapse;font-size:12.5px;white-space:nowrap}
.it-table th{background:var(--bar-bg);color:var(--bar-ink);text-align:left;padding:8px}
.it-table td{padding:7px 8px;border-bottom:1px solid var(--bg-2);vertical-align:top}
.it-table tbody tr:hover{background:var(--panel-2)}
.it-pill{font-size:11px;font-weight:700;border-radius:999px;padding:3px 9px;background:var(--bg-2);color:var(--ink-soft)}
.it-pill.st-ONGOING{background:var(--green-soft);color:var(--green)}
.it-pill.st-COMPLETED{background:var(--bar-bg);color:var(--bar-ink)}
.it-pill.st-APPLIED{background:var(--gold-soft);color:var(--gold-ink)}
.it-pill.st-WITHDRAWN{background:var(--red-soft);color:var(--red)}
.it-remarks{white-space:normal;max-width:220px}
.it-row-actions{white-space:nowrap}
.it-mini{background:transparent;border:1px solid var(--line-2);color:var(--accent-ink);border-radius:10px;
  padding:4px 9px;font-size:11.5px;cursor:pointer;font-family:inherit;margin-right:4px}
.it-mini.danger{color:var(--red);border-color:var(--red)}
`;
