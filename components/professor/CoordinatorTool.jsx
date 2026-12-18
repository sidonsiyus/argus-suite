"use client";

/*
 * Email tab (restored 2026-12-17) — coordinator inbox (today's emails from
 * the coordinator, reply from here, clears to "All done for the day" once
 * every one is answered) plus Compose with AI keyword drafting and quick
 * templates. Reading & sending go through faculty-gated API routes backed
 * by the Hostinger Mail API; "answered" is the mailbox's own \Answered
 * flag, so a reply sent in Outlook/webmail counts too. AI drafts are only
 * ever filled in for review/edit — never auto-sent.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchCoordinatorMail, fetchCoordinatorHistory, fetchMailBody, sendCoordinatorReply, markCoordinatorDone, sendEmail, draftEmail } from "@/lib/coordinator-mail";
import { RecipientInput, AttachmentPicker, useContacts, rememberRecipients, MAIL_PARTS_CSS } from "@/components/professor/MailParts";

function timeLabel(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function dateLabel(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return d.toLocaleDateString(undefined, { day: "2-digit", month: "short" }) + " · " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function stripHtml(html) {
  if (!html) return "";
  return String(html)
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<\/(p|div|br|li|tr|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default function CoordinatorTool({ onChanged }) {
  const [state, setState] = useState({ loading: true });
  const [selUid, setSelUid] = useState(null);
  const [body, setBody] = useState({ loading: false, text: "", html: "" });
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [flagging, setFlagging] = useState(null); // uid currently being toggled
  const [sendErr, setSendErr] = useState("");
  const [flash, setFlash] = useState("");
  const [histOpen, setHistOpen] = useState(false);
  const [history, setHistory] = useState(null); // { loading?, all?, error? }
  const [mode, setMode] = useState("inbox"); // inbox | compose
  const [replyCc, setReplyCc] = useState([]);
  const [showCc, setShowCc] = useState(false);
  const [replyFiles, setReplyFiles] = useState([]);
  const [aiBrief, setAiBrief] = useState("");
  const [drafting, setDrafting] = useState(false);
  const replyRef = useRef(null);

  const { contacts, refreshRecent } = useContacts(state.coordinator);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    try {
      const data = await fetchCoordinatorMail();
      setState({ loading: false, ...data });
      return data;
    } catch (e) {
      setState({ loading: false, error: e?.message || "Could not load mail." });
      return null;
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const messages = state.messages || [];
  const firstPending = useMemo(() => messages.find((m) => !m.answered) || null, [messages]);

  const loadHistory = useCallback(async () => {
    setHistory({ loading: true });
    try {
      const d = await fetchCoordinatorHistory(60);
      setHistory({ loading: false, all: d.messages || [] });
    } catch (e) {
      setHistory({ loading: false, error: e?.message || "Could not load history." });
    }
  }, []);
  function toggleHistory() {
    const open = !histOpen; setHistOpen(open);
    if (open && !history) loadHistory();
  }

  const todayUids = useMemo(() => new Set(messages.map((m) => m.uid)), [messages]);
  const historyItems = useMemo(() => (
    (history?.all || [])
      .filter((m) => m.answered && !todayUids.has(m.uid))
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
  ), [history, todayUids]);

  // Any message we might show/select — today's plus loaded history.
  const pool = useMemo(() => {
    const map = {};
    messages.forEach((m) => { map[m.uid] = m; });
    (history?.all || []).forEach((m) => { if (!(m.uid in map)) map[m.uid] = m; });
    return map;
  }, [messages, history]);

  // Keep a sensible selection among today's; don't override a history pick.
  useEffect(() => {
    if (!messages.length) return;
    if (!pool[selUid]) setSelUid((firstPending || messages[0]).uid);
  }, [messages, pool, selUid, firstPending]);

  const selected = pool[selUid] || null;

  // Fetch the selected email's body.
  useEffect(() => {
    if (selUid == null) { setBody({ loading: false, text: "", html: "" }); return; }
    let alive = true;
    setBody({ loading: true, text: "", html: "" });
    fetchMailBody(selUid)
      .then((b) => { if (alive) setBody({ loading: false, text: b.text || "", html: b.html || "" }); })
      .catch(() => { if (alive) setBody({ loading: false, text: "", html: "", error: true }); });
    return () => { alive = false; };
  }, [selUid]);

  const bodyText = body.text || stripHtml(body.html);

  // A reply draft (text, Cc, attachments) belongs to one thread — never carry it
  // over to a different email.
  useEffect(() => { setReply(""); setReplyCc([]); setShowCc(false); setReplyFiles([]); setAiBrief(""); setSendErr(""); }, [selUid]);

  // AI-draft a reply to the selected email (optionally steered by a short instruction).
  async function draftReply() {
    if (!selected || drafting) return;
    setDrafting(true); setSendErr("");
    try {
      const d = await draftEmail({
        brief: aiBrief.trim(),
        context: {
          subject: selected.subject,
          from: `${selected.from?.name || ""} <${selected.from?.address || ""}>`.trim(),
          body: bodyText,
        },
      });
      if (d.body) setReply(d.body);
    } catch (e) { setSendErr(e?.message || "Could not draft a reply."); }
    finally { setDrafting(false); }
  }

  async function doSend() {
    if (!selected || !reply.trim() || sending) return;
    setSending(true); setSendErr("");
    try {
      await sendCoordinatorReply({ uid: selected.uid, subject: selected.subject, text: reply.trim(), cc: replyCc, attachments: replyFiles });
      if (replyCc.length) { rememberRecipients(replyCc); refreshRecent(); }
      setReply(""); setReplyCc([]); setShowCc(false); setReplyFiles([]); setAiBrief("");
      setFlash(`Reply sent to ${selected.from?.name || "the coordinator"}.`);
      const data = await load();
      onChanged?.();
      // advance to the next unanswered, if any
      const nextPending = (data?.messages || []).find((m) => !m.answered);
      if (nextPending) setSelUid(nextPending.uid);
      setTimeout(() => setFlash(""), 3500);
    } catch (e) {
      setSendErr(e?.message || "Could not send the reply.");
    } finally {
      setSending(false);
    }
  }

  function onReplyKey(e) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); doSend(); }
  }

  // Tick / untick an email as handled without sending a reply.
  async function toggleDone(m) {
    if (!m || flagging != null) return;
    setFlagging(m.uid); setSendErr("");
    const markingDone = !m.answered;
    try {
      await markCoordinatorDone({ uid: m.uid, done: markingDone });
      const data = await load();
      onChanged?.();
      if (histOpen) loadHistory();
      if (markingDone) {
        const next = (data?.messages || []).find((x) => !x.answered);
        if (next) setSelUid(next.uid);
      }
    } catch (e) {
      setSendErr(e?.message || "Could not update.");
    } finally {
      setFlagging(null);
    }
  }

  // ── status banner ──
  const total = state.total || 0;
  const pending = state.pending || 0;
  const configured = state.configured !== false && !state.error;
  let banner = null;
  if (state.configured === false) {
    banner = { kind: "setup" };
  } else if (state.error) {
    banner = { kind: "err", text: state.error };
  } else if (total === 0) {
    banner = { kind: "done", text: "No emails from the coordinator today — nothing to reply to." };
  } else if (pending === 0) {
    banner = { kind: "done", text: `All done for the day ✅  — you've replied to all ${total}.` };
  } else {
    banner = { kind: "progress", text: `${total - pending} of ${total} replied · ${pending} to go` };
  }

  return (
    <div className="prof-panel cm-root">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="prof-panel-h">
        <h2>Email</h2>
        {state.coordinator && <span className="cm-addr">coordinator: {state.coordinator}</span>}
        <div className="cm-h-spacer" />
        <button className="cm-refresh" onClick={load} disabled={state.loading} title="Refresh">
          {state.loading ? "…" : "↻"}
        </button>
      </div>

      <div className="cm-modes">
        <button className={"cm-mode" + (mode === "inbox" ? " on" : "")} onClick={() => setMode("inbox")}>Inbox</button>
        <button className={"cm-mode" + (mode === "compose" ? " on" : "")} onClick={() => setMode("compose")}>✎ Compose</button>
      </div>

      {banner?.kind === "setup" && (
        <div className="cm-note setup">
          <b>Mailbox not connected yet.</b>
          <p>Create an API token in Hostinger webmail → <i>Settings → Agentic Mail → API Access</i>, then set it on the server as <code>HOSTINGER_MAIL_TOKEN</code> and redeploy. The token stays server-side.</p>
        </div>
      )}
      {banner?.kind === "err" && (
        <div className="cm-note err">Couldn't load mail: {banner.text} <button className="cm-linkbtn" onClick={load}>retry</button></div>
      )}
      {banner?.kind === "done" && <div className="cm-banner done">{banner.text}</div>}
      {banner?.kind === "progress" && <div className="cm-banner">{banner.text}</div>}
      {flash && <div className="cm-flash">{flash}</div>}

      {mode === "compose" && configured && <Compose contacts={contacts} onSent={refreshRecent} />}

      {mode === "inbox" && configured && (total > 0 || selected) && (
        <div className={"cm-grid" + (total > 0 ? "" : " nolist")}>
          {/* list of today's emails */}
          {total > 0 && (
          <div className="cm-list" role="list">
            {messages.map((m) => (
              <div
                key={m.uid}
                role="listitem"
                className={"cm-row" + (m.uid === selUid ? " on" : "") + (m.answered ? " done" : "")}
              >
                <button
                  className={"cm-dot" + (m.answered ? " done" : "")}
                  onClick={() => toggleDone(m)}
                  disabled={flagging === m.uid}
                  title={m.answered ? "Mark not done" : "Mark done (no reply)"}
                  aria-pressed={m.answered}
                >{m.answered ? "✓" : ""}</button>
                <button className="cm-row-main" onClick={() => setSelUid(m.uid)}>
                  <span className="cm-row-subj" title={m.subject}>{m.subject}</span>
                  <span className="cm-row-meta">
                    {m.from?.name || m.from?.address}
                    {m.hasAttachments && <span className="cm-clip" title="Has attachment">📎</span>}
                    <span className="cm-row-time">{timeLabel(m.date)}</span>
                  </span>
                </button>
              </div>
            ))}
          </div>
          )}

          {/* detail + reply */}
          <div className="cm-detail">
            {selected ? (
              <>
                <div className="cm-d-head">
                  <div className="cm-d-subj">{selected.subject}</div>
                  <div className="cm-d-from">
                    <b>{selected.from?.name || selected.from?.address}</b>
                    <span>{selected.from?.address}</span>
                    <span className="cm-d-time">{timeLabel(selected.date)}</span>
                    {selected.answered
                      ? <span className="cm-tag done">Replied</span>
                      : <span className="cm-tag pending">Awaiting reply</span>}
                  </div>
                </div>

                <div className="cm-body">
                  {body.loading ? <div className="cm-muted">Loading message…</div>
                    : bodyText ? <pre className="cm-body-text">{bodyText}</pre>
                    : <div className="cm-muted">No text content.</div>}
                </div>

                <div className="cm-reply">
                  <div className="cm-reply-to">
                    Reply to <b>{selected.from?.name || selected.from?.address}</b> · <span className="cm-muted">Re: {selected.subject}</span>
                  </div>
                  <div className="cm-ai cm-ai-reply">
                    <input className="cm-ai-in" value={aiBrief} onChange={(e) => setAiBrief(e.target.value)}
                      placeholder="Optional — tell AI what to say, e.g. confirm the report is submitted"
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); draftReply(); } }} />
                    <button className="cm-ai-btn" onClick={draftReply} disabled={drafting || body.loading}>{drafting ? "Drafting…" : "✦ Draft reply"}</button>
                  </div>
                  <textarea
                    ref={replyRef}
                    className="cm-reply-in"
                    placeholder="Write your reply…  (⌘/Ctrl+Enter to send)"
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    onKeyDown={onReplyKey}
                    rows={5}
                  />
                  <div className="cm-reply-extras">
                    {showCc
                      ? <RecipientInput label="Cc" value={replyCc} onChange={setReplyCc} contacts={contacts} placeholder="Add people to copy" />
                      : <button type="button" className="cm-linkbtn" onClick={() => setShowCc(true)}>+ Cc</button>}
                    <AttachmentPicker files={replyFiles} onChange={setReplyFiles} />
                  </div>
                  {sendErr && <div className="cm-note err small">{sendErr}</div>}
                  <div className="cm-reply-actions">
                    <button
                      className="cm-secondary"
                      onClick={() => toggleDone(selected)}
                      disabled={flagging === selected.uid}
                    >
                      {selected.answered ? "↩ Mark not done" : "✓ Mark done, no reply"}
                    </button>
                    <button className="cm-send" onClick={doSend} disabled={sending || !reply.trim()}>
                      {sending ? "Sending…" : "Send reply →"}
                    </button>
                  </div>
                  <div className="cm-muted small cm-hint">A reply sends from your mailbox, threaded, with your signature added. Either way marks this email done.</div>
                </div>
              </>
            ) : (
              <div className="cm-muted">Select an email.</div>
            )}
          </div>
        </div>
      )}

      {/* history — earlier coordinator emails you've already replied to */}
      {mode === "inbox" && configured && (
        <div className="cm-history">
          <button className="cm-hist-toggle" onClick={toggleHistory} aria-expanded={histOpen}>
            <span className="cm-hist-caret">{histOpen ? "▾" : "▸"}</span>
            Earlier emails you've replied to
            {historyItems.length > 0 && <span className="cm-hist-badge">{historyItems.length}</span>}
          </button>
          {histOpen && (
            <div className="cm-hist-body">
              {history?.loading ? <div className="cm-muted small">Loading the last 60 days…</div>
                : history?.error ? <div className="cm-note err small">{history.error} <button className="cm-linkbtn" onClick={loadHistory}>retry</button></div>
                : historyItems.length === 0 ? <div className="cm-muted small">No earlier replied emails in the last 60 days.</div>
                : (
                  <div className="cm-hist-list">
                    {historyItems.map((m) => (
                      <button
                        key={m.uid}
                        className={"cm-hist-row" + (m.uid === selUid ? " on" : "")}
                        onClick={() => setSelUid(m.uid)}
                      >
                        <span className="cm-hist-check">✓</span>
                        <span className="cm-hist-main">
                          <span className="cm-hist-subj" title={m.subject}>{m.subject}</span>
                          <span className="cm-hist-date">{dateLabel(m.date)}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── compose: send an email to anyone (Cc, attachments, autofill, AI draft) ── */
// Quick templates: seed the AI keyword brief (and tone) — Sid edits the
// keywords, AI builds the draft, he reviews before anything sends.
const TEMPLATES = [
  { id: "absentee-parent", label: "Absentee parent mail", tone: "polite and concerned",
    brief: "inform parent, ward absent today, B.Sc Aeronautical Science II-A, request reason / leave letter, polite" },
  { id: "parent-meeting", label: "Parent meeting", tone: "formal and polite",
    brief: "invite parent for a meeting with class in-charge, discuss ward's attendance and academic progress, request confirmation" },
  { id: "student-warning", label: "Student warning", tone: "firm but supportive",
    brief: "warn student, attendance below 75%, risk of detention, improve immediately, meet class in-charge" },
  { id: "hod-request", label: "HOD request", tone: "formal and respectful",
    brief: "request to HOD, department of aviation, seek approval, brief justification" },
];
const TONES = ["professional and warm", "polite and concerned", "formal and polite", "formal and respectful", "firm but supportive", "short and direct"];

function Compose({ contacts = [], onSent }) {
  const [to, setTo] = useState([]);
  const [cc, setCc] = useState([]);
  const [showCc, setShowCc] = useState(false);
  const [subject, setSubject] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [files, setFiles] = useState([]);
  const [brief, setBrief] = useState("");
  const [tone, setTone] = useState(TONES[0]);
  const [sending, setSending] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [err, setErr] = useState("");
  const [flash, setFlash] = useState("");
  const [confirming, setConfirming] = useState(false);

  async function draft() {
    if (!brief.trim() || drafting) return;
    setDrafting(true); setErr("");
    try {
      const recipients = [...to, ...cc].join(", ");
      const fullBrief = brief.trim() + (recipients ? `\nRecipient(s): ${recipients}` : "");
      const d = await draftEmail({ brief: fullBrief, tone });
      if (d.subject && !subject.trim()) setSubject(d.subject);
      if (d.body) setBodyText(d.body);
    } catch (e) {
      const m = e?.message || "";
      setErr(m === "draft_unconfigured"
        ? "AI drafting isn't configured on the server yet (OPENROUTER_API_KEY) — you can still write and send manually."
        : m || "Draft failed.");
    }
    finally { setDrafting(false); }
  }

  function applyTemplate(t) {
    setBrief(t.brief);
    setTone(t.tone);
    setErr("");
  }

  async function doSend() {
    setConfirming(false); setSending(true); setErr(""); setFlash("");
    try {
      const r = await sendEmail({ to, cc, subject, text: bodyText, attachments: files });
      rememberRecipients([...to, ...cc]); onSent?.();
      setFlash(`Sent to ${(r.to || []).join(", ")}${r.attachments ? ` with ${r.attachments} attachment${r.attachments === 1 ? "" : "s"}` : ""}.`);
      setTo([]); setCc([]); setShowCc(false); setSubject(""); setBodyText(""); setBrief(""); setFiles([]);
      setTimeout(() => setFlash(""), 4000);
    } catch (e) {
      const m = e?.message || "";
      setErr(m === "attachments_too_large" ? "The attachments are too large to send (3 MB total)." : m || "Could not send.");
    } finally { setSending(false); }
  }

  const canSend = to.length > 0 && bodyText.trim().length > 0;

  return (
    <div className="cm-compose">
      <RecipientInput label="To" hint="type a name or address" value={to} onChange={setTo} contacts={contacts} placeholder="name@example.com" />
      {showCc
        ? <RecipientInput label="Cc" value={cc} onChange={setCc} contacts={contacts} placeholder="Add people to copy" />
        : <button type="button" className="cm-linkbtn cm-addcc" onClick={() => setShowCc(true)}>+ Add Cc</button>}
      <div className="cm-templates" aria-label="Quick templates">
        <span className="cm-templates-label">Templates</span>
        {TEMPLATES.map((t) => (
          <button key={t.id} type="button" className="cm-template" onClick={() => applyTemplate(t)}>{t.label}</button>
        ))}
      </div>
      <div className="cm-ai">
        <input className="cm-ai-in" value={brief} onChange={(e) => setBrief(e.target.value)}
          placeholder="Keywords for an AI draft — e.g. absent 3 days, parent meeting friday 10am, polite"
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); draft(); } }} />
        <select className="cm-tone" value={tone} onChange={(e) => setTone(e.target.value)} aria-label="Tone" title="Tone">
          {TONES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <button className="cm-ai-btn" onClick={draft} disabled={drafting || !brief.trim()}>{drafting ? "Drafting…" : "✦ Draft with AI"}</button>
      </div>
      <label className="cm-f">Subject<input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" /></label>
      <label className="cm-f">Message<textarea value={bodyText} onChange={(e) => setBodyText(e.target.value)} rows={9} placeholder="Write your email… (your signature is added automatically)" /></label>
      <AttachmentPicker files={files} onChange={setFiles} />
      <div className="cm-muted small cm-hint">Sends from your mailbox with your signature appended.</div>
      {err && <div className="cm-note err small">{err}</div>}
      {flash && <div className="cm-flash">{flash}</div>}
      {!confirming ? (
        <button className="cm-send" onClick={() => setConfirming(true)} disabled={!canSend || sending}>{sending ? "Sending…" : "Send email →"}</button>
      ) : (
        <div className="cm-confirm-row">
          <span>Send to <b>{to.join(", ")}</b>{cc.length ? <> (cc {cc.join(", ")})</> : null}{files.length ? <> with {files.length} attachment{files.length === 1 ? "" : "s"}</> : null}?</span>
          <div className="cm-confirm-btns">
            <button className="cm-secondary" onClick={() => setConfirming(false)}>Cancel</button>
            <button className="cm-send" onClick={doSend}>Yes, send</button>
          </div>
        </div>
      )}
    </div>
  );
}

const CSS = MAIL_PARTS_CSS + `
.cm-reply-extras{display:flex;flex-direction:column;gap:10px;margin-top:10px;align-items:flex-start}
.cm-reply-extras .mp-field{width:100%}
.cm-ai-reply{margin-bottom:10px}
.cm-modes{display:inline-flex;gap:2px;background:var(--panel-2);border:1px solid var(--line);border-radius:10px;padding:3px;margin-bottom:14px}
.cm-mode{font-family:var(--sans);font-size:12.5px;font-weight:600;color:var(--dim);background:transparent;border:none;border-radius:7px;padding:7px 14px;cursor:pointer}
.cm-mode.on{color:#fff;background:var(--accent)}
.cm-compose{display:flex;flex-direction:column;gap:12px}
.cm-addcc{align-self:flex-start;font-size:12.5px}
.cm-f{display:flex;flex-direction:column;gap:6px;font-family:var(--mono);font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--dim)}
.cm-f-hint{text-transform:none;letter-spacing:0;color:var(--faint);font-size:10px}
.cm-f input,.cm-f textarea{font-family:var(--sans);font-size:14px;text-transform:none;letter-spacing:0;color:var(--ink);background:var(--panel);border:1px solid var(--line-2);border-radius:10px;padding:11px 12px;outline:none;resize:vertical}
.cm-f input:focus,.cm-f textarea:focus{border-color:var(--accent)}
.cm-ai{display:flex;gap:8px;align-items:stretch;background:var(--accent-soft);border:1px dashed var(--accent);border-radius:11px;padding:8px}
.cm-ai-in{flex:1;min-width:0;font-family:var(--sans);font-size:13px;color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:9px 11px;outline:none}
.cm-ai-in:focus{border-color:var(--accent)}
.cm-ai-btn{flex:none;font-family:var(--sans);font-size:12.5px;font-weight:700;border:none;border-radius:8px;padding:9px 14px;background:var(--accent);color:#fff;cursor:pointer}
.cm-templates{display:flex;gap:7px;align-items:center;flex-wrap:wrap}
.cm-templates-label{font-size:10.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--dim)}
.cm-template{font-family:var(--sans);font-size:12px;font-weight:600;color:var(--heading);background:var(--gold-soft);border:1px solid var(--line-2);border-radius:999px;padding:6px 12px;cursor:pointer;transition:.14s}
.cm-template:hover{border-color:var(--accent2);background:var(--gold-soft)}
.cm-tone{flex:none;max-width:170px;font-family:var(--sans);font-size:12.5px;color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:9px 8px;outline:none}
.cm-tone:focus{border-color:var(--accent)}
@media(max-width:640px){.cm-ai{flex-wrap:wrap}.cm-tone{max-width:none;flex:1}}
.cm-ai-btn:disabled{opacity:.5;cursor:default}
.cm-confirm-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:var(--accent-soft);border:1px solid var(--accent);border-radius:10px;padding:11px 13px;font-size:13.5px}
.cm-confirm-btns{display:flex;gap:8px;margin-left:auto}
.cm-root .prof-panel-h{align-items:center}
.cm-addr{font-family:var(--mono);font-size:11px;color:var(--dim);background:var(--panel-2);border:1px solid var(--line);border-radius:20px;padding:3px 10px}
.cm-h-spacer{flex:1}
.cm-refresh{flex:none;width:32px;height:32px;border-radius:8px;border:1px solid var(--line-2);background:var(--panel);color:var(--ink);font-size:15px;cursor:pointer}
.cm-refresh:hover{border-color:var(--accent);color:var(--accent)}
.cm-banner{font-size:13px;font-family:var(--mono);color:var(--dim);background:var(--panel-2);border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin-bottom:14px}
.cm-banner.done{color:var(--green);border-color:color-mix(in srgb,var(--green) 40%,transparent);background:color-mix(in srgb,var(--green) 8%,transparent)}
.cm-flash{font-size:13px;color:var(--green);background:color-mix(in srgb,var(--green) 10%,transparent);border:1px solid color-mix(in srgb,var(--green) 40%,transparent);border-radius:10px;padding:9px 12px;margin-bottom:12px}
.cm-note{font-size:13px;color:var(--ink-soft);border-radius:11px;padding:12px 14px;margin-bottom:14px;line-height:1.5}
.cm-note.setup{background:var(--accent-soft);border:1px solid var(--accent)}
.cm-note.setup code{font-family:var(--mono);font-size:12px;background:var(--panel);padding:1px 5px;border-radius:4px}
.cm-note.err{background:color-mix(in srgb,var(--red) 8%,transparent);border:1px solid color-mix(in srgb,var(--red) 40%,transparent);color:var(--red)}
.cm-note.small{font-size:12px;padding:8px 10px;margin:8px 0 0}
.cm-linkbtn{background:none;border:none;color:var(--accent);font-weight:600;cursor:pointer;padding:0}
.cm-grid{display:grid;grid-template-columns:minmax(220px,300px) 1fr;gap:16px;align-items:start}
.cm-grid.nolist{grid-template-columns:1fr}
@media(max-width:820px){.cm-grid{grid-template-columns:1fr}}
.cm-list{display:flex;flex-direction:column;gap:7px;max-height:520px;overflow:auto}
.cm-row{display:flex;gap:9px;align-items:flex-start;text-align:left;background:var(--panel-2);border:1px solid var(--line);border-radius:11px;padding:10px 11px;cursor:pointer;transition:.14s;color:var(--ink)}
.cm-row:hover{border-color:var(--accent)}
.cm-row.on{border-color:var(--accent);background:var(--accent-soft)}
.cm-row.done{opacity:.62}
.cm-dot{flex:none;width:20px;height:20px;border-radius:10px;border:1.5px solid var(--line-2);background:var(--panel);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;color:#fff;margin-top:1px;cursor:pointer;transition:.14s}
.cm-dot:hover:not(:disabled){border-color:var(--accent)}
.cm-dot:disabled{opacity:.55;cursor:default}
.cm-dot.done{background:var(--green);border-color:var(--green)}
.cm-row-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;background:none;border:none;padding:0;font:inherit;color:inherit;text-align:left;cursor:pointer}
.cm-row-subj{font-size:13px;font-weight:600;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cm-row-meta{display:flex;align-items:center;gap:7px;font-family:var(--mono);font-size:10.5px;color:var(--dim)}
.cm-row-time{margin-left:auto}
.cm-clip{font-size:10px}
.cm-detail{min-width:0;background:var(--panel-2);border:1px solid var(--line);border-radius:13px;padding:16px}
.cm-d-subj{font-family:var(--serif);font-size:18px;font-weight:800;line-height:1.25;margin-bottom:6px}
.cm-d-from{display:flex;align-items:center;gap:9px;flex-wrap:wrap;font-size:12px;color:var(--dim)}
.cm-d-from b{color:var(--ink);font-size:12.5px}
.cm-d-time{font-family:var(--mono)}
.cm-tag{font-family:var(--mono);font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;border-radius:20px;padding:2px 8px}
.cm-tag.done{color:var(--green);border:1px solid color-mix(in srgb,var(--green) 45%,transparent)}
.cm-tag.pending{color:var(--gold);border:1px solid rgba(226,171,65,.4)}
.cm-body{margin:12px 0;padding:12px;background:var(--panel);border:1px solid var(--line);border-radius:10px;max-height:280px;overflow:auto}
.cm-body-text{margin:0;font-family:var(--sans);font-size:13.5px;line-height:1.55;color:var(--ink-soft);white-space:pre-wrap;word-break:break-word}
.cm-muted{color:var(--dim);font-size:13px}
.cm-muted.small{font-size:11.5px}
.cm-reply{margin-top:14px;border-top:1px solid var(--line);padding-top:14px}
.cm-reply-to{font-size:12.5px;color:var(--ink-soft);margin-bottom:8px}
.cm-reply-to b{color:var(--ink)}
.cm-reply-in{width:100%;box-sizing:border-box;font-family:var(--sans);font-size:14px;line-height:1.5;color:var(--ink);background:var(--panel);border:1px solid var(--line-2);border-radius:10px;padding:11px 12px;outline:none;resize:vertical}
.cm-reply-in:focus{border-color:var(--accent)}
.cm-reply-actions{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:10px;flex-wrap:wrap}
.cm-secondary{flex:none;font-family:var(--sans);font-size:13px;font-weight:600;border:1px solid var(--line-2);border-radius:10px;padding:9px 14px;background:var(--panel);color:var(--ink);cursor:pointer;transition:.15s}
.cm-secondary:hover:not(:disabled){border-color:var(--accent);color:var(--accent)}
.cm-secondary:disabled{opacity:.5;cursor:default}
.cm-send{flex:none;font-family:var(--sans);font-size:13.5px;font-weight:700;border:none;border-radius:10px;padding:10px 18px;background:var(--accent);color:#fff;cursor:pointer;transition:.15s}
.cm-send:hover:not(:disabled){filter:brightness(1.07)}
.cm-send:disabled{opacity:.5;cursor:default}
.cm-hint{margin-top:8px}
.cm-history{margin-top:18px;border-top:1px solid var(--line);padding-top:14px}
.cm-hist-toggle{display:flex;align-items:center;gap:8px;width:100%;text-align:left;background:none;border:none;cursor:pointer;font-family:var(--sans);font-size:13.5px;font-weight:700;color:var(--ink);padding:0}
.cm-hist-toggle:hover{color:var(--accent)}
.cm-hist-caret{font-size:11px;color:var(--dim)}
.cm-hist-badge{font-family:var(--mono);font-size:10.5px;font-weight:600;color:var(--dim);background:var(--panel-2);border:1px solid var(--line);border-radius:20px;padding:1px 8px}
.cm-hist-body{margin-top:12px}
.cm-hist-list{display:flex;flex-direction:column;gap:6px;max-height:340px;overflow:auto}
.cm-hist-row{display:flex;gap:9px;align-items:center;text-align:left;background:var(--panel-2);border:1px solid var(--line);border-radius:10px;padding:9px 11px;cursor:pointer;transition:.14s;color:var(--ink)}
.cm-hist-row:hover{border-color:var(--accent)}
.cm-hist-row.on{border-color:var(--accent);background:var(--accent-soft)}
.cm-hist-check{flex:none;width:18px;height:18px;border-radius:10px;background:var(--green);border:1.5px solid var(--green);color:#fff;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center}
.cm-hist-main{flex:1;min-width:0;display:flex;align-items:center;gap:10px}
.cm-hist-subj{flex:1;min-width:0;font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cm-hist-date{flex:none;font-family:var(--mono);font-size:10.5px;color:var(--dim)}
`;
