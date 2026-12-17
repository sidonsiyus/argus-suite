"use client";

/*
 * Internship tracker data layer (Instructor Console, 2026-12-17).
 * Per-student internship records on public.internships (faculty-only RLS).
 */
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { getRoster } from "@/lib/attendance";

export const INTERNSHIP_STATUSES = [
  { value: "APPLIED", label: "Applied" },
  { value: "ONGOING", label: "Ongoing" },
  { value: "COMPLETED", label: "Completed" },
  { value: "WITHDRAWN", label: "Withdrawn" },
];
export const STATUS_LABEL = Object.fromEntries(
  INTERNSHIP_STATUSES.map((s) => [s.value, s.label]));

export async function loadInternships() {
  if (!supabaseConfigured || !supabase) throw new Error("Supabase is not configured.");
  const [roster, res] = await Promise.all([
    getRoster(),
    supabase.from("internships")
      .select("id, student_id, organization, role_description, start_date, end_date, status, applied_date, guide_name, remarks, mentor_notes, is_verified, created_at")
      .order("created_at", { ascending: false }),
  ]);
  if (res.error) throw res.error;
  const byId = Object.fromEntries((roster || []).map((s) => [s.id, s]));
  const rows = (res.data || []).map((r) => ({
    ...r,
    student: byId[r.student_id] || null,
    studentName: byId[r.student_id]?.full_name || "(unknown student)",
    regNo: byId[r.student_id]?.reg_no || "",
    sno: byId[r.student_id]?.sno ?? 999,
  })).sort((a, b) => a.sno - b.sno);
  return { roster: (roster || []).filter((s) => s.is_active !== false), rows };
}

const clean = (v) => {
  const t = String(v ?? "").trim();
  return t || null;
};

export async function saveInternship(form) {
  const row = {
    student_id: form.student_id,
    organization: String(form.organization || "").trim(),
    role_description: clean(form.role_description),
    start_date: form.start_date || null,
    end_date: form.end_date || null,
    applied_date: form.applied_date || null,
    status: form.status || "APPLIED",
    guide_name: clean(form.guide_name),
    remarks: clean(form.remarks),
    updated_at: new Date().toISOString(),
  };
  if (!row.student_id) throw new Error("Pick a student.");
  if (!row.organization) throw new Error("Organisation is required.");
  if (form.id) {
    const { error } = await supabase.from("internships").update(row).eq("id", form.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("internships").insert(row);
    if (error) throw error;
  }
}

export async function deleteInternship(id) {
  const { error } = await supabase.from("internships").delete().eq("id", id);
  if (error) throw error;
}

export function internshipsCsv(rows) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const head = ["S.No", "Reg No", "Student", "Organisation", "Role", "Status",
    "Applied", "Start", "End", "Guide/Mentor", "Remarks"];
  const lines = rows.map((r) => [
    r.sno === 999 ? "" : r.sno, r.regNo, r.studentName, r.organization,
    r.role_description || "", STATUS_LABEL[r.status] || r.status,
    r.applied_date || "", r.start_date || "", r.end_date || "",
    r.guide_name || "", r.remarks || r.mentor_notes || "",
  ].map(esc).join(","));
  return [head.map(esc).join(","), ...lines].join("\n");
}
