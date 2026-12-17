"use client";

/*
 * Student Directory data layer (Instructor Console, 2026-12-17).
 * Joins the class roster with mentor profiles, primary career goals,
 * skill self-assessments and attendance records so the Students tab can
 * categorise/filter the class neatly. Faculty-only via existing RLS.
 */
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { getRoster, isPresentish } from "@/lib/attendance";

const arr = (v) => (Array.isArray(v) ? v.filter(Boolean) : v ? [v] : []);

/** Attendance band for a percentage (null = no records yet). */
export function attendanceBand(pct) {
  if (pct == null) return "nodata";
  if (pct < 75) return "watch";
  if (pct <= 85) return "mid";
  return "good";
}

export const BAND_LABEL = {
  watch: "Watch (<75%)",
  mid: "75–85%",
  good: "Above 85%",
  nodata: "No attendance data",
};

/**
 * Load the full directory: one enriched object per active student with
 * contact + parent info, career goal, clubs, support flags, skill
 * ratings and attendance rollup (pct, days, recent absences).
 */
export async function loadStudentDirectory() {
  if (!supabaseConfigured || !supabase) throw new Error("Supabase is not configured.");
  const [roster, prof, goal, sk, assess, att] = await Promise.all([
    getRoster(),
    supabase.from("student_profiles").select("*"),
    supabase.from("student_career_goals")
      .select("*, career_roles(title, short_title)").eq("is_primary", true),
    supabase.from("skills").select("id, name").order("name"),
    supabase.from("skill_assessments")
      .select("student_id, skill_id, rating, assessed_at")
      .order("assessed_at", { ascending: false }),
    supabase.from("attendance_records")
      .select("student_id, day, status, absence_type, reason")
      .order("day", { ascending: false }).limit(10000),
  ]);
  for (const r of [prof, goal, sk, assess]) if (r.error) throw r.error;
  // Attendance table may be empty/new — degrade gracefully, don't fail the tab.
  const attRows = att.error ? [] : att.data || [];

  const profiles = Object.fromEntries((prof.data || []).map((p) => [p.student_id, p]));
  const goals = Object.fromEntries((goal.data || []).map((g) => [g.student_id, g]));

  const ratings = {};
  for (const a of assess.data || []) {
    ratings[a.student_id] = ratings[a.student_id] || {};
    if (ratings[a.student_id][a.skill_id] == null) ratings[a.student_id][a.skill_id] = a.rating;
  }

  const attByStudent = {};
  for (const r of attRows) {
    const s = attByStudent[r.student_id] =
      attByStudent[r.student_id] || { days: 0, present: 0, absences: [] };
    s.days += 1;
    if (isPresentish(r.status)) s.present += 1;
    else if (s.absences.length < 5) {
      s.absences.push({ day: r.day, status: r.status, type: r.absence_type, reason: r.reason });
    }
  }

  const students = (roster || [])
    .filter((s) => s.is_active !== false)
    .map((s) => {
      const p = profiles[s.id] || {};
      const g = goals[s.id] || {};
      const a = attByStudent[s.id] || { days: 0, present: 0, absences: [] };
      const pct = a.days ? Math.round((a.present / a.days) * 1000) / 10 : null;
      const skillVals = Object.values(ratings[s.id] || {});
      return {
        ...s,
        parentPhone: p.parent_phone || "",
        emergencyPhone: p.emergency_contact_number || "",
        emergencyRelation: p.emergency_contact_relation || "",
        fatherName: p.father_name || "",
        motherName: p.mother_name || "",
        careerGoal: g.career_roles?.title || g.custom_role_title || "Undecided",
        dreamOrgs: arr(p.dream_organizations),
        afterGraduation: p.after_graduation_plan || "",
        clubs: arr(p.clubs_of_interest),
        languages: arr(p.languages),
        learningStyles: arr(p.learning_styles),
        preferredContact: arr(p.preferred_communication),
        biggestChallenge: p.biggest_challenge || "",
        mentorHelpNeeded: p.mentor_help_needed || "",
        attendancePct: pct,
        attendanceDays: a.days,
        recentAbsences: a.absences,
        band: attendanceBand(pct),
        ratings: ratings[s.id] || {},
        avgSkill: skillVals.length
          ? skillVals.reduce((x, y) => x + y, 0) / skillVals.length : null,
      };
    });

  return { students, skills: sk.data || [], hasAttendance: attRows.length > 0 };
}

/** Category groups with counts, for the filter chips. */
export function directoryCategories(students) {
  const count = (fn) => students.filter(fn).length;
  const uniq = (vals) => [...new Set(vals)].sort();

  const careers = uniq(students.map((s) => s.careerGoal))
    .map((v) => ({ type: "career", value: v, label: v, n: count((s) => s.careerGoal === v) }))
    .sort((a, b) => b.n - a.n);

  const bands = ["watch", "mid", "good", "nodata"]
    .map((v) => ({ type: "band", value: v, label: BAND_LABEL[v], n: count((s) => s.band === v) }))
    .filter((c) => c.n > 0);

  const clubCounts = {};
  for (const s of students) for (const c of s.clubs) clubCounts[c] = (clubCounts[c] || 0) + 1;
  const clubs = Object.entries(clubCounts)
    .map(([v, n]) => ({ type: "club", value: v, label: v, n }))
    .sort((a, b) => b.n - a.n);

  const support = [
    { type: "support", value: "mentor-help", label: "Mentor help needed",
      n: count((s) => s.mentorHelpNeeded) },
    { type: "support", value: "challenge", label: "Challenge noted",
      n: count((s) => s.biggestChallenge) },
    { type: "support", value: "no-parent-phone", label: "No parent phone",
      n: count((s) => !s.parentPhone) },
    { type: "support", value: "no-email", label: "No email",
      n: count((s) => !s.email) },
    { type: "support", value: "low-skill", label: "Low self-rating (<2.5)",
      n: count((s) => s.avgSkill != null && s.avgSkill < 2.5) },
  ].filter((c) => c.n > 0);

  return [
    { group: "Career goal", items: careers },
    { group: "Attendance", items: bands },
    { group: "Club interest", items: clubs },
    { group: "Support & contact", items: support },
  ].filter((g) => g.items.length);
}

export function matchesCategory(student, cat) {
  if (!cat) return true;
  switch (cat.type) {
    case "career": return student.careerGoal === cat.value;
    case "band": return student.band === cat.value;
    case "club": return student.clubs.includes(cat.value);
    case "support":
      if (cat.value === "mentor-help") return !!student.mentorHelpNeeded;
      if (cat.value === "challenge") return !!student.biggestChallenge;
      if (cat.value === "no-parent-phone") return !student.parentPhone;
      if (cat.value === "no-email") return !student.email;
      if (cat.value === "low-skill") return student.avgSkill != null && student.avgSkill < 2.5;
      return true;
    default: return true;
  }
}

/** CSV of the (filtered) directory for download. */
export function directoryCsv(students) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const head = ["S.No", "Reg No", "Name", "Phone", "Email", "Parent Phone",
    "Emergency Phone", "Career Goal", "Dream Organisation", "Clubs",
    "Attendance %", "Avg Skill Rating"];
  const rows = students.map((s) => [
    s.sno, s.reg_no, s.full_name, s.phone || "", s.email || "", s.parentPhone,
    s.emergencyPhone, s.careerGoal, s.dreamOrgs.join("; "), s.clubs.join("; "),
    s.attendancePct ?? "", s.avgSkill != null ? s.avgSkill.toFixed(1) : "",
  ].map(esc).join(","));
  return [head.map(esc).join(","), ...rows].join("\n");
}
