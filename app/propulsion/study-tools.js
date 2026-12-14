"use client";
/* Study tools for the Aerospace Propulsion overview (24DBAR41).
 * - QuestionBank: all 180 knowledge-check questions grouped unit-wise under
 *   each course outcome (Unit I under CO1, II under CO2, … V under CO5),
 *   for CIA / model paper setting. Answers hidden until revealed.
 * - NotesExport: downloads the student's per-session "My notes" (stored in
 *   localStorage as "gtem_notes_<sessionId>") as one Markdown file.
 * Renders inside app/propulsion/page.js, so the .gtem CSS vars and gtem-*
 * classes defined there are available; only prop-qb-* / prop-notes-* extras
 * are defined here. */
import { useEffect, useMemo, useState } from "react";
import { UNITS, ALL_SESSIONS, COURSE } from "../../lib/propulsion/curriculum";
import { QUIZ } from "../../lib/propulsion/assessments";

const STUDY_TOOLS_CSS = `
.prop-qb-note{color:var(--sub);font-size:14px;line-height:1.6;margin:10px 0 0}
.prop-qb-co{padding:0;overflow:hidden}
.prop-qb-co-h{display:flex;align-items:flex-start;gap:12px;width:100%;text-align:left;background:none;border:0;padding:20px 24px;color:var(--ink)}
.prop-qb-co-h:hover{background:var(--panel2)}
.prop-qb-co-tx{flex:1;min-width:0}
.prop-qb-co-tx h3{font-size:15.5px;font-weight:700;line-height:1.45;margin:5px 0 0}
.prop-qb-co-meta{display:block;font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-top:7px}
.prop-qb-chev{flex:none;font-family:var(--mono);font-size:13px;color:var(--red);font-weight:700;margin-top:3px}
.prop-qb-co-body{padding:0 24px 24px;border-top:1px solid var(--line)}
.prop-qb-tools{display:flex;justify-content:flex-end;margin:16px 0 4px}
.prop-qb-list{display:flex;flex-direction:column}
.prop-qb-q{padding:18px 0;border-bottom:1px solid var(--line)}
.prop-qb-q:last-child{border-bottom:0;padding-bottom:2px}
.prop-qb-q-meta{display:block;font-family:var(--mono);font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-bottom:7px}
.prop-qb-opt{cursor:default}
.prop-qb-opt.right{border-color:var(--red);background:var(--red-soft);color:var(--ink);font-weight:600}
.prop-qb-opt.right .gtem-opt-m{border-color:var(--red);color:var(--red)}
.prop-qb-tick{margin-left:auto;flex:none;color:var(--red);font-weight:700}
.prop-qb .gtem-explain.ok{color:var(--red)}
.prop-qb-reveal{margin-top:11px;background:none;border:1px solid var(--border);border-radius:9px;padding:7px 13px;font-size:12px;font-weight:600;color:var(--sub)}
.prop-qb-reveal:hover{border-color:var(--red);color:var(--ink)}
.prop-notes-count{color:var(--sub);font-size:14px;line-height:1.6;margin:0 0 16px}
.prop-notes-msg{color:var(--muted);font-size:13px;line-height:1.55;margin:14px 0 0}
.prop-notes-msg.ok{color:var(--red);font-weight:600}
@media (max-width:640px){.prop-qb-co-h{padding:16px}.prop-qb-co-body{padding:0 16px 18px}}
`;

/* ── CO-mapped question bank ─────────────────────────────────────────────
 * The syllabus gives no explicit unit-to-CO mapping, so questions are
 * grouped by unit order: Unit I under CO1, II under CO2, III under CO3,
 * IV under CO4, V under CO5. CO wording is shown verbatim from
 * COURSE.outcomes. 12 sessions × 3 questions = 36 per CO, 180 total. */
export function QuestionBank() {
  const groups = useMemo(
    () =>
      UNITS.map((unit, i) => {
        const questions = [];
        unit.sessions.forEach((session) => {
          (QUIZ[session.id] || []).forEach((q, qi) => {
            questions.push({ key: session.id + "-" + qi, session, q });
          });
        });
        return { unit, outcome: COURSE.outcomes[i], questions };
      }),
    []
  );
  const total = groups.reduce((sum, g) => sum + g.questions.length, 0);

  // First CO open by default; the rest collapsed so the overview stays short.
  const [open, setOpen] = useState({ 0: true });
  const [revealed, setRevealed] = useState({});

  const toggleOpen = (i) => setOpen((o) => ({ ...o, [i]: !o[i] }));
  const toggleReveal = (key) => setRevealed((r) => ({ ...r, [key]: !r[key] }));
  const setGroupRevealed = (group, value) =>
    setRevealed((r) => {
      const next = { ...r };
      group.questions.forEach(({ key }) => {
        next[key] = value;
      });
      return next;
    });

  return (
    <div className="gtem-xsec prop-qb" id="question-bank">
      <style>{STUDY_TOOLS_CSS}</style>
      <div className="gtem-sec-eyebrow">Question bank · for CIA &amp; model papers</div>
      <div className="gtem-course-h">
        <span className="gtem-k">Question bank</span>
        <h2>Every question, mapped to its outcome</h2>
      </div>
      <p className="prop-qb-note">
        All {total} knowledge-check questions from the 60 sessions, grouped for paper setting.
        Questions are grouped unit-wise under each course outcome (Unit I under CO1, and so on) —
        the syllabus does not map units to outcomes explicitly. Answers stay hidden until you reveal them.
      </p>

      {groups.map((group, i) => {
        const isOpen = !!open[i];
        const allRevealed =
          group.questions.length > 0 && group.questions.every(({ key }) => revealed[key]);
        return (
          <section key={group.unit.id} className="gtem-card prop-qb-co">
            <button
              type="button"
              className="prop-qb-co-h"
              aria-expanded={isOpen}
              onClick={() => toggleOpen(i)}
            >
              <span className="prop-qb-co-tx">
                <span className="gtem-k">CO{i + 1} · Unit {group.unit.code}</span>
                <h3>{group.outcome}</h3>
                <span className="prop-qb-co-meta">
                  Unit {group.unit.code} · {group.unit.title} · {group.questions.length} questions
                </span>
              </span>
              <span className="prop-qb-chev" aria-hidden="true">{isOpen ? "▾" : "▸"}</span>
            </button>

            {isOpen && (
              <div className="prop-qb-co-body">
                <div className="prop-qb-tools">
                  <button
                    type="button"
                    className="gtem-btn sm ghost"
                    onClick={() => setGroupRevealed(group, !allRevealed)}
                  >
                    {allRevealed ? "Hide all answers" : "Reveal all answers"}
                  </button>
                </div>
                <div className="prop-qb-list">
                  {group.questions.map(({ key, session, q }, qi) => {
                    const shown = !!revealed[key];
                    return (
                      <div key={key} className="gtem-q prop-qb-q">
                        <span className="prop-qb-q-meta">
                          Q{qi + 1} · {session.id} · {session.title}
                        </span>
                        <b>{qi + 1}. {q.q}</b>
                        <div className="gtem-opts">
                          {q.options.map((option, oi) => {
                            const correct = shown && oi === q.answer;
                            return (
                              <div
                                key={oi}
                                className={"gtem-opt prop-qb-opt" + (correct ? " right" : "")}
                              >
                                <span className="gtem-opt-m">{String.fromCharCode(65 + oi)}</span>
                                {option}
                                {correct && <span className="prop-qb-tick" aria-label="correct answer">✓</span>}
                              </div>
                            );
                          })}
                        </div>
                        {shown && (
                          <p className="gtem-explain ok">
                            ✓ Answer: {String.fromCharCode(65 + q.answer)} — {q.explain}
                          </p>
                        )}
                        <button
                          type="button"
                          className="prop-qb-reveal"
                          aria-expanded={shown}
                          onClick={() => toggleReveal(key)}
                        >
                          {shown ? "Hide answer" : "Reveal answer"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

/* ── download my notes ───────────────────────────────────────────────────
 * Reads the existing per-session notes from localStorage keys
 * "gtem_notes_<sessionId>" (written by the session "My notes" box) and
 * downloads the non-empty ones as a single Markdown file. */
function collectNotes() {
  const found = [];
  try {
    ALL_SESSIONS.forEach((session) => {
      const text = localStorage.getItem("gtem_notes_" + session.id);
      if (text && text.trim()) found.push({ session, text });
    });
  } catch (e) {
    return found;
  }
  return found;
}

export function NotesExport() {
  const [count, setCount] = useState(null); // null = not read yet (SSR / first paint)
  const [message, setMessage] = useState(null); // { text, ok }

  useEffect(() => {
    setCount(collectNotes().length);
  }, []);

  const download = () => {
    const notes = collectNotes();
    setCount(notes.length);
    if (!notes.length) {
      setMessage({
        ok: false,
        text: "No notes yet — jot something in any session's My notes box and it will appear here.",
      });
      return;
    }

    const lines = [
      "# " + COURSE.title + " " + COURSE.code + " · My notes",
      "",
      "Notes from " + notes.length + " of " + ALL_SESSIONS.length + " sessions.",
      "",
    ];
    notes.forEach(({ session, text }) => {
      lines.push(
        "## " + session.id + " · " + session.title +
          " (Unit " + session.unitCode + " · " + session.unitTitle + ")",
        "",
        text,
        ""
      );
    });

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "propulsion-my-notes.md";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setMessage({
      ok: true,
      text:
        "✓ Downloaded propulsion-my-notes.md — notes from " +
        notes.length + (notes.length === 1 ? " session" : " sessions") + ".",
    });
  };

  return (
    <div className="gtem-xsec prop-notes" id="my-notes-export">
      <style>{STUDY_TOOLS_CSS}</style>
      <div className="gtem-sec-eyebrow">My notes · take them with you</div>
      <div className="gtem-course-h">
        <span className="gtem-k">Notes</span>
        <h2>Download my notes</h2>
      </div>
      <div className="gtem-card">
        <p className="prop-notes-count">
          {count === null
            ? "Checking this device for saved notes…"
            : count === 0
              ? "No sessions have notes yet on this device. Anything you write in a session's My notes box can be downloaded here as one Markdown file."
              : "Notes saved in " + count + " of " + ALL_SESSIONS.length +
                " sessions on this device — download them all as one Markdown file."}
        </p>
        <button type="button" className="gtem-btn sm" onClick={download}>
          ⤓ Download my notes
        </button>
        {message && (
          <p className={"prop-notes-msg" + (message.ok ? " ok" : "")} aria-live="polite">
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}
