"use client";

/*
 * TasksTool — to-do list for the Instructor Console (2026-12-17).
 * Add/edit/complete/delete, due date (= tasks.day, so Calendar feed works),
 * priority + category, grouped Overdue / Today / Upcoming / Completed.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  listAllTasks, saveTask, setDone, deleteTask,
  TASK_PRIORITIES, TASK_CATEGORIES,
} from "@/lib/tasks";
import { dayKey } from "@/lib/professor";

const BLANK = { id: null, title: "", day: "", priority: "normal", category: "Teaching", notes: "", deadline: "", link: "" };
const PRI_LABEL = { high: "High", normal: "Normal", low: "Low" };

function fmtDay(iso) {
  if (!iso) return "—";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

export default function TasksTool() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const today = dayKey();

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setTasks(await listAllTasks()); }
    catch (e) { setError(e?.message || "Could not load tasks."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const groups = useMemo(() => {
    const g = { overdue: [], today: [], upcoming: [], done: [] };
    for (const t of tasks) {
      if (t.done) g.done.push(t);
      else if (t.day < today) g.overdue.push(t);
      else if (t.day === today) g.today.push(t);
      else g.upcoming.push(t);
    }
    const pri = { high: 0, normal: 1, low: 2 };
    for (const k of Object.keys(g))
      g[k].sort((a, b) => a.day.localeCompare(b.day) || (pri[a.priority] ?? 1) - (pri[b.priority] ?? 1));
    return g;
  }, [tasks, today]);

  async function submit(e) {
    e.preventDefault();
    if (!form.title.trim()) { setError("Task title is required."); return; }
    setSaving(true); setError(""); setMsg("");
    try {
      await saveTask({ ...form, day: form.day || today });
      setForm(null); setMsg("Task saved."); await load();
    } catch (err) { setError(err?.message || "Could not save task."); }
    finally { setSaving(false); }
  }

  async function toggle(t) {
    try { await setDone(t.id, !t.done); await load(); }
    catch (e) { setError(e?.message || "Could not update task."); }
  }

  async function remove(t) {
    if (!window.confirm(`Delete task "${t.title}"?`)) return;
    try { await deleteTask(t.id); setMsg("Task deleted."); await load(); }
    catch (e) { setError(e?.message || "Could not delete task."); }
  }

  const row = (t) => (
    <li key={t.id} className={"tk-row" + (t.done ? " done" : "")}>
      <input type="checkbox" checked={!!t.done} onChange={() => toggle(t)} aria-label="Mark done" />
      <span className="tk-main">
        <span className="tk-title">
          {t.link ? <a href={t.link} target="_blank" rel="noopener">{t.title}</a> : t.title}
          {t.kind === "fixed" && <span className="tk-tag">daily</span>}
        </span>
        <span className="tk-meta">
          {fmtDay(t.day)}{t.deadline ? ` · ${t.deadline}` : ""}
          {t.category ? ` · ${t.category}` : ""}
          {t.notes ? ` · ${t.notes}` : ""}
        </span>
      </span>
      <span className={"tk-pri " + (t.priority || "normal")}>{PRI_LABEL[t.priority] || "Normal"}</span>
      {t.kind !== "fixed" && (
        <>
          <button className="erp-btn sm" onClick={() => setForm({ ...BLANK, ...t, day: t.day || today })}>Edit</button>
          <button className="erp-btn sm" onClick={() => remove(t)}>Delete</button>
        </>
      )}
    </li>
  );

  const section = (label, list, cls = "") => list.length > 0 && (
    <section className="tk-group">
      <h3 className={cls}>{label} <span>({list.length})</span></h3>
      <ul className="tk-list">{list.map(row)}</ul>
    </section>
  );

  return (
    <div className="tk-wrap">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="tk-head">
        <div>
          <h2 className="tk-title-h">Tasks</h2>
          <p className="tk-dim">To-dos with due dates — dated tasks also appear on the Calendar.</p>
        </div>
        <button className="erp-btn submit" onClick={() => setForm({ ...BLANK, day: today })}>+ Add task</button>
      </div>

      {error && <p className="tk-err">{error}</p>}
      {msg && <p className="tk-msg">{msg}</p>}
      {loading && <p className="tk-dim">Loading tasks…</p>}

      {!loading && (
        <>
          <div className="tk-summary">
            <span>Overdue <b className={groups.overdue.length ? "bad" : ""}>{groups.overdue.length}</b></span>
            <span>Today <b>{groups.today.length}</b></span>
            <span>Upcoming <b>{groups.upcoming.length}</b></span>
            <span>Completed <b>{groups.done.length}</b></span>
          </div>

          {form && (
            <form className="tk-form" onSubmit={submit}>
              <h3>{form.id ? "Edit task" : "New task"}</h3>
              <label>Title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required autoFocus /></label>
              <div className="tk-grid">
                <label>Due date<input type="date" value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} /></label>
                <label>Priority
                  <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                    {TASK_PRIORITIES.map((p) => <option key={p} value={p}>{PRI_LABEL[p]}</option>)}
                  </select>
                </label>
                <label>Category
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {TASK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <label>Time / deadline<input value={form.deadline || ""} placeholder="e.g. before 3:00 PM" onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></label>
              </div>
              <label>Notes<textarea rows={2} value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
              <label>Link (optional)<input value={form.link || ""} placeholder="https://…" onChange={(e) => setForm({ ...form, link: e.target.value })} /></label>
              <div className="tk-actions">
                <button type="submit" className="erp-btn submit" disabled={saving}>{saving ? "Saving…" : "Save task"}</button>
                <button type="button" className="erp-btn" onClick={() => setForm(null)}>Cancel</button>
              </div>
            </form>
          )}

          {section("Overdue", groups.overdue, "bad")}
          {section("Today", groups.today)}
          {section("Upcoming", groups.upcoming)}
          {!groups.overdue.length && !groups.today.length && !groups.upcoming.length && (
            <p className="tk-dim">No open tasks. Add one above.</p>
          )}
          {groups.done.length > 0 && (
            <>
              <button className="erp-btn sm" onClick={() => setShowDone(!showDone)}>
                {showDone ? "Hide" : "Show"} completed ({groups.done.length})
              </button>
              {showDone && section("Completed", groups.done)}
            </>
          )}
        </>
      )}
    </div>
  );
}

const CSS = `
.tk-wrap{color:var(--ink)}
.tk-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.tk-title-h{font-family:Newsreader,Georgia,serif;font-size:22px;margin:0;color:var(--heading)}
.tk-dim{color:var(--dim);font-size:12.5px;margin:4px 0}
.tk-err{color:var(--red);font-size:13px}.tk-msg{color:var(--green);font-size:13px}
.tk-summary{display:flex;gap:18px;flex-wrap:wrap;background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--accent2);border-radius:8px;padding:10px 14px;font-size:12.5px;margin-bottom:14px}
.tk-summary .bad{color:var(--red)}
.tk-group{margin-bottom:16px}
.tk-group h3{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--accent-ink);margin:0 0 8px}
.tk-group h3.bad{color:var(--red)}
.tk-group h3 span{color:var(--faint)}
.tk-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.tk-row{display:flex;align-items:center;gap:10px;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:9px 12px;flex-wrap:wrap}
.tk-row.done{opacity:.55}
.tk-row.done .tk-title{text-decoration:line-through}
.tk-main{flex:1;min-width:180px;display:flex;flex-direction:column}
.tk-title{font-size:13.5px;font-weight:600;color:var(--ink)}
.tk-title a{color:var(--accent-ink)}
.tk-tag{font-size:10px;border:1px solid var(--line-2);border-radius:99px;padding:1px 7px;margin-left:8px;color:var(--dim);font-weight:600}
.tk-meta{font-size:11.5px;color:var(--dim)}
.tk-pri{font-size:10.5px;font-weight:700;border-radius:99px;padding:3px 9px;border:1px solid var(--line);color:var(--dim)}
.tk-pri.high{background:var(--primary-bg);color:var(--primary-ink);border-color:var(--accent-ink)}
.tk-pri.low{opacity:.7}
.tk-form{background:var(--panel);border:1px solid var(--line);border-top:3px solid var(--accent2);border-radius:10px;padding:16px;margin-bottom:16px;display:flex;flex-direction:column;gap:10px}
.tk-form h3{margin:0;font-family:Newsreader,Georgia,serif;color:var(--heading)}
.tk-form label{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600;color:var(--ink-soft)}
.tk-form input,.tk-form select,.tk-form textarea{font:inherit;font-size:13.5px;padding:8px 10px;border:1px solid var(--line-2);border-radius:7px;background:var(--panel-2);color:var(--ink)}
.tk-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.tk-actions{display:flex;gap:8px}
`;
