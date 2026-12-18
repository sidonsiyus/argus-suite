"use client";

/*
 * Instructor login modal, opened from the public homepage. On success the
 * homepage's auth listener swaps the page into the Professor Dashboard, so
 * there is no separate login route — same site, same URL.
 */
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { supabaseConfigured } from "@/lib/supabase";

export default function InstructorLogin({ open, onClose }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) return;
    function onKey(e) { if (e.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function submit(e) {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      const res = await fetch("/api/professor/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.tokenHash) throw new Error(data.error || "Sign-in failed.");
      const { error } = await supabase.auth.verifyOtp({ token_hash: data.tokenHash, type: "magiclink" });
      if (error) throw error;
      onClose(); // session change is picked up by the homepage listener
    } catch (e2) {
      setErr(e2?.message || "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ilog-ovl" onClick={onClose}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="ilog" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Instructor login">
        <div className="ilog-eyebrow">Instructor access</div>
        <h2>Sign in</h2>
        {!supabaseConfigured ? (
          <p className="ilog-note">Supabase keys aren't set yet — add them to <code>.env.local</code> to enable login.</p>
        ) : (
          <form onSubmit={submit}>
            <label className="ilog-label">Username
              <input className="ilog-input" type="text" inputMode="numeric" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required autoFocus />
            </label>
            <label className="ilog-label">Password
              <input className="ilog-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
            </label>
            {err && <div className="ilog-err">{err}</div>}
            <div className="ilog-cta">
              <button type="button" className="ilog-btn ghost" onClick={onClose}>Cancel</button>
              <button type="submit" className="ilog-btn primary" disabled={busy}>{busy ? "Signing in…" : "Sign in →"}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

const CSS = `
.ilog-ovl{position:fixed;inset:0;z-index:200;background:rgba(5,6,15,.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:20px}
.ilog{width:100%;max-width:380px;background:#070a18;border:1px solid #1b2a4a;border-top:3px solid #00f0ff;border-radius:6px;padding:26px;color:#e8fbff;font-family:var(--sans);color-scheme:dark}
.ilog-eyebrow{font-family:var(--mono);font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:#ff2a6d}
.ilog h2{font-family:var(--serif);font-size:24px;font-weight:800;margin:6px 0 18px}
.ilog-note{font-size:13px;color:#7d8fb3;line-height:1.5}
.ilog-label{display:flex;flex-direction:column;gap:6px;font-family:var(--mono);font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:#7d8fb3;margin-bottom:14px}
.ilog-input{font-family:var(--sans);font-size:14px;color:#e8fbff;background:#0a0f22;border:1px solid #2a3f6e;border-radius:5px;padding:10px 12px;outline:none}
.ilog-input:focus{border-color:#00f0ff}
.ilog-err{font-family:var(--mono);font-size:12px;color:#ff2a6d;margin-bottom:12px}
.ilog-cta{display:flex;gap:10px;justify-content:flex-end;margin-top:4px}
.ilog-btn{font-family:var(--sans);font-size:13px;font-weight:600;border-radius:6px;padding:9px 16px;cursor:pointer;border:1px solid #2a3f6e;background:transparent;color:#e8fbff;transition:.15s}
.ilog-btn.primary{background:#00f0ff;border-color:#00f0ff;border-bottom:2px solid #ff2a6d;color:#000;font-weight:800;letter-spacing:.04em;text-transform:uppercase}
.ilog-btn.primary:disabled{opacity:.6;cursor:default}
.ilog-btn.ghost:hover{border-color:#00f0ff;color:#00f0ff}
`;
