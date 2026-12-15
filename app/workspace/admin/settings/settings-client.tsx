"use client";
// Admin settings: general + booking rules (cw_settings), availability
// overrides, blocked periods, and service categories CRUD/reorder.
// Direct table writes — admin RLS grants full access; every change reports
// success/failure inline and refreshes server data.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { fmtDateIST, fmtDateTimeIST, istWallToUtc } from "@/lib/workspace/format";
import {
  Card, EmptyState,
  btnDanger, btnPrimary, btnSecondary, btnSmall, inputCls, labelCls,
} from "@/components/workspace/ui";
import {
  FeedbackBanner, datetimeLocalToUtcISO, errMsg, rowCls, tableCls, tableWrapCls, tdCls, thCls, theadCls,
  utcToDatetimeLocalIST, type Feedback,
} from "../shared";

function useRun() {
  const router = useRouter();
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [busy, setBusy] = useState(false);
  async function run(fn: (supabase: any) => Promise<{ error: any }>, okMsg: string): Promise<boolean> {
    setBusy(true);
    setFeedback(null);
    try {
      const { error } = await fn(createClient());
      if (error) throw error;
      setFeedback({ kind: "ok", msg: okMsg });
      router.refresh();
      return true;
    } catch (e: any) {
      setFeedback({ kind: "err", msg: errMsg(e) });
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { feedback, setFeedback, busy, run };
}

const WEEKDAYS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" },
];

/* ---------------- General + booking rules ---------------- */

function GeneralSettings({ settings }: { settings: any }) {
  const { feedback, busy, run } = useRun();
  const [portalName, setPortalName] = useState(settings.portal_name ?? "Argus Workspace");
  const [contactEmail, setContactEmail] = useState(settings.contact_email ?? "");
  const [workingDays, setWorkingDays] = useState<number[]>(settings.working_days ?? [1, 2, 3, 4, 5]);
  const [workStart, setWorkStart] = useState((settings.work_start ?? "09:30:00").slice(0, 5));
  const [workEnd, setWorkEnd] = useState((settings.work_end ?? "17:00:00").slice(0, 5));
  const [durationsText, setDurationsText] = useState((settings.durations ?? [30, 60, 90]).join(", "));
  const [defaultDuration, setDefaultDuration] = useState(String(settings.default_duration ?? 60));
  const [slotInterval, setSlotInterval] = useState(String(settings.slot_interval_minutes ?? 30));
  const [maxPerDay, setMaxPerDay] = useState(String(settings.max_bookings_per_day ?? 4));
  const [minAdvance, setMinAdvance] = useState(String(settings.min_advance_hours ?? 12));
  const [cancelCutoff, setCancelCutoff] = useState(String(settings.cancel_cutoff_hours ?? 12));
  const [rescheduleCutoff, setRescheduleCutoff] = useState(String(settings.reschedule_cutoff_hours ?? 12));

  function toggleDay(day: number) {
    setWorkingDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()));
  }

  async function save() {
    const durations = durationsText
      .split(/[,\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (!durations.length) {
      window.alert("Add at least one session duration (minutes), e.g. 30, 60, 90.");
      return;
    }
    if (!workingDays.length) {
      window.alert("Select at least one working day.");
      return;
    }
    await run(
      (supabase) =>
        supabase
          .from("cw_settings")
          .update({
            portal_name: portalName.trim() || "Argus Workspace",
            contact_email: contactEmail.trim() || null,
            working_days: workingDays,
            work_start: `${workStart}:00`,
            work_end: `${workEnd}:00`,
            durations,
            default_duration: Number(defaultDuration),
            slot_interval_minutes: Number(slotInterval),
            max_bookings_per_day: Number(maxPerDay),
            min_advance_hours: Number(minAdvance),
            cancel_cutoff_hours: Number(cancelCutoff),
            reschedule_cutoff_hours: Number(rescheduleCutoff),
          })
          .eq("id", 1),
      "Settings saved. New booking rules apply immediately."
    );
  }

  return (
    <Card className="mb-4" >
      <div id="availability" className="scroll-mt-24" />
      <h2 className="mb-1 text-sm font-semibold text-white">Availability &amp; slot timings</h2>
      <p className="mb-3 text-[13px] text-slate-400">Working days, daily start/end time, session durations and slot interval. Changes apply to the public booking page immediately after saving. Use overrides and blocked periods below for holidays or one-off changes.</p>
      <FeedbackBanner feedback={feedback} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className={labelCls}>Portal name</label>
          <input className={inputCls} value={portalName} onChange={(e) => setPortalName(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Contact email</label>
          <input type="email" className={inputCls} value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Timezone</label>
          <input className={inputCls} value={`${settings.timezone ?? "Asia/Kolkata"} (IST)`} disabled />
          <p className="mt-1 text-xs text-slate-400">All session times are shown and booked in IST.</p>
        </div>
      </div>

      <div className="mt-4">
        <label className={labelCls}>Working days</label>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((d) => {
            const active = workingDays.includes(d.value);
            return (
              <button
                key={d.value}
                type="button"
                onClick={() => toggleDay(d.value)}
                className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${
                  active
                    ? "border-argus-600 bg-argus-600 text-white"
                    : "border-white/10 bg-white/[0.04] text-slate-400 hover:bg-white/[0.05]"
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className={labelCls}>Work start (IST)</label>
          <input type="time" className={inputCls} value={workStart} onChange={(e) => setWorkStart(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Work end (IST)</label>
          <input type="time" className={inputCls} value={workEnd} onChange={(e) => setWorkEnd(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Session durations (min)</label>
          <input className={inputCls} value={durationsText} onChange={(e) => setDurationsText(e.target.value)} placeholder="30, 60, 90" />
        </div>
        <div>
          <label className={labelCls}>Default duration (min)</label>
          <input type="number" min="15" step="15" className={inputCls} value={defaultDuration} onChange={(e) => setDefaultDuration(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Slot interval (min)</label>
          <input type="number" min="5" step="5" className={inputCls} value={slotInterval} onChange={(e) => setSlotInterval(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Max bookings / day</label>
          <input type="number" min="1" className={inputCls} value={maxPerDay} onChange={(e) => setMaxPerDay(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Min. advance (hours)</label>
          <input type="number" min="0" className={inputCls} value={minAdvance} onChange={(e) => setMinAdvance(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Cancel cutoff (hours)</label>
          <input type="number" min="0" className={inputCls} value={cancelCutoff} onChange={(e) => setCancelCutoff(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Reschedule cutoff (hours)</label>
          <input type="number" min="0" className={inputCls} value={rescheduleCutoff} onChange={(e) => setRescheduleCutoff(e.target.value)} />
        </div>
      </div>

      <button type="button" className={`${btnPrimary} mt-4`} disabled={busy} onClick={save}>
        {busy ? "Saving…" : "Save settings"}
      </button>
    </Card>
  );
}

/* ---------------- Availability overrides ---------------- */

function OverridesManager({ overrides }: { overrides: any[] }) {
  const { feedback, setFeedback, busy, run } = useRun();
  const [date, setDate] = useState("");
  const [isOpen, setIsOpen] = useState("closed");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [note, setNote] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  function resetForm() {
    setDate(""); setIsOpen("closed"); setStart(""); setEnd(""); setNote(""); setEditingId(null);
  }

  async function save() {
    if (!date) {
      setFeedback({ kind: "err", msg: "Pick a date for the override." });
      return;
    }
    const payload = {
      date,
      is_open: isOpen === "open",
      work_start: isOpen === "open" && start ? `${start}:00` : null,
      work_end: isOpen === "open" && end ? `${end}:00` : null,
      note: note.trim() || null,
    };
    const ok = await run(
      (supabase) =>
        editingId
          ? supabase.from("cw_availability_overrides").update(payload).eq("id", editingId)
          : supabase.from("cw_availability_overrides").insert(payload),
      editingId ? "Availability override updated." : "Availability override added."
    );
    if (ok) resetForm();
  }

  return (
    <Card className="mb-4">
      <h2 className="mb-1 text-sm font-semibold text-white">Availability overrides</h2>
      <p className="mb-3 text-xs text-slate-400">
        Open a normally-closed day, close a working day, or set custom hours for one date (IST).
      </p>
      <FeedbackBanner feedback={feedback} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div>
          <label className={labelCls}>Date (IST)</label>
          <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Day is</label>
          <select className={inputCls} value={isOpen} onChange={(e) => setIsOpen(e.target.value)}>
            <option value="closed">Closed</option>
            <option value="open">Open</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Custom start</label>
          <input type="time" className={inputCls} value={start} onChange={(e) => setStart(e.target.value)} disabled={isOpen !== "open"} />
        </div>
        <div>
          <label className={labelCls}>Custom end</label>
          <input type="time" className={inputCls} value={end} onChange={(e) => setEnd(e.target.value)} disabled={isOpen !== "open"} />
        </div>
        <div>
          <label className={labelCls}>Note</label>
          <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Exam duty" />
        </div>
        <div className="flex items-end gap-2">
          <button type="button" className={btnPrimary} disabled={busy} onClick={save}>
            {editingId ? "Save" : "Add"}
          </button>
          {editingId ? (
            <button type="button" className={btnSecondary} onClick={resetForm}>Cancel</button>
          ) : null}
        </div>
      </div>

      {overrides.length === 0 ? (
        <p className="mt-4 text-sm text-slate-400">No overrides — the regular working days and hours apply.</p>
      ) : (
        <div className={`${tableWrapCls} mt-4`}>
          <table className={tableCls}>
            <thead className={theadCls}>
              <tr>
                <th className={thCls}>Date (IST)</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Custom hours</th>
                <th className={thCls}>Note</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {overrides.map((o) => (
                <tr key={o.id} className={rowCls}>
                  <td className={tdCls}>{fmtDateIST(istWallToUtc(o.date, "12:00"))}</td>
                  <td className={tdCls}>
                    {o.is_open ? (
                      <span className="inline-flex rounded-full border border-argus-400/30 bg-argus-500/10 px-2 py-0.5 text-[11px] font-semibold text-argus-300">Open</span>
                    ) : (
                      <span className="inline-flex rounded-full border border-rose-400/30 bg-rose-400/10 px-2 py-0.5 text-[11px] font-semibold text-rose-300">Closed</span>
                    )}
                  </td>
                  <td className={tdCls}>
                    {o.work_start ? `${o.work_start.slice(0, 5)} – ${o.work_end?.slice(0, 5) ?? ""}` : "Regular hours"}
                  </td>
                  <td className={tdCls}>{o.note ?? "—"}</td>
                  <td className={tdCls}>
                    <div className="flex gap-2">
                      <button
                        type="button" className={btnSmall}
                        onClick={() => {
                          setEditingId(o.id);
                          setDate(o.date);
                          setIsOpen(o.is_open ? "open" : "closed");
                          setStart(o.work_start?.slice(0, 5) ?? "");
                          setEnd(o.work_end?.slice(0, 5) ?? "");
                          setNote(o.note ?? "");
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button" className={btnDanger} disabled={busy}
                        onClick={() => {
                          if (!window.confirm("Delete this availability override?")) return;
                          run((s) => s.from("cw_availability_overrides").delete().eq("id", o.id), "Override deleted.");
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/* ---------------- Blocked periods ---------------- */

function BlockedManager({ blockedPeriods }: { blockedPeriods: any[] }) {
  const { feedback, setFeedback, busy, run } = useRun();
  const [kind, setKind] = useState("holiday");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [reason, setReason] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  function resetForm() {
    setKind("holiday"); setStartsAt(""); setEndsAt(""); setReason(""); setEditingId(null);
  }

  async function save() {
    const starts = datetimeLocalToUtcISO(startsAt);
    const ends = datetimeLocalToUtcISO(endsAt);
    if (!starts || !ends || ends <= starts) {
      setFeedback({ kind: "err", msg: "Enter a valid start and end (IST), with the end after the start." });
      return;
    }
    const payload = { kind, starts_at: starts, ends_at: ends, reason: reason.trim() || null };
    const ok = await run(
      (supabase) =>
        editingId
          ? supabase.from("cw_blocked_periods").update(payload).eq("id", editingId)
          : supabase.from("cw_blocked_periods").insert(payload),
      editingId ? "Blocked period updated." : "Blocked period added — clients cannot book inside it."
    );
    if (ok) resetForm();
  }

  return (
    <Card className="mb-4">
      <h2 className="mb-1 text-sm font-semibold text-white">Blocked periods &amp; holidays</h2>
      <p className="mb-3 text-xs text-slate-400">
        Breaks, holidays and blocked time (IST). Existing bookings inside a new block are not auto-cancelled.
      </p>
      <FeedbackBanner feedback={feedback} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className={labelCls}>Kind</label>
          <select className={inputCls} value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="holiday">Holiday</option>
            <option value="break">Break</option>
            <option value="blocked">Blocked</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Starts (IST)</label>
          <input type="datetime-local" className={inputCls} value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Ends (IST)</label>
          <input type="datetime-local" className={inputCls} value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Reason</label>
          <input className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Pongal holidays" />
        </div>
        <div className="flex items-end gap-2">
          <button type="button" className={btnPrimary} disabled={busy} onClick={save}>
            {editingId ? "Save" : "Add"}
          </button>
          {editingId ? (
            <button type="button" className={btnSecondary} onClick={resetForm}>Cancel</button>
          ) : null}
        </div>
      </div>

      {blockedPeriods.length === 0 ? (
        <p className="mt-4 text-sm text-slate-400">No blocked periods scheduled.</p>
      ) : (
        <div className={`${tableWrapCls} mt-4`}>
          <table className={tableCls}>
            <thead className={theadCls}>
              <tr>
                <th className={thCls}>Kind</th>
                <th className={thCls}>Starts (IST)</th>
                <th className={thCls}>Ends (IST)</th>
                <th className={thCls}>Reason</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {blockedPeriods.map((p) => (
                <tr key={p.id} className={rowCls}>
                  <td className={`${tdCls} capitalize font-medium`}>{p.kind}</td>
                  <td className={tdCls}>{fmtDateTimeIST(p.starts_at)}</td>
                  <td className={tdCls}>{fmtDateTimeIST(p.ends_at)}</td>
                  <td className={tdCls}>{p.reason ?? "—"}</td>
                  <td className={tdCls}>
                    <div className="flex gap-2">
                      <button
                        type="button" className={btnSmall}
                        onClick={() => {
                          setEditingId(p.id);
                          setKind(p.kind);
                          setStartsAt(utcToDatetimeLocalIST(p.starts_at));
                          setEndsAt(utcToDatetimeLocalIST(p.ends_at));
                          setReason(p.reason ?? "");
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button" className={btnDanger} disabled={busy}
                        onClick={() => {
                          if (!window.confirm("Delete this blocked period?")) return;
                          run((s) => s.from("cw_blocked_periods").delete().eq("id", p.id), "Blocked period deleted.");
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/* ---------------- Categories ---------------- */

function slugify(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "category";
}

function CategoriesManager({ categories }: { categories: any[] }) {
  const { feedback, setFeedback, busy, run } = useRun();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [examples, setExamples] = useState("");
  const [usagePer30, setUsagePer30] = useState("5");
  const [isActive, setIsActive] = useState(true);
  const [showForm, setShowForm] = useState(false);

  function resetForm() {
    setEditingId(null); setName(""); setSlug(""); setDescription("");
    setExamples(""); setUsagePer30("5"); setIsActive(true); setShowForm(false);
  }

  function startEdit(c: any) {
    setEditingId(c.id);
    setName(c.name);
    setSlug(c.slug);
    setDescription(c.description ?? "");
    setExamples((c.examples ?? []).join("\n"));
    setUsagePer30(String(c.usage_per_30min ?? 5));
    setIsActive(c.is_active);
    setShowForm(true);
  }

  async function save() {
    if (!name.trim()) {
      setFeedback({ kind: "err", msg: "Category name is required." });
      return;
    }
    const payload: any = {
      name: name.trim(),
      slug: slug.trim() || slugify(name),
      description: description.trim() || null,
      examples: examples.split("\n").map((s) => s.trim()).filter(Boolean),
      usage_per_30min: Number(usagePer30) || 0,
      is_active: isActive,
    };
    if (!editingId) {
      payload.sort_order = (categories[categories.length - 1]?.sort_order ?? 0) + 1;
    }
    const ok = await run(
      (supabase) =>
        editingId
          ? supabase.from("cw_categories").update(payload).eq("id", editingId)
          : supabase.from("cw_categories").insert(payload),
      editingId ? "Category updated." : "Category added."
    );
    if (ok) resetForm();
  }

  async function move(index: number, dir: -1 | 1) {
    const other = categories[index + dir];
    const current = categories[index];
    if (!other || !current) return;
    await run(async (supabase) => {
      const a = await supabase.from("cw_categories").update({ sort_order: other.sort_order }).eq("id", current.id);
      if (a.error) return a;
      return supabase.from("cw_categories").update({ sort_order: current.sort_order }).eq("id", other.id);
    }, "Category order updated.");
  }

  return (
    <Card className="mb-4">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-white">Service categories</h2>
        <button type="button" className={btnSecondary} onClick={() => { resetForm(); setShowForm(true); }}>
          <Plus className="h-4 w-4" /> Add category
        </button>
      </div>
      <p className="mb-3 text-xs text-slate-400">
        Usage per 30 minutes drives the estimated units reserved for each booking. Deactivated categories
        disappear from the booking form but keep their history.
      </p>
      <FeedbackBanner feedback={feedback} />

      {showForm ? (
        <div className="mb-4 rounded border border-white/10 bg-white/[0.04] p-4">
          <h3 className="mb-3 text-sm font-semibold text-white">{editingId ? "Edit category" : "New category"}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Name *</label>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Coursework" />
            </div>
            <div>
              <label className={labelCls}>Slug</label>
              <input className={inputCls} value={slug} onChange={(e) => setSlug(e.target.value)} placeholder={slugify(name || "auto-from-name")} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Description</label>
              <textarea className={inputCls} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Examples (one per line)</label>
              <textarea className={inputCls} rows={4} value={examples} onChange={(e) => setExamples(e.target.value)} placeholder={"Lab reports\nCase studies"} />
            </div>
            <div className="space-y-3">
              <div>
                <label className={labelCls}>Usage units per 30 min</label>
                <input type="number" min="0" step="0.5" className={inputCls} value={usagePer30} onChange={(e) => setUsagePer30(e.target.value)} />
              </div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-200">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-4 w-4 accent-blue-600" />
                Active (bookable)
              </label>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button type="button" className={btnPrimary} disabled={busy} onClick={save}>
              {editingId ? "Save category" : "Add category"}
            </button>
            <button type="button" className={btnSecondary} onClick={resetForm}>Cancel</button>
          </div>
        </div>
      ) : null}

      {categories.length === 0 ? (
        <EmptyState title="No categories yet" hint="Add at least one category so clients can book sessions." />
      ) : (
        <div className={tableWrapCls}>
          <table className={tableCls}>
            <thead className={theadCls}>
              <tr>
                <th className={thCls}>Order</th>
                <th className={thCls}>Category</th>
                <th className={thCls}>Usage / 30 min</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c, i) => (
                <tr key={c.id} className={rowCls}>
                  <td className={tdCls}>
                    <div className="flex items-center gap-1">
                      <button type="button" className={btnSmall} disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" className={btnSmall} disabled={busy || i === categories.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className={tdCls}>
                    <span className="font-semibold text-white">{c.name}</span>
                    <span className="block text-xs text-slate-400">{c.slug}</span>
                    {c.description ? <span className="block max-w-[360px] truncate text-xs text-slate-400">{c.description}</span> : null}
                  </td>
                  <td className={tdCls}>{c.usage_per_30min} units</td>
                  <td className={tdCls}>
                    {c.is_active ? (
                      <span className="inline-flex rounded-full border border-argus-400/30 bg-argus-500/10 px-2 py-0.5 text-[11px] font-semibold text-argus-300">Active</span>
                    ) : (
                      <span className="inline-flex rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] font-semibold text-slate-300">Inactive</span>
                    )}
                  </td>
                  <td className={tdCls}>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={btnSmall} onClick={() => startEdit(c)}>Edit</button>
                      <button
                        type="button" className={btnSmall} disabled={busy}
                        onClick={() =>
                          run(
                            (s) => s.from("cw_categories").update({ is_active: !c.is_active }).eq("id", c.id),
                            c.is_active ? `${c.name} deactivated.` : `${c.name} activated.`
                          )
                        }
                      >
                        {c.is_active ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        type="button" className={btnDanger} disabled={busy}
                        onClick={() => {
                          if (!window.confirm(`Delete category "${c.name}"? This fails if bookings/projects already use it — deactivate instead in that case.`)) return;
                          run((s) => s.from("cw_categories").delete().eq("id", c.id), `${c.name} deleted.`);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export default function SettingsClient({
  settings,
  categories,
  overrides,
  blockedPeriods,
}: {
  settings: any;
  categories: any[];
  overrides: any[];
  blockedPeriods: any[];
}) {
  return (
    <div>
      <GeneralSettings settings={settings} />
      <OverridesManager overrides={overrides} />
      <BlockedManager blockedPeriods={blockedPeriods} />
      <CategoriesManager categories={categories} />
    </div>
  );
}
