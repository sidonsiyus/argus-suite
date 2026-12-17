"use client";

/*
 * Instructor Console — Calendar data layer (merged 2026-12-17).
 * Built on the rebuilt Argus-suite tables: schedules (timetable entries),
 * tasks (daily checklist / manual events), attendance_days (marked/locked).
 * The old coordinator booking calendar depended on appointments/faculty
 * tables from the deleted sid-lms project; those were not rebuilt (shape
 * conflicts), so the console calendar adapts to the tables that exist.
 */
import { supabase, supabaseConfigured } from "@/lib/supabase";

async function range(table, select, from, to) {
  if (!supabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from(table)
    .select(select)
    .gte("day", from)
    .lte("day", to)
    .order("day", { ascending: true });
  if (error) throw error;
  return data || [];
}

export const getSchedulesRange = (from, to) =>
  range("schedules", "day, entries, source, updated_at", from, to);

export const getAttendanceDaysRange = (from, to) =>
  range("attendance_days", "day, locked, note, updated_at", from, to);

export const getTasksRange = (from, to) =>
  range("tasks", "id, day, kind, fixed_key, title, link, deadline, done, sort, created_at", from, to);

/* ── Mentor OS dated items (Sid, 2026-12-17: calendar fed from Mentor OS) ──
 * sessions.session_date, milestones.target_date, internships start/end,
 * achievements.date_achieved. roadmap_progress has no deadline column, so
 * it contributes nothing dated. Normalised to {day, kind, label, student}. */
async function mentorQuery(table, select, dateCol, from, to) {
  if (!supabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from(table)
    .select(select)
    .gte(dateCol, from)
    .lte(dateCol, to)
    .order(dateCol, { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function getMentorRange(from, to) {
  const name = (r) => r.students?.full_name || "";
  const [sessions, milestones, internshipsStart, internshipsEnd, achievements] =
    await Promise.all([
      mentorQuery("sessions", "id, session_date, focus_area, duration_minutes, students(full_name)", "session_date", from, to).catch(() => []),
      mentorQuery("milestones", "id, target_date, title, status, priority, students(full_name)", "target_date", from, to).catch(() => []),
      mentorQuery("internships", "id, start_date, organization, role_description, students(full_name)", "start_date", from, to).catch(() => []),
      mentorQuery("internships", "id, end_date, organization, role_description, students(full_name)", "end_date", from, to).catch(() => []),
      mentorQuery("achievements", "id, date_achieved, title, category, issued_by, students(full_name)", "date_achieved", from, to).catch(() => []),
    ]);
  return [
    ...sessions.map((r) => ({ day: r.session_date, kind: "session", label: `Mentor session · ${r.focus_area}`, student: name(r) })),
    ...milestones.map((r) => ({ day: r.target_date, kind: "milestone", label: `Milestone due · ${r.title} (${String(r.status || "").replaceAll("_", " ").toLowerCase()})`, student: name(r) })),
    ...internshipsStart.map((r) => ({ day: r.start_date, kind: "internship", label: `Internship starts · ${r.organization}`, student: name(r) })),
    ...internshipsEnd.map((r) => ({ day: r.end_date, kind: "internship", label: `Internship ends · ${r.organization}`, student: name(r) })),
    ...achievements.map((r) => ({ day: r.date_achieved, kind: "achievement", label: `Achievement · ${r.title}`, student: name(r) })),
  ].filter((i) => i.day);
}

/* Load everything the calendar shows for a month window, keyed by day. */
export async function getCalendarMonth(from, to) {
  const [schedules, attendanceDays, tasks, mentor] = await Promise.all([
    getSchedulesRange(from, to).catch(() => []),
    getAttendanceDaysRange(from, to).catch(() => []),
    getTasksRange(from, to).catch(() => []),
    getMentorRange(from, to).catch(() => []),
  ]);
  const byDay = {};
  const slot = (day) => (byDay[day] ||= { schedule: [], attendance: null, tasks: [], mentor: [] });
  for (const s of schedules) slot(s.day).schedule = s.entries || [];
  for (const a of attendanceDays) slot(a.day).attendance = a;
  for (const t of tasks) slot(t.day).tasks.push(t);
  for (const m of mentor) slot(m.day).mentor.push(m);
  return byDay;
}
