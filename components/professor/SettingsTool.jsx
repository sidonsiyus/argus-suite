"use client";

/*
 * SettingsTool — Instructor Console settings (2026-12-17).
 * Class/semester config (console_settings), Google Sheet writer connection
 * (localStorage argus_writer_url/secret via lib/attendance-sheets),
 * email signature, account info, data backup export.
 */
import { useCallback, useEffect, useState } from "react";
import { getConsoleSettings, saveConsoleSetting, DEFAULT_CLASS_CONFIG } from "@/lib/console-settings";
import { getWriter, setWriter, writerConnected, LIVE_WORKER } from "@/lib/attendance-sheets";
import { SIGNATURE_TEXT } from "@/lib/mail-signature";
import { getRoster } from "@/lib/attendance";
import { downloadBlob } from "@/lib/attendance-export";

export default function SettingsTool({ session }) {
  const [cfg, setCfg] = useState({ ...DEFAULT_CLASS_CONFIG });
  const [signature, setSignature] = useState("");
  const [writer, setWriterState] = useState({ url: "", secret: "" });
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const s = await getConsoleSettings();
      setCfg(s.class_config); setSignature(s.signature || "");
    } catch (e) { setError(e?.message || "Could not load settings."); }
    const w = getWriter();
    setWriterState({ url: w.url || "", secret: w.secret || "" });
    setConnected(writerConnected());
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function run(label, fn) {
    setBusy(label); setMsg(""); setError("");
    try { await fn(); setMsg("Saved."); }
    catch (e) { setError(e?.message || "Save failed."); }
    finally { setBusy(""); }
  }

  async function backup() {
    setBusy("backup"); setMsg(""); setError("");
    try {
      const roster = await getRoster().catch(() => []);
      const payload = {
        exportedAt: new Date().toISOString(),
        classConfig: cfg,
        roster: (roster || []).map((s) => ({
          sno: s.sno, reg_no: s.reg_no, full_name: s.full_name,
          phone: s.phone || "", email: s.email || "", is_active: s.is_active,
        })),
      };
      downloadBlob("console-backup.json", new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
      setMsg("Backup downloaded.");
    } catch (e) { setError(e?.message || "Backup failed."); }
    finally { setBusy(""); }
  }

  const field = (label, key) => (
    <label key={key}>{label}
      <input value={cfg[key] || ""} onChange={(e) => setCfg({ ...cfg, [key]: e.target.value })} />
    </label>
  );

  return (
    <div className="st-wrap">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <h2 className="st-title">Settings</h2>
      <p className="st-dim">Class configuration, sheet connection, signature and account.</p>
      {error && <p className="st-err">{error}</p>}
      {msg && <p className="st-msg">{msg}</p>}
      {loading && <p className="st-dim">Loading settings…</p>}

      {!loading && (
        <>
          <section className="st-panel">
            <h3>Class &amp; semester</h3>
            <div className="st-grid">
              {field("Programme", "programme")}
              {field("Class", "classLabel")}
              {field("Semester", "semester")}
              {field("Term", "term")}
              {field("Academic year", "academicYear")}
              {field("Class in-charge", "classIncharge")}
              {field("Cohort code", "cohortCode")}
            </div>
            <button className="erp-btn submit" disabled={busy === "cfg"}
              onClick={() => run("cfg", () => saveConsoleSetting("class_config", cfg))}>
              {busy === "cfg" ? "Saving…" : "Save class config"}
            </button>
          </section>

          <section className="st-panel">
            <h3>Google Sheet writer</h3>
            <p className="st-dim">
              Status: {connected
                ? <b className="st-ok">Connected</b>
                : <b className="st-bad">Not connected — attendance submit will not push to the sheet</b>}
              <br />Stored only in this browser (localStorage), never on the server.
              Re-enter after clearing browser data.
            </p>
            <div className="st-grid">
              <label>Writer URL
                <input value={writer.url} placeholder={LIVE_WORKER}
                  onChange={(e) => setWriterState({ ...writer, url: e.target.value })} />
              </label>
              <label>Writer secret
                <input type="password" value={writer.secret} placeholder="••••••••" autoComplete="off"
                  onChange={(e) => setWriterState({ ...writer, secret: e.target.value })} />
              </label>
            </div>
            <div className="st-actions">
              <button className="erp-btn submit" onClick={() => {
                setWriter(writer.url || LIVE_WORKER, writer.secret);
                setConnected(writerConnected()); setMsg("Writer connection saved in this browser."); setError("");
              }}>Save writer connection</button>
              <button className="erp-btn" onClick={() => {
                setWriter(LIVE_WORKER, ""); setWriterState({ url: LIVE_WORKER, secret: "" });
                setConnected(false); setMsg("Writer secret cleared from this browser.");
              }}>Clear secret</button>
            </div>
          </section>

          <section className="st-panel">
            <h3>Email signature</h3>
            <p className="st-dim">Current signature appended to console mail (HTML version includes logo/socials):</p>
            <pre className="st-sig">{SIGNATURE_TEXT}</pre>
            <label className="st-full">Signature override (plain text, optional — stored for future mail templates)
              <textarea rows={4} value={signature} placeholder="Leave blank to use the signature above"
                onChange={(e) => setSignature(e.target.value)} />
            </label>
            <button className="erp-btn submit" disabled={busy === "sig"}
              onClick={() => run("sig", () => saveConsoleSetting("signature", { text: signature }))}>
              {busy === "sig" ? "Saving…" : "Save signature override"}
            </button>
          </section>

          <section className="st-panel">
            <h3>Account</h3>
            <div className="st-kv">
              <span>Instructor</span><b>{cfg.classIncharge}</b>
              <span>Login email</span><b>{session?.user?.email || "—"}</b>
              <span>Role</span><b>Faculty / Admin</b>
              <span>Class</span><b>{cfg.programme} {cfg.classLabel} · {cfg.semester} · AY {cfg.academicYear}</b>
            </div>
          </section>

          <section className="st-panel">
            <h3>Data backup</h3>
            <p className="st-dim">Download class config + roster as JSON. Attendance/marks exports live in Reports Centre.</p>
            <button className="erp-btn" disabled={busy === "backup"} onClick={backup}>
              {busy === "backup" ? "Preparing…" : "Download backup JSON"}
            </button>
          </section>
        </>
      )}
    </div>
  );
}

const CSS = `
.st-wrap{color:var(--ink)}
.st-title{font-family:Newsreader,Georgia,serif;font-size:22px;margin:0;color:var(--heading)}
.st-dim{color:var(--dim);font-size:12.5px;margin:4px 0 12px;line-height:1.55}
.st-err{color:var(--red);font-size:13px}.st-msg{color:var(--green);font-size:13px}
.st-ok{color:var(--green)}.st-bad{color:var(--red)}
.st-panel{background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--accent2);border-radius:10px;padding:16px;margin-bottom:14px}
.st-panel h3{margin:0 0 12px;font-family:Newsreader,Georgia,serif;font-size:17px;color:var(--heading)}
.st-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:12px}
.st-panel label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600;color:var(--ink-soft)}
.st-panel input,.st-panel textarea{font:inherit;font-size:13.5px;padding:8px 10px;border:1px solid var(--line-2);border-radius:7px;background:var(--panel-2);color:var(--ink)}
.st-full{margin-bottom:12px}
.st-actions{display:flex;gap:8px;flex-wrap:wrap}
.st-sig{background:var(--panel-2);border:1px solid var(--line);border-radius:8px;padding:12px;font-size:12.5px;white-space:pre-wrap;margin:0 0 12px}
.st-kv{display:grid;grid-template-columns:140px 1fr;gap:7px 14px;font-size:13.5px}
.st-kv span{color:var(--dim)}
`;
