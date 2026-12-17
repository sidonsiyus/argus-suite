"use client";
/* Phase 2 engagement for the Aerospace Propulsion overview (24DBAR41):
 * - Study streak (current + best, Asia/Kolkata day basis)
 * - Unit badges (all 12 sessions of a unit) + mock/timed badge (>=70%)
 * - Exam countdown planner (day-by-day plan regenerated from progress)
 * All state lives in localStorage under propulsion_engage_v1, managed by
 * page.js and passed in as props; pure rules are in
 * lib/propulsion/engagement-logic.js. In-app badges only — nothing here is
 * a downloadable or shareable certificate. */
import { useMemo, useState } from "react";
import { UNITS } from "../../lib/propulsion/curriculum";
import { istDayKey, displayStreak, buildPlan, shiftDayKey, isValidExamDate, MAX_EXAM_DAYS } from "../../lib/propulsion/engagement-logic";

/* Keep in sync with UNIT_PDFS / FORMULA_PDF in page.js. */
const UNIT_PDF_FILES = {
  1: "Unit-1-Piston-Engine.pdf",
  2: "Unit-2-Jet-Engine-Inlets.pdf",
  3: "Unit-3-Compressors-and-Combustion-Chambers.pdf",
  4: "Unit-4-Turbines-for-Jet-Engines.pdf",
  5: "Unit-5-Exhaust-System.pdf",
};
const FORMULA_FILE = "Propulsion-Formula-Sheet.pdf";
const pdfHref = (file) => "/propulsion/notes/" + file;

/* Aviation-flavoured badge names; the clear "Unit X — title complete" line
 * is always shown under the flavour name. */
const BADGE_NAMES = {
  1: "First Flight",
  2: "Jet Stream",
  3: "Pressure Rise",
  4: "Turbine Tempered",
  5: "Nozzle Master",
};

const ENGAGE_CSS = `
.prop-eng{margin-top:22px}
.prop-eng-strip{display:flex;flex-wrap:wrap;gap:14px;align-items:stretch;background:linear-gradient(135deg,var(--panel),var(--bg2));border:1px solid var(--border);border-radius:16px;padding:18px 20px;box-shadow:var(--shadow)}
.prop-eng-streak{display:flex;align-items:center;gap:14px;min-width:230px}
.prop-eng-flame{flex:none;width:52px;height:52px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:24px;background:var(--red-soft);border:1px solid var(--border);color:var(--red)}
.prop-eng-streak b{font-size:26px;line-height:1.05;display:block}
.prop-eng-streak small{color:var(--muted);font-size:12px;line-height:1.5;display:block}
.prop-eng-badges{flex:1;min-width:260px}
.prop-eng-badges-h{font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--red);margin-bottom:9px}
.prop-eng-badge-row{display:flex;flex-wrap:wrap;gap:8px}
.prop-badge{display:flex;align-items:center;gap:9px;border:1px solid var(--line);border-radius:12px;padding:8px 12px 8px 9px;background:var(--panel2);color:var(--muted);max-width:100%}
.prop-badge .ic{flex:none;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;border:1px solid var(--line);background:var(--panel);color:var(--muted)}
.prop-badge b{font-size:12.5px;display:block;line-height:1.25;color:var(--sub)}
.prop-badge small{font-size:11px;display:block;line-height:1.35}
.prop-badge.on{border-color:var(--red);background:var(--red-soft);color:var(--sub)}
.prop-badge.on .ic{background:var(--grad);border-color:transparent;color:#fff}
.prop-badge.on b{color:var(--ink)}
.prop-plan{margin-top:22px;background:var(--panel);border:1px solid var(--border);border-radius:16px;padding:20px;box-shadow:var(--shadow)}
.prop-plan-top{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;justify-content:space-between}
.prop-plan-top h2{font-size:19px;margin:4px 0 0}
.prop-plan-sub{color:var(--sub);font-size:13.5px;line-height:1.6;margin:8px 0 0;max-width:640px}
.prop-plan-form{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.prop-plan-form label{font-size:12px;color:var(--muted);font-weight:600}
.prop-plan-date{background:var(--panel2);border:1px solid var(--border);border-radius:10px;color:var(--ink);padding:9px 11px;font:inherit;font-size:13.5px;color-scheme:dark}
.gtem[data-theme="light"] .prop-plan-date{color-scheme:light}
.prop-plan-count{display:flex;align-items:center;gap:14px;margin-top:16px;background:var(--red-soft);border:1px solid var(--border);border-radius:12px;padding:13px 16px}
.prop-plan-count b{font-size:30px;line-height:1;color:var(--red)}
.prop-plan-count span{font-size:13px;color:var(--sub);line-height:1.5}
.prop-plan-today{margin-top:16px}
.prop-plan-today h3,.prop-plan-days h3{font-size:14px;margin:0 0 9px}
.prop-plan-tasks{display:flex;flex-direction:column;gap:7px}
.prop-task{display:flex;align-items:center;gap:10px;text-align:left;width:100%;background:var(--panel2);border:1px solid var(--line);border-radius:11px;padding:10px 13px;color:var(--ink);font:inherit;font-size:13.5px;text-decoration:none}
button.prop-task:hover,a.prop-task:hover{border-color:var(--red)}
.prop-task .tag{flex:none;font-family:var(--mono);font-size:9.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--red);border:1px solid var(--border);border-radius:6px;padding:3px 6px;background:var(--panel)}
.prop-task .tx{flex:1;min-width:0;line-height:1.4}
.prop-task .tx small{display:block;color:var(--muted);font-size:11.5px}
.prop-task .go{flex:none;color:var(--red);font-weight:700}
.prop-plan-days{margin-top:16px}
.prop-plan-days details{border:1px solid var(--line);border-radius:11px;margin-top:7px;background:var(--panel2)}
.prop-plan-days summary{cursor:pointer;padding:10px 13px;font-size:13px;font-weight:600;color:var(--sub);list-style:none}
.prop-plan-days summary::-webkit-details-marker{display:none}
.prop-plan-days summary b{color:var(--ink)}
.prop-plan-day-body{padding:0 13px 12px}
.prop-plan-note{color:var(--muted);font-size:12.5px;line-height:1.6;margin:12px 0 0}
@media (max-width:640px){.prop-eng-strip,.prop-plan{padding:16px}.prop-eng-streak{min-width:0}.prop-plan-count b{font-size:24px}}
`;

function fmtDay(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short", timeZone: "UTC",
  });
}

export function StreakBadges({ done, engage }) {
  const todayKey = istDayKey();
  const streak = displayStreak(engage.streak, todayKey);
  const bestExam = Math.max(engage.bestMock || 0, engage.bestTimed || 0);
  const badges = UNITS.map((u) => {
    const n = u.sessions.filter((s) => done[s.id]).length;
    return { key: "u" + u.id, icon: u.icon, name: BADGE_NAMES[u.id], earned: n === u.sessions.length, detail: `Unit ${u.code} — ${u.title} complete`, progress: `${n}/${u.sessions.length} sessions` };
  });
  badges.push({
    key: "exam", icon: "◎", name: "Checkride Ready", earned: bestExam >= 70,
    detail: "Mock / timed exam at 70%+", progress: bestExam ? `best so far ${bestExam}%` : "no mock or timed attempt yet",
  });
  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <div className="prop-eng" id="streak-badges">
      <style>{ENGAGE_CSS}</style>
      <div className="prop-eng-strip">
        <div className="prop-eng-streak">
          <span className="prop-eng-flame" aria-hidden="true">▲</span>
          <span>
            <b>{streak.current} day{streak.current === 1 ? "" : "s"} study streak</b>
            <small>
              {streak.activeToday
                ? "Counted for today — keep it rolling tomorrow."
                : streak.atRisk
                  ? "Open a session or attempt a quiz today to keep it alive."
                  : "Open any session or attempt a quiz to start today's streak."}
              {streak.best > 0 ? ` Best streak: ${streak.best} day${streak.best === 1 ? "" : "s"}.` : ""}
            </small>
          </span>
        </div>
        <div className="prop-eng-badges">
          <div className="prop-eng-badges-h">Badges · {earnedCount}/{badges.length} earned</div>
          <div className="prop-eng-badge-row">
            {badges.map((b) => (
              <span key={b.key} className={"prop-badge" + (b.earned ? " on" : "")} title={b.detail}>
                <span className="ic" aria-hidden="true">{b.earned ? "✓" : b.icon}</span>
                <span><b>{b.name}</b><small>{b.earned ? b.detail : `${b.detail} · ${b.progress}`}</small></span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TaskRow({ task, go }) {
  if (task.type === "session") {
    return (
      <a className="prop-task" href={`/propulsion?s=${task.id}`} onClick={(e) => { e.preventDefault(); go(task.id); }}>
        <span className="tag">Session {task.id}</span>
        <span className="tx">{task.title}<small>Unit {task.unitCode}</small></span>
        <span className="go">→</span>
      </a>
    );
  }
  if (task.type === "pdf") {
    return (
      <a className="prop-task" href={pdfHref(UNIT_PDF_FILES[task.unitId])} target="_blank" rel="noreferrer">
        <span className="tag">PDF</span>
        <span className="tx">Revise Unit {task.unitCode} notes<small>{task.title}</small></span>
        <span className="go">⤓</span>
      </a>
    );
  }
  if (task.type === "formula") {
    return (
      <a className="prop-task" href={pdfHref(FORMULA_FILE)} target="_blank" rel="noreferrer">
        <span className="tag">Formula</span>
        <span className="tx">Formula sheet<small>Every key equation on one page</small></span>
        <span className="go">⤓</span>
      </a>
    );
  }
  if (task.type === "revise-unit") {
    return (
      <a className="prop-task" href={`/propulsion?s=${task.firstSessionId}`} onClick={(e) => { e.preventDefault(); go(task.firstSessionId); }}>
        <span className="tag">Revise</span>
        <span className="tx">Skim Unit {task.unitCode} sessions<small>{task.title}</small></span>
        <span className="go">→</span>
      </a>
    );
  }
  const examLabels = {
    mock: ["Mock test", "60 questions from all five units"],
    timed: ["Timed exam", "60 questions in 60 minutes"],
    "unit-exam": [`Unit ${task.unitCode} exam`, task.title],
    flashcards: ["Flashcards", "Glossary drill in Revision & exams"],
  };
  const [label, sub] = examLabels[task.type] || ["Revise", ""];
  return (
    <button type="button" className="prop-task" onClick={() => go("revise")}>
      <span className="tag">Test</span>
      <span className="tx">{label}<small>{sub} · opens Revision &amp; exams</small></span>
      <span className="go">→</span>
    </button>
  );
}

export function ExamPlanner({ done, engage, go, onSetExamDate }) {
  const todayKey = istDayKey();
  const examDate = engage.examDate || "";
  const [draft, setDraft] = useState("");
  const weak = useMemo(() => {
    const w = {};
    Object.entries(engage.weakUnits || {}).forEach(([uid, v]) => { if (v && v.pct != null) w[uid] = v.pct; });
    return w;
  }, [engage.weakUnits]);
  const plan = useMemo(
    () => buildPlan({ units: UNITS, done, examKey: examDate, todayKey, weak }),
    [done, examDate, todayKey, weak]
  );
  const upcoming = plan.days.filter((d) => d.key > todayKey);

  return (
    <div className="prop-plan" id="exam-planner">
      <div className="prop-plan-top">
        <div>
          <span className="gtem-k">Exam countdown planner</span>
          <h2>Your day-by-day revision plan</h2>
          <p className="prop-plan-sub">
            Pick your exam date and the plan spreads what is left across the days you have —
            weakest units first, unit PDFs as you finish each unit, and a mock + timed exam
            in the final stretch. It rebuilds itself as you complete sessions.
          </p>
        </div>
        <div className="prop-plan-form">
          <label htmlFor="prop-exam-date">Exam date</label>
          <input
            id="prop-exam-date" type="date" className="prop-plan-date"
            value={draft || examDate} min={todayKey} max={shiftDayKey(todayKey, MAX_EXAM_DAYS)}
            onChange={(e) => {
              setDraft(e.target.value);
              // Typing segment by segment yields intermediate values (e.g.
              // year 0002); only persist a complete, sane exam date.
              if (isValidExamDate(e.target.value, todayKey)) onSetExamDate(e.target.value);
            }}
          />
          {examDate && (
            <button type="button" className="gtem-btn sm ghost" onClick={() => { setDraft(""); onSetExamDate(""); }}>
              Clear date
            </button>
          )}
        </div>
      </div>

      {!examDate && (
        <p className="prop-plan-note">No exam date set yet — add one above and today's tasks will appear here.</p>
      )}

      {examDate && plan.status === "past" && (
        <p className="prop-plan-note">
          That exam date ({fmtDay(examDate)}) has passed. Pick your next exam date above and a fresh plan will be built.
        </p>
      )}

      {examDate && plan.status === "invalid" && (
        <p className="prop-plan-note">
          That exam date doesn't look right. Pick a date within the next year above and a fresh plan will be built.
        </p>
      )}

      {examDate && plan.status !== "past" && plan.status !== "invalid" && plan.status !== "none" && (
        <>
          <div className="prop-plan-count">
            <b>{plan.daysLeft}</b>
            <span>
              {plan.daysLeft === 0
                ? <>Exam day is <b>today</b> ({fmtDay(examDate)}). Light revision only — formula sheet, weakest unit, one calm mock.</>
                : plan.daysLeft === 1
                  ? <>day to go — exam <b>tomorrow</b> ({fmtDay(examDate)}). Crash plan below: priority sessions, formula sheet, mock test.</>
                  : <>days to go until {fmtDay(examDate)} · {plan.allDone
                      ? "all 60 sessions complete — revision passes below"
                      : `${plan.incompleteCount} session${plan.incompleteCount === 1 ? "" : "s"} still to complete`}</>}
              {plan.status === "warmup" && <> Detailed plan covers the final 60 days from {fmtDay(plan.startKey)}; until then, steady pace — one session today.</>}
            </span>
          </div>

          <div className="prop-plan-today">
            <h3>{plan.status === "warmup" ? "Today — warm-up pace" : "Today's tasks"}</h3>
            <div className="prop-plan-tasks">
              {plan.todayTasks.map((t, i) => <TaskRow key={i} task={t} go={go} />)}
            </div>
          </div>

          {upcoming.length > 0 && (
            <div className="prop-plan-days">
              <h3>Coming days</h3>
              {upcoming.map((d) => (
                <details key={d.key}>
                  <summary><b>{fmtDay(d.key)}</b> · {d.tasks.length} task{d.tasks.length === 1 ? "" : "s"}</summary>
                  <div className="prop-plan-day-body">
                    <div className="prop-plan-tasks">
                      {d.tasks.map((t, i) => <TaskRow key={i} task={t} go={go} />)}
                    </div>
                  </div>
                </details>
              ))}
            </div>
          )}
          <p className="prop-plan-note">
            Plan order: weakest unit first (from your latest exam's weak-areas report, when available),
            otherwise the unit with most sessions left. Completing sessions reshuffles the remaining days.
          </p>
        </>
      )}
    </div>
  );
}
