"use client";
// Admin bookings: filters + table + detail panel. Booking/usage mutations go
// through the cw_ RPCs so reservations, history and notifications stay
// consistent; category/duration edits are direct table updates.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Plus, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { signedDownloadUrl } from "@/lib/workspace/files";
import { estimateUsage, fmtDateTimeIST, fmtTimeIST, formatBytes, istDateKey, usagePct } from "@/lib/workspace/format";
import { BOOKING_STATUS_LABELS } from "@/lib/workspace/types";
import {
  Card, EmptyState, StatusBadge,
  btnDanger, btnPrimary, btnSecondary, btnSmall, inputCls, labelCls,
} from "@/components/workspace/ui";
import {
  FeedbackBanner, clientName, datetimeLocalToUtcISO, errMsg, rowCls, tableCls, tableWrapCls, tdCls, thCls, theadCls,
  utcToDatetimeLocalIST,
  type Feedback,
} from "../shared";

export default function BookingsClient({
  bookings,
  clients,
  categories,
  projects,
  durations,
  totalCapacity,
  adminId,
}: {
  bookings: any[];
  clients: any[];
  categories: any[];
  projects: any[];
  durations: number[];
  totalCapacity: number;
  adminId: string | null;
}) {
  // Usage is stored in units (total capacity = 100% of weekly allowance)
  // but shown/entered as percent everywhere on this page.
  const total = totalCapacity > 0 ? totalCapacity : 100;
  const pctOf = (units: number | null | undefined) =>
    units == null ? "—" : usagePct(Number(units), total);
  const pctNum = (units: number | null | undefined) =>
    units == null ? "" : String(Math.round((Number(units) / total) * 1000) / 10);
  const unitsOf = (pct: string) => (Number(pct) / 100) * total;
  const router = useRouter();
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [busy, setBusy] = useState(false);

  // filters
  const [fClient, setFClient] = useState("");
  const [fCategory, setFCategory] = useState("");
  const [fDate, setFDate] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [search, setSearch] = useState("");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = bookings.find((b) => b.id === selectedId) ?? null;

  const filtered = useMemo(
    () =>
      bookings.filter((b) => {
        if (fClient && b.client_id !== fClient) return false;
        if (fCategory && b.category_id !== fCategory) return false;
        if (fStatus && b.status !== fStatus) return false;
        if (fDate && istDateKey(new Date(b.starts_at)) !== fDate) return false;
        if (search) {
          const q = search.toLowerCase();
          const hay = `${b.booking_code} ${b.cw_projects?.title ?? ""} ${clientName(b.cw_profiles)} ${b.cw_profiles?.email ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }),
    [bookings, fClient, fCategory, fDate, fStatus, search]
  );

  async function run(fn: (supabase: any) => Promise<{ error: any }>, okMsg: string): Promise<boolean> {
    setBusy(true);
    setFeedback(null);
    try {
      const { error } = await fn(createClient());
      if (error) throw error;
      setFeedback({ kind: "ok", msg: okMsg });
      router.refresh();
      setDetailTick((t) => t + 1);
      return true;
    } catch (e: any) {
      setFeedback({ kind: "err", msg: errMsg(e) });
      return false;
    } finally {
      setBusy(false);
    }
  }

  // ---- detail panel data (files / activity / notes / reservation) ----
  const [detailTick, setDetailTick] = useState(0);
  const [detail, setDetail] = useState<{ files: any[]; activity: any[]; notes: any[]; reservation: any | null }>({
    files: [], activity: [], notes: [], reservation: null,
  });
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    setDetailLoading(true);
    (async () => {
      const supabase = createClient();
      const [files, activity, notes, reservation] = await Promise.all([
        supabase.from("cw_project_files").select("*").eq("project_id", selected.project_id).order("created_at", { ascending: false }),
        supabase.from("cw_activity_logs").select("*").eq("booking_id", selected.id).order("created_at", { ascending: false }),
        supabase.from("cw_admin_notes").select("*").eq("booking_id", selected.id).order("created_at", { ascending: false }),
        supabase.from("cw_usage_reservations").select("*").eq("booking_id", selected.id).eq("status", "active").maybeSingle(),
      ]);
      if (cancelled) return;
      setDetail({
        files: files.data ?? [],
        activity: activity.data ?? [],
        notes: notes.data ?? [],
        reservation: reservation.data ?? null,
      });
      setDetailLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, detailTick]);

  // ---- action inputs ----
  const [rescheduleAt, setRescheduleAt] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [actualUsage, setActualUsage] = useState("");
  const [actualDuration, setActualDuration] = useState("");
  const [allocation, setAllocation] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editDuration, setEditDuration] = useState("");
  const [noteBody, setNoteBody] = useState("");

  useEffect(() => {
    if (selected) {
      setEditCategory(selected.category_id);
      setEditDuration(String(selected.duration_minutes));
      setActualDuration(String(selected.duration_minutes));
      setActualUsage(pctNum(selected.actual_usage ?? selected.estimated_usage));
      setAllocation(pctNum(selected.estimated_usage));
      setRescheduleAt("");
      setCancelReason("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  async function download(file: any) {
    const url = await signedDownloadUrl(createClient(), file.storage_path);
    if (!url) {
      setFeedback({ kind: "err", msg: "Could not create a download link." });
      return;
    }
    const a = document.createElement("a");
    a.href = url;
    a.download = file.file_name;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // ---- manual create ----
  const [showCreate, setShowCreate] = useState(false);
  const [cMode, setCMode] = useState<"client" | "guest">("guest");
  const [cGuestName, setCGuestName] = useState("");
  const [cGuestEmail, setCGuestEmail] = useState("");
  const [cGuestPhone, setCGuestPhone] = useState("");
  const [cClient, setCClient] = useState("");
  const [cCategory, setCCategory] = useState("");
  const [cProject, setCProject] = useState("");
  const [cTitle, setCTitle] = useState("");
  const [cDescription, setCDescription] = useState("");
  const [cStart, setCStart] = useState("");
  const [cDuration, setCDuration] = useState(String(durations[1] ?? durations[0] ?? 60));
  const [cUsage, setCUsage] = useState("");
  const clientProjects = projects.filter((p) => p.client_id === cClient && !["completed", "cancelled"].includes(p.status));
  const suggestedUsage = estimateUsage(
    categories.find((c) => c.id === cCategory),
    Number(cDuration) || 60
  );

  // On-spot default: now (IST), rounded up to the next 30 minutes.
  function nextSlotLocalIST(): string {
    const rounded = new Date(Math.ceil(Date.now() / (30 * 60_000)) * 30 * 60_000);
    return utcToDatetimeLocalIST(rounded.toISOString());
  }

  function toggleCreate() {
    setShowCreate((open) => {
      if (!open && !cStart) setCStart(nextSlotLocalIST());
      return !open;
    });
  }

  async function createBooking() {
    const startsAt = datetimeLocalToUtcISO(cStart);
    const estimated = cUsage === "" ? null : unitsOf(cUsage);
    let ok = false;
    if (cMode === "guest") {
      if (!cGuestName.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cGuestEmail.trim()) || !cCategory || !startsAt || !cTitle.trim()) {
        setFeedback({ kind: "err", msg: "Guest name, a valid email, category, start time and a title are required." });
        return;
      }
      ok = await run(
        (supabase) =>
          supabase.rpc("cw_admin_create_guest_booking", {
            p_name: cGuestName.trim(),
            p_email: cGuestEmail.trim(),
            p_phone: cGuestPhone.trim() || null,
            p_category_id: cCategory,
            p_title: cTitle.trim(),
            p_description: cDescription.trim() || null,
            p_starts_at: startsAt,
            p_duration_minutes: Number(cDuration),
            p_estimated_usage: estimated,
          }),
        "On-spot booking created. Complete it below to record the actual usage."
      );
    } else {
      if (!cClient || !cCategory || !startsAt || (!cProject && !cTitle.trim())) {
        setFeedback({ kind: "err", msg: "Client, category, start time and a title (or existing project) are required." });
        return;
      }
      ok = await run(
        (supabase) =>
          supabase.rpc("cw_admin_create_booking", {
            p_client_id: cClient,
            p_category_id: cCategory,
            p_title: cTitle.trim() || null,
            p_description: cDescription.trim() || null,
            p_starts_at: startsAt,
            p_duration_minutes: Number(cDuration),
            p_project_id: cProject || null,
            p_estimated_usage: estimated,
          }),
        "Booking created and the client has been notified."
      );
    }
    if (ok) {
      setShowCreate(false);
      setCTitle("");
      setCDescription("");
      setCUsage("");
      setCGuestName("");
      setCGuestEmail("");
      setCGuestPhone("");
      setCStart("");
    }
  }

  async function completeBooking() {
    if (!selected) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/workspace/admin/complete-booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_id: selected.id,
          actual_usage: actualUsage === "" ? selected.estimated_usage : unitsOf(actualUsage),
          actual_duration_minutes: actualDuration === "" ? null : Number(actualDuration),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Could not complete the session.");
      setFeedback({
        kind: "ok",
        msg: data?.email_sent
          ? `Session completed, usage updated, email sent to ${data.email_to}.`
          : "Session completed and usage updated, but the completion email could not be sent.",
      });
      router.refresh();
      setDetailTick((t) => t + 1);
    } catch (e: any) {
      setFeedback({ kind: "err", msg: errMsg(e) });
    } finally {
      setBusy(false);
    }
  }

  const pending = bookings.filter((b) => ["reschedule_requested", "cancel_requested"].includes(b.status));

  return (
    <div>
      <FeedbackBanner feedback={feedback} />

      {pending.length > 0 ? (
        <div className="mb-4 rounded border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          <span className="font-semibold">{pending.length} pending client request{pending.length === 1 ? "" : "s"}:</span>{" "}
          {pending.map((b) => `${b.booking_code} (${BOOKING_STATUS_LABELS[b.status]})`).join(", ")} — open a
          booking below to approve.
        </div>
      ) : null}

      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className={labelCls}>Search</label>
            <input className={inputCls} placeholder="Code, project, client…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Client</label>
            <select className={inputCls} value={fClient} onChange={(e) => setFClient(e.target.value)}>
              <option value="">All clients</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{clientName(c)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Category</label>
            <select className={inputCls} value={fCategory} onChange={(e) => setFCategory(e.target.value)}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Date (IST)</label>
            <input type="date" className={inputCls} value={fDate} onChange={(e) => setFDate(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Status</label>
            <select className={inputCls} value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
              <option value="">All statuses</option>
              {Object.entries(BOOKING_STATUS_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button type="button" className={btnPrimary} onClick={toggleCreate}>
              <Plus className="h-4 w-4" /> New booking
            </button>
          </div>
        </div>

        {showCreate ? (
          <div className="mt-4 rounded border border-white/10 bg-white/[0.04] p-4">
            <h3 className="mb-3 text-sm font-semibold text-white">Create booking manually</h3>
            <div className="mb-3 inline-flex rounded-md border border-white/10 p-0.5" role="tablist" aria-label="Booking type">
              <button
                type="button" role="tab" aria-selected={cMode === "guest"}
                className={`rounded px-3 py-1.5 text-sm font-medium transition ${cMode === "guest" ? "bg-argus-600 text-white" : "text-slate-300 hover:text-white"}`}
                onClick={() => setCMode("guest")}
              >
                On-spot guest
              </button>
              <button
                type="button" role="tab" aria-selected={cMode === "client"}
                className={`rounded px-3 py-1.5 text-sm font-medium transition ${cMode === "client" ? "bg-argus-600 text-white" : "text-slate-300 hover:text-white"}`}
                onClick={() => setCMode("client")}
              >
                Existing client
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {cMode === "guest" ? (
                <>
                  <div>
                    <label className={labelCls}>Guest name *</label>
                    <input className={inputCls} value={cGuestName} onChange={(e) => setCGuestName(e.target.value)} placeholder="Full name" autoComplete="off" />
                  </div>
                  <div>
                    <label className={labelCls}>Guest email *</label>
                    <input type="email" className={inputCls} value={cGuestEmail} onChange={(e) => setCGuestEmail(e.target.value)} placeholder="name@example.com" autoComplete="off" />
                  </div>
                  <div>
                    <label className={labelCls}>Phone (optional)</label>
                    <input type="tel" className={inputCls} value={cGuestPhone} onChange={(e) => setCGuestPhone(e.target.value)} placeholder="+91…" autoComplete="off" />
                  </div>
                </>
              ) : (
              <div>
                <label className={labelCls}>Client *</label>
                <select className={inputCls} value={cClient} onChange={(e) => { setCClient(e.target.value); setCProject(""); }}>
                  <option value="">Select client…</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {clientName(c)}{c.suspended ? " (suspended)" : ""}
                    </option>
                  ))}
                </select>
              </div>
              )}
              <div>
                <label className={labelCls}>Category *</label>
                <select className={inputCls} value={cCategory} onChange={(e) => setCCategory(e.target.value)}>
                  <option value="">Select category…</option>
                  {categories.filter((c) => c.is_active).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              {cMode === "client" ? (
              <div>
                <label className={labelCls}>Existing project (optional)</label>
                <select className={inputCls} value={cProject} onChange={(e) => setCProject(e.target.value)} disabled={!cClient}>
                  <option value="">New project from title below</option>
                  {clientProjects.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
              </div>
              ) : null}
              <div>
                <label className={labelCls}>Project title {cMode === "client" && cProject ? "(optional)" : "*"}</label>
                <input className={inputCls} value={cTitle} onChange={(e) => setCTitle(e.target.value)} placeholder="e.g. Lab report chapter 3" />
              </div>
              <div>
                <label className={labelCls}>Start (IST) *</label>
                <input type="datetime-local" className={inputCls} value={cStart} onChange={(e) => setCStart(e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Duration (minutes)</label>
                <select className={inputCls} value={cDuration} onChange={(e) => setCDuration(e.target.value)}>
                  {durations.map((d) => (
                    <option key={d} value={d}>{d} min</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Description / requirements</label>
                <textarea className={inputCls} rows={2} value={cDescription} onChange={(e) => setCDescription(e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Estimated usage (% of weekly allowance)</label>
                <input type="number" min="0" step="0.1" className={inputCls} value={cUsage} onChange={(e) => setCUsage(e.target.value)} placeholder={`Auto ≈ ${pctOf(suggestedUsage)}`} />
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <button type="button" className={btnPrimary} disabled={busy} onClick={createBooking}>
                {busy ? "Creating…" : "Create booking"}
              </button>
              <button type="button" className={btnSecondary} onClick={() => setShowCreate(false)}>Close</button>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {cMode === "guest"
                ? "On-spot: start time defaults to now (IST) and can be earlier today. Working hours, conflicts and capacity are still checked."
                : "Availability, capacity and conflicts are re-validated by the database when the booking is created."}
            </p>
          </div>
        ) : null}
      </Card>

      <div className={`grid items-start gap-3 ${selected ? "xl:grid-cols-[minmax(0,1fr)_420px]" : ""}`}>
        <div>
          {filtered.length === 0 ? (
            <EmptyState title="No bookings match" hint="Try widening the filters, or create a booking manually." />
          ) : (
            <div className={tableWrapCls}>
              <table className={tableCls}>
                <thead className={theadCls}>
                  <tr>
                    <th className={thCls}>Booking</th>
                    <th className={thCls}>Client</th>
                    <th className={thCls}>When (IST)</th>
                    <th className={thCls}>Category</th>
                    <th className={thCls}>Usage (% allowance)</th>
                    <th className={thCls}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((b) => (
                    <tr
                      key={b.id}
                      className={`${rowCls} cursor-pointer ${b.id === selectedId ? "bg-argus-500/10" : ""}`}
                      onClick={() => setSelectedId(b.id === selectedId ? null : b.id)}
                    >
                      <td className={tdCls}>
                        <span className="font-semibold text-white">{b.booking_code}</span>
                        <span className="block max-w-[220px] truncate text-xs text-slate-400">{b.cw_projects?.title}</span>
                      </td>
                      <td className={tdCls}>
                        {clientName(b.cw_profiles)}
                        <span className="block text-xs text-slate-400">{b.cw_profiles?.email}</span>
                      </td>
                      <td className={tdCls}>
                        {fmtDateTimeIST(b.starts_at)}
                        <span className="block text-xs text-slate-400">to {fmtTimeIST(b.ends_at)} · {b.duration_minutes} min</span>
                      </td>
                      <td className={tdCls}>{b.cw_categories?.name ?? "—"}</td>
                      <td className={tdCls}>
                        est {pctOf(b.estimated_usage)}
                        {b.actual_usage != null ? <span className="block text-xs text-slate-400">actual {pctOf(b.actual_usage)}</span> : null}
                      </td>
                      <td className={tdCls}><StatusBadge status={b.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-2 text-xs text-slate-400">{filtered.length} of {bookings.length} bookings shown. Click a row for details and actions.</p>
        </div>

        {selected ? (
          <Card className="xl:sticky xl:top-20">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-white">{selected.booking_code}</h3>
                <Link href={`/workspace/admin/projects/${selected.project_id}`} className="text-xs font-semibold text-argus-300 underline">
                  {selected.cw_projects?.title ?? "Open project"}
                </Link>
              </div>
              <button type="button" className={btnSmall} onClick={() => setSelectedId(null)} aria-label="Close details">
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="space-y-2 text-sm">
              <div><dt className={labelCls}>Client</dt><dd>{clientName(selected.cw_profiles)} · {selected.cw_profiles?.email}</dd></div>
              <div><dt className={labelCls}>When (IST)</dt><dd>{fmtDateTimeIST(selected.starts_at)} – {fmtTimeIST(selected.ends_at)} ({selected.duration_minutes} min)</dd></div>
              <div><dt className={labelCls}>Status</dt><dd><StatusBadge status={selected.status} /></dd></div>
              <div>
                <dt className={labelCls}>Usage</dt>
                <dd>
                  Estimated {pctOf(selected.estimated_usage)} of weekly allowance
                  {selected.actual_usage != null ? ` · Actual ${pctOf(selected.actual_usage)}` : ""}
                  {detail.reservation ? ` · Reserved ${pctOf(detail.reservation.amount)}` : ""}
                </dd>
              </div>
              {selected.requirements ? (
                <div><dt className={labelCls}>Requirements</dt><dd className="whitespace-pre-wrap">{selected.requirements}</dd></div>
              ) : null}
              {selected.cancel_reason ? (
                <div><dt className={labelCls}>Cancel reason</dt><dd>{selected.cancel_reason}</dd></div>
              ) : null}
            </dl>

            {selected.status === "reschedule_requested" && selected.reschedule_requested_start ? (
              <div className="mt-4 rounded border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">
                Client requested a move to <strong>{fmtDateTimeIST(selected.reschedule_requested_start)}</strong>.
                <div className="mt-2 flex gap-2">
                  <button
                    type="button" className={btnPrimary} disabled={busy}
                    onClick={() => run(
                      (s) => s.rpc("cw_reschedule_booking", { p_booking_id: selected.id, p_new_start: selected.reschedule_requested_start }),
                      "Reschedule approved."
                    )}
                  >
                    Approve reschedule
                  </button>
                </div>
              </div>
            ) : null}
            {selected.status === "cancel_requested" ? (
              <div className="mt-4 rounded border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">
                Client requested cancellation{selected.cancel_reason ? `: ${selected.cancel_reason}` : ""}.
                <div className="mt-2">
                  <button
                    type="button" className={btnDanger} disabled={busy}
                    onClick={() => {
                      if (!window.confirm(`Cancel booking ${selected.booking_code}? Reserved usage will be released.`)) return;
                      run(
                        (s) => s.rpc("cw_cancel_booking", { p_booking_id: selected.id, p_reason: selected.cancel_reason ?? "Cancellation approved by admin" }),
                        "Booking cancelled and reserved usage released."
                      );
                    }}
                  >
                    Approve cancellation
                  </button>
                </div>
              </div>
            ) : null}

            {["confirmed", "reschedule_requested", "cancel_requested"].includes(selected.status) ? (
              <div className="mt-5 space-y-5 border-t border-white/10 pt-4">
                <div>
                  <h4 className="mb-2 text-sm font-semibold text-white">Reschedule</h4>
                  <div className="flex gap-2">
                    <input type="datetime-local" className={inputCls} value={rescheduleAt} onChange={(e) => setRescheduleAt(e.target.value)} />
                    <button
                      type="button" className={btnSecondary} disabled={busy || !rescheduleAt}
                      onClick={() => run(
                        (s) => s.rpc("cw_reschedule_booking", { p_booking_id: selected.id, p_new_start: datetimeLocalToUtcISO(rescheduleAt) }),
                        "Booking rescheduled."
                      )}
                    >
                      Move
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">New start in IST. Conflicts and blocked periods are checked by the database.</p>
                </div>

                <div>
                  <h4 className="mb-2 text-sm font-semibold text-white">Edit category / duration</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <select className={inputCls} value={editCategory} onChange={(e) => setEditCategory(e.target.value)}>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                    <input type="number" min="15" step="15" className={inputCls} value={editDuration} onChange={(e) => setEditDuration(e.target.value)} aria-label="Duration minutes" />
                  </div>
                  <button
                    type="button" className={`${btnSecondary} mt-2`} disabled={busy}
                    onClick={() => {
                      const dur = Number(editDuration);
                      if (!dur || dur < 15) {
                        setFeedback({ kind: "err", msg: "Duration must be at least 15 minutes." });
                        return;
                      }
                      const ends = new Date(new Date(selected.starts_at).getTime() + dur * 60_000).toISOString();
                      run(
                        (s) => s.from("cw_bookings").update({ category_id: editCategory, duration_minutes: dur, ends_at: ends }).eq("id", selected.id),
                        "Category/duration updated. Adjust the usage allocation below if needed."
                      );
                    }}
                  >
                    Save category / duration
                  </button>
                </div>

                <div>
                  <h4 className="mb-2 text-sm font-semibold text-white">Usage allocation (% of weekly allowance)</h4>
                  <div className="flex gap-2">
                    <input type="number" min="0" step="0.1" className={inputCls} value={allocation} onChange={(e) => setAllocation(e.target.value)} aria-label="Allocated usage percent" />
                    <button
                      type="button" className={btnSecondary} disabled={busy || allocation === ""}
                      onClick={() => run(
                        (s) => s.rpc("cw_update_allocation", { p_booking_id: selected.id, p_amount: unitsOf(allocation), p_reason: "Admin allocation update" }),
                        "Usage allocation updated."
                      )}
                    >
                      Update
                    </button>
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-sm font-semibold text-white">Complete session</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={labelCls}>Actual usage for this session (% of weekly allowance)</label>
                      <input type="number" min="0" step="0.1" className={inputCls} value={actualUsage} onChange={(e) => setActualUsage(e.target.value)} />
                    </div>
                    <div>
                      <label className={labelCls}>Actual duration (min)</label>
                      <input type="number" min="1" className={inputCls} value={actualDuration} onChange={(e) => setActualDuration(e.target.value)} />
                    </div>
                  </div>
                  <button
                    type="button" className={`${btnPrimary} mt-2`} disabled={busy}
                    onClick={completeBooking}
                  >
                    Mark completed
                  </button>
                  <p className="mt-1 text-xs text-slate-400">
                    This replaces the reserved estimate, updates overall usage/capacity immediately, and emails the guest their usage consumed.
                  </p>
                </div>

                <div>
                  <h4 className="mb-2 text-sm font-semibold text-white">Cancel booking</h4>
                  <div className="flex gap-2">
                    <input className={inputCls} placeholder="Reason (shown to client)" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
                    <button
                      type="button" className={btnDanger} disabled={busy}
                      onClick={() => {
                        if (!window.confirm(`Cancel booking ${selected.booking_code}? Reserved usage will be released.`)) return;
                        run(
                          (s) => s.rpc("cw_cancel_booking", { p_booking_id: selected.id, p_reason: cancelReason.trim() || "Cancelled by admin" }),
                          "Booking cancelled and reserved usage released."
                        );
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="mt-5 border-t border-white/10 pt-4">
              <h4 className="mb-2 text-sm font-semibold text-white">Project files</h4>
              {detailLoading ? (
                <p className="text-sm text-slate-400">Loading…</p>
              ) : detail.files.length === 0 ? (
                <p className="text-sm text-slate-400">No files on this project yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {detail.files.map((f) => (
                    <li key={f.id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{f.file_name}</span>
                        <span className="block text-xs capitalize text-slate-400">{f.kind} · {formatBytes(f.size_bytes)}</span>
                      </span>
                      <button type="button" className={btnSmall} onClick={() => download(f)}>
                        <Download className="h-3.5 w-3.5" /> Download
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-5 border-t border-white/10 pt-4">
              <h4 className="mb-2 text-sm font-semibold text-white">Private notes</h4>
              <div className="flex gap-2">
                <input className={inputCls} placeholder="Add a private note…" value={noteBody} onChange={(e) => setNoteBody(e.target.value)} />
                <button
                  type="button" className={btnSecondary} disabled={busy || !noteBody.trim()}
                  onClick={() =>
                    run(
                      (s) => s.from("cw_admin_notes").insert({
                        booking_id: selected.id,
                        project_id: selected.project_id,
                        client_id: selected.client_id,
                        author_id: adminId,
                        body: noteBody.trim(),
                      }),
                      "Private note added."
                    ).then(() => setNoteBody(""))
                  }
                >
                  Add
                </button>
              </div>
              {detail.notes.length ? (
                <ul className="mt-2 space-y-2">
                  {detail.notes.map((n) => (
                    <li key={n.id} className="rounded-lg bg-white/[0.05] px-3 py-2 text-sm">
                      {n.body}
                      <span className="block text-xs text-slate-400">{fmtDateTimeIST(n.created_at)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-400">No private notes for this booking.</p>
              )}
            </div>

            <div className="mt-5 border-t border-white/10 pt-4">
              <h4 className="mb-2 text-sm font-semibold text-white">Activity history</h4>
              {detail.activity.length === 0 ? (
                <p className="text-sm text-slate-400">No activity recorded for this booking yet.</p>
              ) : (
                <ul className="space-y-2">
                  {detail.activity.map((a) => (
                    <li key={a.id} className="text-sm">
                      {a.description}
                      <span className="block text-xs capitalize text-slate-400">
                        {a.type.replace(/_/g, " ")} · {a.visibility} · {fmtDateTimeIST(a.created_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
