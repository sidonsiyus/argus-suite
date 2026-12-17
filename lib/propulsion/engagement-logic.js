/* Phase 2 engagement logic — pure functions, no React/DOM, so the date and
 * planner rules can be unit-tested in node/bun.
 *
 * Date basis: Asia/Kolkata calendar day (the class is in Chennai), regardless
 * of the device timezone. A "day key" is "YYYY-MM-DD" in IST.
 * Activity = a session opened, or a knowledge-check / exam attempted.
 * Streak rules: activity today after activity yesterday -> +1; activity
 * today with a gap (or first ever) -> 1; repeat activity same day -> no
 * change. A streak whose last activity was yesterday is still alive (shown
 * as-is, "study today to keep it"); older than that it displays as 0. */

export function istDayKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/* Day-key arithmetic via UTC noon, so DST/timezone never shifts the date.
 * setUTCFullYear avoids Date.UTC mapping years 0–99 onto 1900–1999, which
 * made intermediate typed years (0002, 0020…) fail isDayKey. */
function utcNoonMs(y, m, d) {
  const t = new Date(Date.UTC(2000, m - 1, d, 12));
  t.setUTCFullYear(y);
  return t.getTime();
}
export function shiftDayKey(key, days) {
  const [y, m, d] = key.split("-").map(Number);
  const t = new Date(utcNoonMs(y, m, d) + days * 86400000);
  const p = (n) => String(n).padStart(2, "0");
  return `${String(t.getUTCFullYear()).padStart(4, "0")}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())}`;
}
export function diffDayKeys(a, b) {
  // whole days from b to a (a - b)
  const toMs = (k) => { const [y, m, d] = k.split("-").map(Number); return utcNoonMs(y, m, d); };
  return Math.round((toMs(a) - toMs(b)) / 86400000);
}
export function isDayKey(k) {
  return typeof k === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k) && shiftDayKey(k, 0) === k;
}

/* streak state: { current, best, last } — last = day key of last activity. */
export function recordActivity(streak, todayKey) {
  const s = streak && typeof streak === "object" ? streak : {};
  const current = Number(s.current) || 0;
  const best = Number(s.best) || 0;
  if (s.last === todayKey) return { current: Math.max(current, 1), best: Math.max(best, current, 1), last: todayKey };
  const next = s.last === shiftDayKey(todayKey, -1) ? current + 1 : 1;
  return { current: next, best: Math.max(best, next), last: todayKey };
}
/* What to display today: alive if last activity was today or yesterday. */
export function displayStreak(streak, todayKey) {
  const s = streak && typeof streak === "object" ? streak : {};
  const alive = s.last === todayKey || s.last === shiftDayKey(todayKey, -1);
  return {
    current: alive ? Number(s.current) || 0 : 0,
    best: Number(s.best) || 0,
    activeToday: s.last === todayKey,
    atRisk: s.last === shiftDayKey(todayKey, -1),
  };
}

/* ── exam countdown planner ────────────────────────────────────────────────
 * Inputs: units [{id, code, title, sessions:[{id,title}]}], done {id:bool},
 * examKey/todayKey day keys, weak {unitId: pct} from the latest exam's
 * weak-areas report (may be empty).
 *
 * Scheduling rules:
 * - Study days run today .. the day before the exam. Exam today / past are
 *   handled by the caller via `status`.
 * - Horizons over 60 days: the detailed plan covers the final 60 days;
 *   before that the plan is a warm-up (today's task = next incomplete
 *   session, or a unit PDF if all complete).
 * - The final 2 study days are reserved when there are >= 4 study days:
 *   day -2 = mock test + formula sheet + weakest-unit PDF; day -1 = timed
 *   exam + formula sheet + lightest revision. With 2–3 study days only the
 *   last day is reserved (mock + formula). With 1 day (exam tomorrow) it is
 *   a crash day: priority sessions + formula + mock.
 * - Incomplete sessions are ordered weakest-unit first (latest exam weak %
 *   if known, else most-incomplete unit first; ties keep unit order), then
 *   chunked evenly across the non-reserved days. The day a unit's last
 *   incomplete session lands also gets that unit's PDF + unit exam.
 * - Units already complete but weak (<70% in latest exam) get their PDF
 *   slotted on the first study day.
 * - All 60 complete: revision passes — one unit per day cycling weakest
 *   first (PDF + skim its sessions + unit exam on alternate passes).
 * The plan is regenerated from current progress on every view, so marking
 * sessions complete reshuffles the remaining days automatically. */
export const PLAN_CAP_DAYS = 60;
/* Furthest-out exam date the planner accepts. Typing a date segment by
 * segment produces intermediate values (e.g. year 0002 while typing 2026);
 * those must never be treated as a real exam date. */
export const MAX_EXAM_DAYS = 370;

export function isValidExamDate(key, todayKey) {
  if (!isDayKey(key) || !isDayKey(todayKey)) return false;
  const daysLeft = diffDayKeys(key, todayKey);
  return daysLeft >= 0 && daysLeft <= MAX_EXAM_DAYS;
}

export function buildPlan({ units, done, examKey, todayKey, weak = {} }) {
  if (!isDayKey(examKey)) return { status: "none", daysLeft: null, days: [] };
  const daysLeft = diffDayKeys(examKey, todayKey);
  if (daysLeft < 0) return { status: "past", daysLeft, days: [] };
  // Defence in depth: never generate a plan for absurd horizons, whatever
  // the caller persisted. The detailed plan is separately capped below.
  if (daysLeft > MAX_EXAM_DAYS) return { status: "invalid", daysLeft, days: [] };

  const unitInfo = units.map((u, i) => {
    const incomplete = u.sessions.filter((s) => !done[s.id]);
    return { unit: u, order: i, incomplete, weakPct: weak[u.id] != null ? weak[u.id] : null };
  });
  // Weakest first: known weak % ascending; unknown units after known-weak
  // ones, ordered by most incomplete; final tie-break = unit order.
  const priority = [...unitInfo].sort((a, b) => {
    const aw = a.weakPct != null && a.weakPct < 70, bw = b.weakPct != null && b.weakPct < 70;
    if (aw !== bw) return aw ? -1 : 1;
    if (aw && bw && a.weakPct !== b.weakPct) return a.weakPct - b.weakPct;
    if (b.incomplete.length !== a.incomplete.length) return b.incomplete.length - a.incomplete.length;
    return a.order - b.order;
  });
  const weakest = priority[0].unit;
  const incompleteSessions = priority.flatMap((p) =>
    p.incomplete.map((s) => ({ type: "session", id: s.id, title: s.title, unitId: p.unit.id, unitCode: p.unit.code }))
  );
  const allDone = incompleteSessions.length === 0;
  const pdfTask = (u) => ({ type: "pdf", unitId: u.id, unitCode: u.code, title: u.title });
  const formulaTask = { type: "formula" };

  if (daysLeft === 0) {
    return {
      status: "today", daysLeft,
      days: [{ key: todayKey, label: "Exam day", tasks: [formulaTask, pdfTask(weakest), { type: "mock" }] }],
    };
  }

  const warmUp = daysLeft > PLAN_CAP_DAYS;
  const studyDays = Math.min(daysLeft, PLAN_CAP_DAYS);
  const startKey = shiftDayKey(examKey, -studyDays);
  const reserved = studyDays >= 4 ? 2 : studyDays >= 2 ? 1 : 0;
  const workDays = studyDays - reserved;

  const days = Array.from({ length: studyDays }, (_, i) => ({
    key: shiftDayKey(startKey, i),
    tasks: [],
  }));

  if (studyDays === 1) {
    // Exam tomorrow: crash day.
    days[0].tasks = [
      ...incompleteSessions.slice(0, 4),
      ...(allDone ? [pdfTask(weakest)] : []),
      formulaTask,
      { type: "mock" },
    ];
  } else if (!allDone) {
    // Chunk incomplete sessions evenly across work days.
    const per = Math.ceil(incompleteSessions.length / workDays);
    const lastDayOfUnit = {};
    incompleteSessions.forEach((t, i) => {
      const d = Math.min(workDays - 1, Math.floor(i / per));
      days[d].tasks.push(t);
      lastDayOfUnit[t.unitId] = d;
    });
    // Unit finished that day -> its PDF + a unit exam to lock it in.
    Object.entries(lastDayOfUnit).forEach(([uid, d]) => {
      const u = units.find((x) => x.id === Number(uid));
      days[d].tasks.push(pdfTask(u), { type: "unit-exam", unitId: u.id, unitCode: u.code, title: u.title });
    });
    // Complete-but-weak units: PDF up front.
    unitInfo.filter((p) => p.incomplete.length === 0 && p.weakPct != null && p.weakPct < 70)
      .forEach((p) => days[0].tasks.push(pdfTask(p.unit)));
    // Light days (fewer sessions than the busiest) get a flashcards nudge
    // only when there is spare capacity overall.
    if (per <= 2 && workDays >= 3) {
      days.forEach((d, i) => { if (i < workDays && i % 3 === 2) d.tasks.push({ type: "flashcards" }); });
    }
  } else {
    // All complete: revision passes, weakest unit first, cycling.
    for (let i = 0; i < workDays; i++) {
      const p = priority[i % priority.length];
      const pass = Math.floor(i / priority.length);
      days[i].tasks.push(
        pdfTask(p.unit),
        { type: "revise-unit", unitId: p.unit.id, unitCode: p.unit.code, title: p.unit.title, firstSessionId: p.unit.sessions[0].id },
        ...(pass % 2 === 0 ? [{ type: "unit-exam", unitId: p.unit.id, unitCode: p.unit.code, title: p.unit.title }] : [{ type: "flashcards" }])
      );
    }
  }

  // Reserved final days.
  if (reserved === 2) {
    days[studyDays - 2].tasks = [{ type: "mock" }, formulaTask, pdfTask(weakest)];
    days[studyDays - 1].tasks = [{ type: "timed" }, formulaTask, pdfTask(weakest)];
  } else if (reserved === 1) {
    days[studyDays - 1].tasks = [{ type: "mock" }, formulaTask, pdfTask(weakest)];
  }

  const todayTasks = warmUp
    ? [incompleteSessions[0] || pdfTask(weakest)]
    : (days.find((d) => d.key === todayKey) || { tasks: [] }).tasks;

  return {
    status: warmUp ? "warmup" : "plan",
    daysLeft, studyDays, startKey, allDone,
    incompleteCount: incompleteSessions.length,
    weakestUnitCode: weakest.code,
    todayTasks,
    days,
  };
}
