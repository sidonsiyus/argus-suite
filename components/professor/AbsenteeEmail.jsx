"use client";

/*
 * AbsenteeEmail — end-to-end absentee email from the instructor console.
 * Used in Attendance (AttendanceMark footer) and Reports → Absentee List
 * (AttendanceTool Report tab). Personalised per student (name, reg no,
 * category, reason, semester %), recipient choice student/parent/both,
 * select/deselect, per-student preview, optional AI keyword tweak of the
 * template, confirmation before send, sent/failed logging with duplicate
 * protection. Never auto-sends.
 */
import { useEffect, useMemo, useState } from "react";
import {
  ABSENTEE_CATS, DEFAULT_ABSENTEE_CATS, ABSENTEE_DEFAULT_SUBJECT,
  ABSENTEE_DEFAULT_BODY, absenteeRecipients, buildAbsenteeItems,
} from "@/lib/absentee-mail";
import { sendBulkEmails, draftEmail, fetchCoordinatorMail } from "@/lib/coordinator-mail";
import { getRangeRecords, isPresentish, dayKey, logAbsenteeEmailResults, getAbsenteeEmailLog } from "@/lib/attendance";
import { prettyDay } from "@/lib/professor";

const TONES = ["professional and warm", "polite and concerned", "formal", "firm and supportive", "short and direct"];

function shiftDay(key, delta) {
  const d = new Date(key + "T12:00:00");
  d.setDate(d.getDate() + delta);
  return dayKey(d);
}
function timeLabel(iso) {
  try {
    return new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  } catch { return ""; }
}

export default function AbsenteeEmail({ day, roster, recs, form, semPct: semPctProp, onSent }) {
  const [cats, setCats] = useState({ ...DEFAULT_ABSENTEE_CATS });
  const [mode, setMode] = useState("student"); // student | parent | both
  const [selected, setSelected] = useState({}); // studentId -> bool
  const [subject, setSubject] = useState(ABSENTEE_DEFAULT_SUBJECT);
  const [bodyTpl, setBodyTpl] = useState(ABSENTEE_DEFAULT_BODY);
  const [keywords, setKeywords] = useState("");
  const [tone, setTone] = useState(TONES[1]);
  const [aiBusy, setAiBusy] = useState(false);
  const [mailConfigured, setMailConfigured] = useState(null); // null = unknown
  const [semPct, setSemPct] = useState(semPctProp || {});
  const [sentMap, setSentMap] = useState({}); // studentId -> {at, to, status, error}
  const [allowResend, setAllowResend] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);
  const [previewId, setPreviewId] = useState(null);

  const dateLabel = prettyDay(day);
  const recipients = useMemo(
    () => absenteeRecipients({ roster, recs, cats, semPct }),
    [roster, recs, cats, semPct]
  );
  const allAbsentees = useMemo(
    () => absenteeRecipients({ roster, recs, cats: { auth: true, unauth: true, groom: true, susp: true }, semPct }),
    [roster, recs, semPct]
  );
  const anyParentEmail = useMemo(() => (roster || []).some((r) => String(r.parent_email || "").trim()), [roster]);

  // semester % (only when caller didn't supply it)
  useEffect(() => {
    if (semPctProp && Object.keys(semPctProp).length) { setSemPct(semPctProp); return; }
    let alive = true;
    (async () => {
      try {
        const rows = await getRangeRecords(shiftDay(dayKey(), -240), dayKey());
        const agg = {};
        rows.forEach((row) => {
          const a = agg[row.student_id] || (agg[row.student_id] = { total: 0, present: 0 });
          a.total++; if (isPresentish(row.status)) a.present++;
        });
        const pct = {};
        Object.entries(agg).forEach(([id, a]) => { pct[id] = a.total ? Math.round((a.present / a.total) * 100) : null; });
        if (alive) setSemPct(pct);
      } catch { /* % is best-effort */ }
    })();
    return () => { alive = false; };
  }, [semPctProp]);

  // mailbox configured? + already-sent log for this day
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const d = await fetchCoordinatorMail();
        if (alive) setMailConfigured(d.configured !== false);
      } catch { if (alive) setMailConfigured(null); }
      try {
        const log = await getAbsenteeEmailLog(day);
        if (!alive) return;
        const m = {};
        log.forEach((row) => {
          if (row.status === "sent") m[row.student_id] = { at: row.created_at, to: row.recipient_email, status: "sent" };
          else if (!m[row.student_id]) m[row.student_id] = { at: row.created_at, to: row.recipient_email, status: "failed", error: row.error || "" };
        });
        setSentMap((prev) => ({ ...m, ...prev }));
      } catch { /* log table may not exist on old deploys */ }
    })();
    return () => { alive = false; };
  }, [day]);

  const alreadySent = (r) => Boolean(r.emailedAt || sentMap[r.id]?.status === "sent");
  const sentAt = (r) => r.emailedAt || sentMap[r.id]?.at || null;
  const addressFor = (r) => (mode === "parent" ? r.parentEmail : mode === "both" ? (r.email || r.parentEmail) : r.email);

  // default selection: everyone in chosen categories with an address who
  // hasn't already been emailed today. Reset when the day changes.
  const recipientKey = recipients.map((r) => r.id).join(",");
  useEffect(() => {
    const init = {};
    recipients.forEach((r) => { init[r.id] = Boolean(addressFor(r)) && !alreadySent(r); });
    setSelected(init);
    setConfirming(false); setResult(null); setAllowResend(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, recipientKey, mode]);

  const selectedIds = recipients.filter((r) => selected[r.id]).map((r) => r.id);
  const built = useMemo(
    () => buildAbsenteeItems({
      roster, recs, cats, dateLabel, form, subjectTpl: subject, bodyTpl,
      semPct, recipientMode: mode, selectedIds,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roster, recs, cats, dateLabel, form, subject, bodyTpl, semPct, mode, selectedIds.join(",")]
  );
  const resendCount = recipients.filter((r) => selected[r.id] && alreadySent(r)).length;
  const blockedResends = resendCount > 0 && !allowResend;

  async function aiTweak() {
    if (!keywords.trim()) { setErr("Type a few keywords first — e.g. “parent meeting Friday 10am, bring medical certificate”."); return; }
    setAiBusy(true); setErr("");
    try {
      const brief = [
        "Rewrite this absentee attendance notice template using these keywords/instructions:",
        keywords.trim(),
        "Keep these placeholders exactly as written wherever they fit: {name} {regNo} {status} {date} {reasonClause} {attendanceClause} {incharge} {institution}.",
        "It is a reusable template sent individually to each absent student, so do not use a specific student's name or date.",
      ].join(" ");
      const d = await draftEmail({ brief, tone });
      if (d.subject) setSubject(d.subject);
      if (d.body) setBodyTpl(d.body);
    } catch (e) {
      setErr(e?.message === "draft_unconfigured"
        ? "AI drafting isn't configured (OPENROUTER_API_KEY) — edit the template manually below."
        : (e?.message || "AI draft failed — edit the template manually below."));
    } finally { setAiBusy(false); }
  }

  async function doSend() {
    setConfirming(false); setBusy(true); setErr(""); setResult(null);
    setProgress({ done: 0, total: built.items.length });
    try {
      const res = await sendBulkEmails(built.items, (done, total) => setProgress({ done, total }));
      let logNote = "";
      try {
        await logAbsenteeEmailResults(day, res.results || []);
      } catch {
        logNote = " Emails were sent but the send log could not be saved — check before resending.";
      }
      const m = { ...sentMap };
      (res.results || []).forEach((r) => {
        if (r.ok) m[r.studentId] = { at: new Date().toISOString(), to: r.to, status: "sent" };
        else if (m[r.studentId]?.status !== "sent") m[r.studentId] = { at: new Date().toISOString(), to: r.to, status: "failed", error: r.error || "" };
      });
      setSentMap(m);
      setResult({ ...res, logNote });
      setSelected((prev) => {
        const next = { ...prev };
        (res.results || []).forEach((r) => { if (r.ok) next[r.studentId] = false; });
        return next;
      });
      onSent?.(res);
    } catch (e) {
      setErr(e?.message === "mail_unconfigured"
        ? "Mailbox isn't connected (HOSTINGER_MAIL_TOKEN) — use Copy messages below and send manually."
        : (e?.message || "Could not send."));
    } finally { setBusy(false); setProgress(null); }
  }

  function copyMessages() {
    const text = built.items.map((it) => `To: ${it.to}\nSubject: ${it.subject}\n\n${it.text}`).join("\n\n———\n\n");
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true); setTimeout(() => setCopied(false), 1800);
    }).catch(() => setErr("Copy failed — select a preview and copy manually."));
  }

  const previewRecipient = recipients.find((r) => r.id === previewId) || null;
  const previewItem = previewRecipient
    ? buildAbsenteeItems({
        roster, recs, cats, dateLabel, form, subjectTpl: subject, bodyTpl,
        semPct, recipientMode: mode, selectedIds: [previewRecipient.id],
      }).items[0]
    : null;

  return (
    <section className="ae">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="ae-head">
        <h3>Email absentees</h3>
        <span className="ae-date">{dateLabel} · B.Sc Aero II-A · Sem IV</span>
      </div>

      {mailConfigured === false && (
        <div className="ae-banner">
          <b>Mailbox not connected.</b> Sending needs the Hostinger mail settings
          (HOSTINGER_MAIL_TOKEN / HOSTINGER_MAILBOX) on the server. Until then, use
          <b> Copy messages</b> below and send manually.
        </div>
      )}

      {allAbsentees.length === 0 ? (
        <p className="ae-empty">No absentees marked for {dateLabel} — nothing to email. Mark attendance first, then come back here.</p>
      ) : (
        <>
          <div className="ae-row">
            <span className="ae-label">Categories</span>
            {ABSENTEE_CATS.map((c) => {
              const n = allAbsentees.filter((r) => r.cat === c.k).length;
              return (
                <label key={c.k} className={"ae-chip" + (cats[c.k] ? " on" : "") + (n ? "" : " empty")}>
                  <input type="checkbox" checked={!!cats[c.k]} disabled={!n}
                    onChange={(e) => setCats((s) => ({ ...s, [c.k]: e.target.checked }))} />
                  {c.label} <span className="ae-n">{n}</span>
                </label>
              );
            })}
          </div>

          <div className="ae-row">
            <span className="ae-label">Send to</span>
            {[["student", "Student email"], ["parent", "Parent email"], ["both", "Both"]].map(([k, label]) => (
              <button key={k} type="button" className={"ae-seg" + (mode === k ? " on" : "")} onClick={() => setMode(k)}>{label}</button>
            ))}
            {!anyParentEmail && mode !== "student" && (
              <span className="ae-note">No parent emails on file yet — parent addresses can be added to student profiles.</span>
            )}
          </div>

          {recipients.length === 0 ? (
            <p className="ae-empty">No absentees in the selected categories.</p>
          ) : (
            <div className="ae-tablewrap">
              <table className="ae-table">
                <thead>
                  <tr><th></th><th>Student</th><th>Category</th><th>Reason</th><th>Sem %</th><th>Recipient</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {recipients.map((r) => {
                    const addr = addressFor(r);
                    const sent = alreadySent(r);
                    const failed = !sent && sentMap[r.id]?.status === "failed";
                    return (
                      <tr key={r.id} className={sent ? "sent" : ""}>
                        <td>
                          <input type="checkbox" checked={!!selected[r.id]} disabled={!addr}
                            aria-label={`Email ${r.name}`}
                            onChange={(e) => setSelected((s) => ({ ...s, [r.id]: e.target.checked }))} />
                        </td>
                        <td><b>{r.name}</b><br /><span className="ae-sub">{r.regNo}</span></td>
                        <td>{r.status}</td>
                        <td>{r.reason || "—"}</td>
                        <td className={r.semPct != null && r.semPct < 75 ? "ae-low" : ""}>{r.semPct != null ? r.semPct + "%" : "—"}</td>
                        <td className="ae-sub">{addr || <span className="ae-missing">no {mode === "parent" ? "parent " : ""}email</span>}</td>
                        <td>
                          {sent ? <span className="ae-ok">Emailed {timeLabel(sentAt(r))}</span>
                            : failed ? <span className="ae-bad">Failed — retry</span>
                            : <span className="ae-sub">Not sent</span>}
                        </td>
                        <td>
                          <button type="button" className="ae-link" onClick={() => setPreviewId(previewId === r.id ? null : r.id)}>
                            {previewId === r.id ? "Hide" : "Preview"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {previewItem && (
            <div className="ae-preview">
              <div className="ae-sub">To: {previewItem.to}</div>
              <div className="ae-prev-subj">{previewItem.subject}</div>
              <pre>{previewItem.text}</pre>
            </div>
          )}

          <div className="ae-ai">
            <label className="ae-f grow">AI tweak from keywords
              <input value={keywords} onChange={(e) => setKeywords(e.target.value)}
                placeholder="e.g. parent meeting Friday 10am, bring medical certificate, attendance below 75% warning" />
            </label>
            <label className="ae-f">Tone
              <select value={tone} onChange={(e) => setTone(e.target.value)}>
                {TONES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <button type="button" className="erp-btn" onClick={aiTweak} disabled={aiBusy}>
              {aiBusy ? "Drafting…" : "✦ Rewrite with AI"}
            </button>
          </div>

          <div className="ae-fields">
            <label className="ae-f">Subject
              <input value={subject} onChange={(e) => setSubject(e.target.value)} />
            </label>
            <label className="ae-f">Message
              <span className="ae-hint">placeholders: {"{name} {regNo} {status} {date} {reasonClause} {attendanceClause} {semPct} {incharge} {institution}"}</span>
              <textarea value={bodyTpl} onChange={(e) => setBodyTpl(e.target.value)} rows={8} />
            </label>
          </div>
          <p className="ae-note">Your MH Cockpit signature is added automatically. Nothing sends without your confirmation below.</p>

          <div className="ae-count">
            <b>{built.items.length}</b> email{built.items.length === 1 ? "" : "s"} to {built.withEmail.length} student{built.withEmail.length === 1 ? "" : "s"}
            {built.missing.length > 0 && (
              <span className="ae-missing"> · {built.missing.length} skipped (no email): {built.missing.map((m) => m.name).join(", ")}</span>
            )}
          </div>

          {resendCount > 0 && (
            <label className="ae-resend">
              <input type="checkbox" checked={allowResend} onChange={(e) => setAllowResend(e.target.checked)} />
              {resendCount} selected student{resendCount === 1 ? " was" : "s were"} already emailed today — allow resend
            </label>
          )}

          {err && <div className="ae-err">{err}</div>}
          {progress && busy && <div className="ae-status">Sending… {progress.done}/{progress.total}</div>}
          {result && (
            <div className="ae-status">
              Sent {result.sent}/{result.total}.
              {result.failed?.length ? ` ${result.failed.length} failed: ${result.failed.map((f) => f.to).join(", ")}.` : " ✓"}
              {result.logNote || ""}
            </div>
          )}

          {!confirming ? (
            <div className="ae-actions">
              <button type="button" className="erp-btn submit" disabled={busy || !built.items.length || blockedResends || mailConfigured === false}
                onClick={() => { setResult(null); setConfirming(true); }}>
                ✉ Email {built.withEmail.length} absentee{built.withEmail.length === 1 ? "" : "s"}
              </button>
              <button type="button" className="erp-btn" disabled={!built.items.length} onClick={copyMessages}>
                {copied ? "Copied ✓" : "Copy messages"}
              </button>
              {blockedResends && <span className="ae-note">Tick “allow resend” above, or deselect already-emailed students.</span>}
            </div>
          ) : (
            <div className="ae-confirm">
              <span>
                Send {built.items.length} email{built.items.length === 1 ? "" : "s"} to {built.withEmail.length} student{built.withEmail.length === 1 ? "" : "s"}
                {resendCount > 0 ? ` (including ${resendCount} resend${resendCount === 1 ? "" : "s"})` : ""} from your mailbox? This can't be unsent.
              </span>
              <div className="ae-actions">
                <button type="button" className="erp-btn" onClick={() => setConfirming(false)}>Cancel</button>
                <button type="button" className="erp-btn submit" onClick={doSend}>Yes, send</button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

const CSS = `
.ae{margin-top:18px;background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--accent2);border-radius:10px;padding:18px;animation:icFade .25s ease}
.ae-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.ae-head h3{margin:0;font-family:var(--serif,Georgia,serif);font-size:19px;color:var(--heading)}
.ae-date{font-size:12.5px;color:var(--dim)}
.ae-banner{background:var(--gold-soft);border:1px solid var(--line-2);color:var(--gold-ink);border-radius:8px;padding:11px 14px;font-size:13.5px;margin-bottom:14px;line-height:1.55}
.ae-empty{color:var(--dim);font-size:14px;margin:6px 0}
.ae-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.ae-label{font-size:11px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--dim);margin-right:4px}
.ae-chip{display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:600;background:var(--panel-2);border:1px solid var(--line);border-radius:20px;padding:7px 12px;cursor:pointer}
.ae-chip.on{border-color:var(--accent-ink);color:var(--accent-ink);background:var(--red-soft)}
.ae-chip.empty{opacity:.45;cursor:default}
.ae-chip input{accent-color:var(--accent-ink)}
.ae-n{font-size:11px;color:var(--dim);background:var(--panel);border-radius:10px;padding:1px 7px}
.ae-seg{background:var(--panel);border:1px solid var(--line-2);border-radius:8px;padding:8px 14px;font-size:13px;font-weight:600;color:var(--dim);cursor:pointer}
.ae-seg.on{background:var(--bar-bg);color:var(--bar-ink);border-color:var(--bar-bg)}
.ae-note{font-size:12.5px;color:var(--dim)}
.ae-tablewrap{overflow-x:auto;border:1px solid var(--line);border-radius:10px;margin-bottom:14px}
.ae-table{width:100%;border-collapse:collapse;font-size:13px;min-width:720px}
.ae-table thead th{background:var(--bar-bg);color:var(--bar-ink);text-align:left;font-size:11px;letter-spacing:.07em;text-transform:uppercase;padding:10px 12px;border-bottom:2px solid var(--accent2)}
.ae-table td{padding:8px 12px;border-top:1px solid var(--line);vertical-align:middle}
.ae-table tbody tr:nth-child(even){background:var(--panel-2)}
.ae-table tr.sent{opacity:.65}
.ae-table input[type=checkbox]{accent-color:var(--accent-ink);width:17px;height:17px}
.ae-sub{font-size:12px;color:var(--dim)}
.ae-low{color:var(--red);font-weight:700}
.ae-missing{color:var(--gold-ink)}
.ae-ok{color:var(--green);font-weight:650;font-size:12.5px}
.ae-bad{color:var(--red);font-weight:650;font-size:12.5px}
.ae-link{background:none;border:none;color:var(--accent-ink);font-weight:650;font-size:12.5px;cursor:pointer;padding:4px}
.ae-preview{background:var(--panel-2);border:1px solid var(--line);border-radius:10px;padding:14px;margin-bottom:14px}
.ae-prev-subj{font-weight:700;margin:6px 0}
.ae-preview pre{white-space:pre-wrap;font-family:var(--sans);font-size:13.5px;color:var(--ink-soft);margin:0;line-height:1.55}
.ae-ai{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;margin-bottom:14px}
.ae-fields{display:flex;flex-direction:column;gap:12px;margin-bottom:10px}
.ae-f{display:flex;flex-direction:column;gap:6px;font-size:11px;font-weight:650;letter-spacing:.06em;text-transform:uppercase;color:var(--dim)}
.ae-f.grow{flex:1;min-width:240px}
.ae-f input,.ae-f textarea,.ae-f select{font-family:var(--sans);font-size:13.5px;font-weight:400;text-transform:none;letter-spacing:0;color:var(--ink);background:var(--panel);border:1px solid var(--line-2);border-radius:8px;padding:10px 11px;outline:none;resize:vertical}
.ae-f input:focus,.ae-f textarea:focus,.ae-f select:focus{border-color:var(--accent-ink)}
.ae-hint{text-transform:none;letter-spacing:0;font-weight:400;color:var(--faint);font-size:11px}
.ae-count{font-size:13.5px;margin:10px 0}
.ae-resend{display:flex;gap:8px;align-items:center;font-size:13.5px;background:var(--gold-soft);border:1px solid var(--line-2);border-radius:8px;padding:10px 12px;margin-bottom:12px;cursor:pointer}
.ae-resend input{accent-color:var(--accent-ink);width:17px;height:17px}
.ae-err{background:var(--red-soft);border:1px solid var(--line-2);color:var(--red-ink);border-radius:8px;padding:11px 14px;font-size:13.5px;margin-bottom:12px}
.ae-status{background:var(--green-soft);border:1px solid var(--line-2);color:var(--green-ink);border-radius:8px;padding:11px 14px;font-size:13.5px;margin-bottom:12px}
.ae-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.ae-confirm{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;background:var(--red-soft);border:1px solid var(--primary-bg);border-radius:10px;padding:14px;font-size:14px}
`;
