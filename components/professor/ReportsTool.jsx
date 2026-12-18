"use client";

/*
 * ReportsTool — Reports Centre for the Instructor Console (2026-12-17).
 * One place for every existing export, grouped by category, reusing the
 * existing export functions (attendance-export/report, students-directory).
 */
import { useCallback, useEffect, useState } from "react";
import { getRoster, getRangeRecords, getDayRecords, dayKey } from "@/lib/attendance";
import {
  registerCSV, registerDocx, defaulterLettersDocx, printRegister, downloadBlob,
} from "@/lib/attendance-export";
import { mhCockpitDocx, getMhForm, computeDayStats, attendanceMessage } from "@/lib/attendance-report";
import { loadStudentDirectory, directoryCsv } from "@/lib/students-directory";
import { listSubjects, getMarks } from "@/lib/marks";
import { supabase } from "@/lib/supabase";

function monthStart() { const d = new Date(); return dayKey(new Date(d.getFullYear(), d.getMonth(), 1)); }
function csvBlob(lines) { return new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }); }
const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export default function ReportsTool({ onGoto }) {
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(dayKey());
  const [day, setDay] = useState(dayKey());
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    listSubjects().then((s) => { setSubjects(s || []); if (s?.[0]) setSubjectId(s[0].id); }).catch(() => {});
  }, []);

  const run = useCallback(async (label, fn) => {
    setBusy(label); setMsg(""); setError("");
    try { const note = await fn(); setMsg(note || "Report generated."); }
    catch (e) { setError(e?.message || "Report failed."); }
    finally { setBusy(""); }
  }, []);

  async function rangeData() {
    const [roster, records] = await Promise.all([getRoster(), getRangeRecords(from, to)]);
    if (!records.length) throw new Error(`No attendance records between ${from} and ${to} yet.`);
    return { roster: (roster || []).filter((s) => s.is_active !== false), records };
  }

  function rollup(roster, records) {
    const agg = {};
    records.forEach((r) => {
      const a = (agg[r.student_id] ||= { marked: 0, present: 0 });
      a.marked++; if (r.status !== "absent") a.present++;
    });
    return roster.map((s) => {
      const a = agg[s.id] || { marked: 0, present: 0 };
      return { ...s, ...a, pct: a.marked ? Math.round((a.present / a.marked) * 100) : null };
    });
  }

  const actions = {
    pctCsv: () => run("pct", async () => {
      const { roster, records } = await rangeData();
      const lines = [["S.No", "Name", "Reg No", "Present", "Marked", "Attendance %"].map(esc).join(",")];
      rollup(roster, records).forEach((s) =>
        lines.push([s.sno, s.full_name, s.reg_no, s.present, s.marked, s.pct ?? ""].map(esc).join(",")));
      downloadBlob(`attendance_pct_${from}_${to}.csv`, csvBlob(lines));
    }),
    registerCsv: () => run("regcsv", async () => {
      const { roster, records } = await rangeData(); registerCSV(roster, records, { from, to });
    }),
    registerDocx: () => run("regdocx", async () => {
      const { roster, records } = await rangeData(); await registerDocx(roster, records, { from, to });
    }),
    printReg: () => run("print", async () => {
      const { roster, records } = await rangeData(); printRegister(roster, records, { from, to });
      return "Print view opened — use Save as PDF in the print dialog.";
    }),
    defaulters: () => run("def", async () => {
      const { roster, records } = await rangeData();
      const list = rollup(roster, records).filter((s) => s.pct != null && s.pct < 75);
      if (!list.length) return "No students below 75% in this range — no letters generated.";
      await defaulterLettersDocx(list, { threshold: 75, from, to });
      return `Defaulter letters generated for ${list.length} student(s).`;
    }),
    absenteeCsv: () => run("abs", async () => {
      const [roster, entries] = await Promise.all([getRoster(), getDayRecords(day)]);
      const stats = computeDayStats((roster || []).filter((s) => s.is_active !== false), entries);
      const lines = [["S.No", "Name", "Reg No", "Category", "Reason", "Parent Contacted"].map(esc).join(",")];
      stats.nonPresent.forEach((s, i) =>
        lines.push([i + 1, s.full_name, s.reg_no, s.category, s.reason || "", s.parent ? "Y" : "N"].map(esc).join(",")));
      downloadBlob(`absentees_${day}.csv`, csvBlob(lines));
      return `${stats.nonPresent.length} non-present student(s) on ${day}.`;
    }),
    mhDocx: () => run("mh", async () => {
      const [roster, entries] = await Promise.all([getRoster(), getDayRecords(day)]);
      await mhCockpitDocx(day, (roster || []).filter((s) => s.is_active !== false), entries, getMhForm());
    }),
    copyMessage: () => run("msg", async () => {
      const [roster, entries] = await Promise.all([getRoster(), getDayRecords(day)]);
      const active = (roster || []).filter((s) => s.is_active !== false);
      const text = attendanceMessage(day, computeDayStats(active, entries), {});
      await navigator.clipboard.writeText(text);
      return "Daily attendance message copied to clipboard.";
    }),
    marksCsv: () => run("marks", async () => {
      if (!subjectId) throw new Error("No marks subject exists yet — create one in Marks Entry.");
      const [roster, marks] = await Promise.all([getRoster(), getMarks(subjectId)]);
      const subj = subjects.find((s) => s.id === subjectId);
      const lines = [["S.No", "Name", "Reg No", "CAT 1", "CAT 2", "Model", "End Sem"].map(esc).join(",")];
      (roster || []).filter((s) => s.is_active !== false).forEach((s) => {
        const m = marks[s.id] || {};
        lines.push([s.sno, s.full_name, s.reg_no, m.cat1 ?? "", m.cat2 ?? "", m.model ?? "", m.end_sem ?? ""].map(esc).join(","));
      });
      downloadBlob(`marks_${(subj?.name || "subject").replace(/\s+/g, "_")}.csv`, csvBlob(lines));
    }),
    directoryCsv: () => run("dir", async () => {
      const students = await loadStudentDirectory();
      downloadBlob("student_directory.csv", csvBlob([directoryCsv(students)]));
    }),
    internshipsCsv: () => run("intern", async () => {
      const { data, error: err } = await supabase
        .from("internships")
        .select("organization, role_description, status, applied_date, start_date, end_date, guide_name, remarks, students(sno, reg_no, full_name)")
        .order("created_at", { ascending: true });
      if (err) throw new Error("Internships table not available yet.");
      if (!data?.length) return "No internship records yet — add them in the Internships tab.";
      const lines = [["S.No", "Reg No", "Student", "Organisation", "Role", "Status", "Applied", "Start", "End", "Guide", "Remarks"].map(esc).join(",")];
      data.forEach((r) => lines.push([
        r.students?.sno ?? "", r.students?.reg_no ?? "", r.students?.full_name ?? "",
        r.organization, r.role_description || "", r.status, r.applied_date || "",
        r.start_date || "", r.end_date || "", r.guide_name || "", r.remarks || "",
      ].map(esc).join(",")));
      downloadBlob("internships.csv", csvBlob(lines));
    }),
  };

  const btn = (id, label, fn, hint) => (
    <div className="rp-item" key={id}>
      <div className="rp-item-main"><b>{label}</b>{hint && <small>{hint}</small>}</div>
      <button className="erp-btn sm" disabled={!!busy} onClick={fn}>
        {busy === id ? "Working…" : "Run"}
      </button>
    </div>
  );

  return (
    <div className="rp-wrap">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <h2 className="rp-title">Reports Centre</h2>
      <p className="rp-dim">Every export in one place. Set the range/day, then run a report.</p>
      {error && <p className="rp-err">{error}</p>}
      {msg && <p className="rp-msg">{msg}</p>}

      <div className="rp-range">
        <label>From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <label>Single day<input type="date" value={day} onChange={(e) => setDay(e.target.value)} /></label>
        <label>Marks subject
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            {!subjects.length && <option value="">No subjects yet</option>}
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
      </div>

      <section className="rp-group">
        <h3>Attendance</h3>
        {btn("pct", "Attendance % report (CSV)", actions.pctCsv, "Per-student % for the selected range")}
        {btn("regcsv", "Register matrix (CSV)", actions.registerCsv, "Day-by-day P/A/L/OD grid")}
        {btn("regdocx", "Monthly register (DOCX)", actions.registerDocx, "Printable register document")}
        {btn("print", "Print register / PDF", actions.printReg, "Opens print view")}
        {btn("def", "Defaulter letters (DOCX)", actions.defaulters, "Students below 75% in range")}
      </section>

      <section className="rp-group">
        <h3>Daily</h3>
        {btn("abs", "Absentee list (CSV)", actions.absenteeCsv, "Non-present students for the single day")}
        {btn("mh", "MH Cockpit daily form (DOCX)", actions.mhDocx, "Daily attendance submission form")}
        {btn("msg", "Copy daily attendance message", actions.copyMessage, "WhatsApp-ready summary text")}
      </section>

      <section className="rp-group">
        <h3>Marks &amp; Students</h3>
        {btn("marks", "Marks export (CSV)", actions.marksCsv, "CAT 1 / CAT 2 / Model / End Sem for selected subject")}
        {btn("dir", "Student directory (CSV)", actions.directoryCsv, "Contacts, career goal, attendance %, skills")}
        {btn("intern", "Internships (CSV)", actions.internshipsCsv, "Organisation, period, status per student")}
      </section>

      <section className="rp-group">
        <h3>More views</h3>
        <div className="rp-links">
          <button className="erp-btn sm" onClick={() => onGoto && onGoto("report-pct")}>Attendance % analytics</button>
          <button className="erp-btn sm" onClick={() => onGoto && onGoto("report-absentees")}>Absentee report &amp; mailer</button>
          <button className="erp-btn sm" onClick={() => onGoto && onGoto("report-class")}>Class roster</button>
          <button className="erp-btn sm" onClick={() => onGoto && onGoto("students")}>Student Directory</button>
        </div>
        <p className="rp-dim">Fee list: fee data exists in the master file but is not imported yet — no report until then.</p>
      </section>
    </div>
  );
}

const CSS = `
.rp-wrap{color:var(--ink)}
.rp-title{font-family:Newsreader,Georgia,serif;font-size:22px;margin:0;color:var(--heading)}
.rp-dim{color:var(--dim);font-size:12.5px;margin:4px 0 12px;line-height:1.55}
.rp-err{color:var(--red);font-size:13px}.rp-msg{color:var(--green);font-size:13px}
.rp-range{display:flex;gap:12px;flex-wrap:wrap;background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--accent2);border-radius:10px;padding:14px;margin-bottom:14px}
.rp-range label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600;color:var(--ink-soft)}
.rp-range input,.rp-range select{font:inherit;font-size:13.5px;padding:8px 10px;border:1px solid var(--line-2);border-radius:7px;background:var(--panel-2);color:var(--ink)}
.rp-group{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:16px;margin-bottom:14px}
.rp-group h3{margin:0 0 10px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--accent-ink)}
.rp-item{display:flex;align-items:center;gap:12px;padding:9px 0;border-top:1px solid var(--line)}
.rp-item:first-of-type{border-top:none}
.rp-item-main{flex:1;display:flex;flex-direction:column;min-width:0}
.rp-item-main b{font-size:13.5px;color:var(--ink)}
.rp-item-main small{font-size:11.5px;color:var(--dim)}
.rp-links{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px}
`;
