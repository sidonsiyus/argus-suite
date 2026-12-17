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

/* Load everything the calendar shows for a month window, keyed by day. */
export async function getCalendarMonth(from, to) {
  const [schedules, attendanceDays, tasks] = await Promise.all([
    getSchedulesRange(from, to).catch(() => []),
    getAttendanceDaysRange(from, to).catch(() => []),
    getTasksRange(from, to).catch(() => []),
  ]);
  const byDay = {};
  const slot = (day) => (byDay[day] ||= { schedule: [], attendance: null, tasks: [] });
  for (const s of schedules) slot(s.day).schedule = s.entries || [];
  for (const a of attendanceDays) slot(a.day).attendance = a;
  for (const t of tasks) slot(t.day).tasks.push(t);
  return byDay;
}
