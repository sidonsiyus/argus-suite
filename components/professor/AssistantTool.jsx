"use client";

/*
 * AssistantTool — AI assistant tab for the Instructor Console (2026-12-17).
 * Reuses the existing JARVIS brain (app/api/professor/assistant +
 * lib/jarvis-agent tool-calling): answers are grounded in real console
 * data (attendance, schedule, checklist, coordinator mail) read through
 * tools under RLS. Mutations (marking, emailing, schedule edits) always
 * ask for confirmation first. Chat history lives for the session only.
 */
import { useRef, useState } from "react";
import { runJarvis } from "@/lib/jarvis-agent";

const SUGGESTIONS = [
  "Who is below 75% attendance?",
  "Summarise today's absentees",
  "What's on my schedule today?",
  "Draft a notice: parent meeting this Friday at 10am in Room 805",
  "Which students have the lowest attendance this semester?",
];

export default function AssistantTool() {
  const [log, setLog] = useState([]); // {role:"user"|"assistant"|"note", text}
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const historyRef = useRef([]);
  const endRef = useRef(null);

  async function ask(text) {
    const q = String(text || "").trim();
    if (!q || busy) return;
    setInput("");
    setBusy(true);
    setLog((l) => [...l, { role: "user", text: q }]);
    setStatus("Thinking…");
    try {
      const { reply, history } = await runJarvis({
        userText: q,
        history: historyRef.current,
        settings: {}, // nothing auto: every mutation confirms
        confirm: async (action) =>
          window.confirm(`Assistant wants to:\n\n${action.description}\n\nProceed?`),
        onEvent: (ev) => {
          if (ev.type === "tool") setStatus(`Checking ${ev.name.replace(/_/g, " ")}…`);
          if (ev.type === "declined") {
            setLog((l) => [...l, { role: "note", text: "Action declined — nothing was changed." }]);
          }
        },
      });
      historyRef.current = history;
      setLog((l) => [...l, { role: "assistant", text: reply || "(no reply)" }]);
    } catch (e) {
      const msg = String(e?.message || e || "");
      setLog((l) => [...l, {
        role: "note",
        text: msg.includes("assistant_unconfigured") || msg.includes("503")
          ? "AI assistant is not configured on the server yet (OPENROUTER_API_KEY). Manual tools still work."
          : `Assistant error: ${msg || "request failed"}. Nothing was changed.`,
      }]);
    } finally {
      setBusy(false);
      setStatus("");
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    }
  }

  return (
    <div className="as-wrap">
      <div className="as-head">
        <h2 className="as-title">AI Assistant</h2>
        <p className="as-dim">
          Ask about attendance, schedule, tasks or coordinator mail — answers come from
          your real console data. Anything that changes data or sends email asks first.
        </p>
      </div>

      <div className="as-chips">
        {SUGGESTIONS.map((s) => (
          <button key={s} className="as-chip" disabled={busy} onClick={() => ask(s)}>{s}</button>
        ))}
      </div>

      <div className="as-log">
        {!log.length && (
          <p className="as-dim">Try a suggestion above, or type your own question below.
            If the data isn't recorded in the console yet, the assistant will say so
            rather than guess.</p>
        )}
        {log.map((m, i) => (
          <div key={i} className={"as-msg " + m.role}>
            <span className="as-who">{m.role === "user" ? "You" : m.role === "assistant" ? "Assistant" : "Note"}</span>
            <p>{m.text}</p>
          </div>
        ))}
        {busy && <p className="as-dim">{status || "Thinking…"}</p>}
        <div ref={endRef} />
      </div>

      <form className="as-form" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
        <input className="as-input" value={input} disabled={busy}
          placeholder="Ask anything — e.g. who was absent yesterday?"
          onChange={(e) => setInput(e.target.value)} />
        <button className="as-btn" disabled={busy || !input.trim()}>
          {busy ? "Working…" : "Ask"}
        </button>
        {log.length > 0 && (
          <button type="button" className="as-btn ghost" disabled={busy}
            onClick={() => { setLog([]); historyRef.current = []; }}>
            Clear chat
          </button>
        )}
      </form>
      <style>{CSS}</style>
    </div>
  );
}

const CSS = `
.as-wrap{font-family:Inter,system-ui,sans-serif;color:var(--ink);max-width:860px}
.as-title{font-family:Newsreader,Georgia,serif;font-size:22px;margin:0;color:var(--heading)}
.as-dim{color:var(--dim);font-size:12.5px;margin:4px 0}
.as-chips{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 12px}
.as-chip{border:1px solid var(--line);background:var(--panel-2);color:var(--ink-soft);border-radius:999px;
  padding:6px 12px;font-size:12.5px;cursor:pointer;font-family:inherit}
.as-chip:hover{border-color:var(--accent2)}
.as-chip:disabled{opacity:.55;cursor:default}
.as-log{background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--accent2);border-radius:10px;
  padding:14px;min-height:260px;max-height:55vh;overflow-y:auto;margin-bottom:12px}
.as-msg{margin-bottom:12px;max-width:92%}
.as-msg.user{margin-left:auto;text-align:right}
.as-who{font-size:10.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--accent-ink)}
.as-msg p{margin:3px 0 0;font-size:13.5px;line-height:1.55;white-space:pre-wrap;
  background:var(--panel-2);border:1px solid var(--bg-2);border-radius:10px;padding:9px 12px;text-align:left}
.as-msg.user p{background:var(--bar-bg);color:var(--bar-ink);border-color:var(--bar-bg)}
.as-msg.note p{background:var(--gold-soft);border-color:var(--line-2);color:var(--gold-ink)}
.as-form{display:flex;gap:8px;flex-wrap:wrap}
.as-input{flex:1;min-width:220px;border:1px solid var(--line);border-radius:8px;padding:10px 12px;
  font-size:13.5px;background:var(--panel);font-family:inherit}
.as-btn{background:var(--primary-bg);color:var(--primary-ink);font-weight:600;border:none;border-bottom:2px solid var(--accent2);
  padding:10px 18px;border-radius:8px;cursor:pointer;font-size:13px;font-family:inherit}
.as-btn.ghost{background:transparent;color:var(--accent-ink);border:1px solid var(--line-2)}
.as-btn:disabled{opacity:.55;cursor:default}
`;
