/*
 * mentor-calendar — shared feed of dated Mentor OS items for the Instructor
 * Console Calendar tab and the Mentor tab's "Upcoming" list (2026-12-17).
 *
 * fetchMentorCalendarEvents(supabase, { from, to } = {})
 *   -> Promise<Array<{
 *        id: string,            // "<type>:<rowId>" (unique per feed item)
 *        date: string,          // YYYY-MM-DD
 *        title: string,
 *        type: "mentor-session" | "mentor-follow-up" | "milestone-due"
 *             | "internship-start" | "internship-end" | "internship-deadline",
 *        studentId: string|null,
 *        studentName: string|null,
 *        status: string|null,
 *      }>>  sorted by date ascending.
 *
 * Sources (actual columns, migrations 20260915–20260921):
 *   sessions.session_date (+ scheduled_at date when PLANNED), sessions.follow_up_date
 *   milestones.target_date (open milestones only)
 *   internships.start_date / end_date
 *   internship_opportunities.application_deadline (active only)
 * roadmap_progress has no deadline column, so roadmaps contribute no dated
 * items. Every query is failure-tolerant: a missing/unmigrated table yields
 * no items from that source instead of throwing. RLS applies via the
 * caller's faculty session.
 */

const day = (v) => (v ? String(v).slice(0, 10) : null);

async function safe(promise) {
  try {
    const { data, error } = await promise;
    return error ? [] : data || [];
  } catch {
    return [];
  }
}

export async function fetchMentorCalendarEvents(supabase, { from, to } = {}) {
  if (!supabase) return [];
  const inRange = (d) => d && (!from || d >= from) && (!to || d <= to);

  const [students, sessions, milestones, internships, opportunities] = await Promise.all([
    safe(supabase.from("students").select("id, full_name")),
    safe(supabase.from("sessions").select("id, student_id, session_date, scheduled_at, follow_up_date, focus_area, status, session_type")),
    safe(supabase.from("milestones").select("id, student_id, title, target_date, status, is_archived")),
    safe(supabase.from("internships").select("id, student_id, organization, role_description, start_date, end_date, status")),
    safe(supabase.from("internship_opportunities").select("id, organization, title, application_deadline, is_active")),
  ]);

  const nameById = Object.fromEntries(students.map((s) => [s.id, s.full_name]));
  const events = [];
  const push = (e) => { if (inRange(e.date)) events.push(e); };

  for (const s of sessions) {
    if (s.status === "CANCELLED") continue;
    const when = s.status === "PLANNED" && s.scheduled_at ? day(s.scheduled_at) : day(s.session_date);
    push({
      id: `mentor-session:${s.id}`,
      date: when,
      title: `Mentor session${nameById[s.student_id] ? ` — ${nameById[s.student_id]}` : ""}${s.focus_area ? `: ${s.focus_area}` : ""}`,
      type: "mentor-session",
      studentId: s.student_id || null,
      studentName: nameById[s.student_id] || null,
      status: s.status || "COMPLETED",
    });
    if (s.follow_up_date) {
      push({
        id: `mentor-follow-up:${s.id}`,
        date: day(s.follow_up_date),
        title: `Mentor follow-up${nameById[s.student_id] ? ` — ${nameById[s.student_id]}` : ""}${s.focus_area ? `: ${s.focus_area}` : ""}`,
        type: "mentor-follow-up",
        studentId: s.student_id || null,
        studentName: nameById[s.student_id] || null,
        status: s.status || null,
      });
    }
  }

  for (const m of milestones) {
    if (!m.target_date || m.is_archived) continue;
    if (["COMPLETED", "CANCELLED"].includes(m.status)) continue;
    push({
      id: `milestone-due:${m.id}`,
      date: day(m.target_date),
      title: `Milestone due${nameById[m.student_id] ? ` — ${nameById[m.student_id]}` : ""}: ${m.title}`,
      type: "milestone-due",
      studentId: m.student_id || null,
      studentName: nameById[m.student_id] || null,
      status: m.status || null,
    });
  }

  for (const i of internships) {
    const who = nameById[i.student_id] ? ` — ${nameById[i.student_id]}` : "";
    if (i.start_date) push({
      id: `internship-start:${i.id}`, date: day(i.start_date),
      title: `Internship starts${who}: ${i.organization}`,
      type: "internship-start", studentId: i.student_id || null,
      studentName: nameById[i.student_id] || null, status: i.status || null,
    });
    if (i.end_date) push({
      id: `internship-end:${i.id}`, date: day(i.end_date),
      title: `Internship ends${who}: ${i.organization}`,
      type: "internship-end", studentId: i.student_id || null,
      studentName: nameById[i.student_id] || null, status: i.status || null,
    });
  }

  for (const o of opportunities) {
    if (!o.application_deadline || o.is_active === false) continue;
    push({
      id: `internship-deadline:${o.id}`, date: day(o.application_deadline),
      title: `Internship application deadline: ${o.title} (${o.organization})`,
      type: "internship-deadline", studentId: null, studentName: null, status: null,
    });
  }

  return events.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}
