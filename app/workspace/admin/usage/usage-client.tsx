"use client";
// Claude usage admin: capacity overview, record-actual-% from claude.ai,
// add/deduct/reset via RPCs, capacity/reset settings, per-booking
// allocations, and the transaction history. This tracker is admin-controlled
// — it is NOT live data from Claude; the admin reads the real figure from
// claude.ai Settings > Usage and records it here.
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Info } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { createClient } from "@/lib/supabase/client";
import { capacityState, fmtDateTimeIST, istDateKey, addDaysKey, weekdayOfKey } from "@/lib/workspace/format";
import type { CwCapacity } from "@/lib/workspace/types";
import {
  CapacityBar, Card, EmptyState, StatCard,
  btnDanger, btnPrimary, btnSecondary, btnSmall, inputCls, labelCls,
} from "@/components/workspace/ui";
import {
  FeedbackBanner, clientName, datetimeLocalToUtcISO, errMsg, rowCls, tableCls, tableWrapCls, tdCls, thCls, theadCls,
  utcToDatetimeLocalIST, type Feedback,
} from "../shared";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function UsageClient({
  capacity,
  usageSettings,
  transactions,
  reservations,
  bookingsById,
  profilesById,
}: {
  capacity: CwCapacity;
  usageSettings: any;
  transactions: any[];
  reservations: any[];
  bookingsById: Record<string, any>;
  profilesById: Record<string, any>;
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [busy, setBusy] = useState(false);
  const state = capacityState(capacity);

  async function run(fn: (supabase: any) => Promise<{ error: any }>, okMsg: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const { error } = await fn(createClient());
      if (error) throw error;
      setFeedback({ kind: "ok", msg: okMsg });
      router.refresh();
    } catch (e: any) {
      setFeedback({ kind: "err", msg: errMsg(e) });
    } finally {
      setBusy(false);
    }
  }

  // ---- record actual % from claude.ai ----
  const [actualPct, setActualPct] = useState(
    usageSettings?.last_recorded_actual_pct != null ? String(usageSettings.last_recorded_actual_pct) : ""
  );
  const [actualReason, setActualReason] = useState("Recorded from claude.ai Settings > Usage");
  const actualUnits =
    actualPct === "" ? null : Math.round((Number(actualPct) / 100) * capacity.total_capacity * 100) / 100;

  async function recordActual() {
    if (actualUnits == null || Number.isNaN(actualUnits)) {
      setFeedback({ kind: "err", msg: "Enter the actual usage percentage shown on claude.ai." });
      return;
    }
    await run(async (supabase) => {
      const res = await supabase.rpc("cw_adjust_usage", {
        p_new_actual: actualUnits,
        p_reason: `${actualReason.trim() || "Recorded actual usage"} (${actualPct}% of ${capacity.total_capacity} units)`,
      });
      if (!res.error) {
        await supabase
          .from("cw_usage_settings")
          .update({
            last_recorded_actual_pct: Number(actualPct),
            last_recorded_at: new Date().toISOString(),
          })
          .eq("id", 1);
      }
      return res;
    }, `Actual usage recorded as ${actualUnits} units (${actualPct}%).`);
  }

  // ---- add / deduct / reset ----
  const [delta, setDelta] = useState("");
  const [deltaReason, setDeltaReason] = useState("");
  const [resetReason, setResetReason] = useState("Manual reset by admin");

  // ---- capacity & reset settings ----
  const [totalCapacity, setTotalCapacity] = useState(String(usageSettings?.total_capacity ?? capacity.total_capacity));
  const [unitLabel, setUnitLabel] = useState(usageSettings?.unit_label ?? capacity.unit_label);
  const [warnPct, setWarnPct] = useState(String(usageSettings?.warn_threshold_pct ?? capacity.warn_threshold_pct));
  const [lowPct, setLowPct] = useState(String(usageSettings?.low_threshold_pct ?? capacity.low_threshold_pct));
  const [resetPeriod, setResetPeriod] = useState(usageSettings?.reset_period ?? capacity.reset_period ?? "weekly");
  const [resetWeekday, setResetWeekday] = useState(String(usageSettings?.reset_weekday ?? 0));
  const [resetTime, setResetTime] = useState((usageSettings?.reset_time ?? "14:30:00").slice(0, 5));
  const [nextResetAt, setNextResetAt] = useState(utcToDatetimeLocalIST(usageSettings?.next_reset_at ?? capacity.next_reset_at));
  const [notes, setNotes] = useState(usageSettings?.notes ?? "");

  async function saveSettings() {
    await run(
      (supabase) =>
        supabase
          .from("cw_usage_settings")
          .update({
            total_capacity: Number(totalCapacity),
            unit_label: unitLabel.trim(),
            warn_threshold_pct: Number(warnPct),
            low_threshold_pct: Number(lowPct),
            reset_period: resetPeriod,
            reset_weekday: resetPeriod === "weekly" ? Number(resetWeekday) : null,
            reset_time: resetTime ? `${resetTime}:00` : null,
            next_reset_at: nextResetAt ? datetimeLocalToUtcISO(nextResetAt) : null,
            notes: notes.trim() || null,
          })
          .eq("id", 1),
      "Usage settings saved."
    );
  }

  // ---- derived daily / weekly / monthly consumption from transactions ----
  const consumption = useMemo(() => {
    const todayKey = istDateKey();
    const deltaOf = (t: any) => {
      if (t.new_actual != null && t.previous_actual != null) return Number(t.new_actual) - Number(t.previous_actual);
      return Number(t.amount ?? 0);
    };
    const sumSince = (fromKey: string) =>
      transactions
        .filter((t) => istDateKey(new Date(t.created_at)) >= fromKey)
        .reduce((sum, t) => sum + Math.max(0, deltaOf(t)), 0);
    const weekStart = addDaysKey(todayKey, -((weekdayOfKey(todayKey) + 6) % 7));
    const daily = Array.from({ length: 14 }, (_, i) => {
      const key = addDaysKey(todayKey, i - 13);
      const total = transactions
        .filter((t) => istDateKey(new Date(t.created_at)) === key)
        .reduce((sum, t) => sum + Math.max(0, deltaOf(t)), 0);
      const [y, m, d] = key.split("-").map(Number);
      return {
        label: new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d))),
        usage: Math.round(total * 100) / 100,
      };
    });
    return {
      today: Math.round(sumSince(todayKey) * 100) / 100,
      week: Math.round(sumSince(weekStart) * 100) / 100,
      month: Math.round(sumSince(`${todayKey.slice(0, 7)}-01`) * 100) / 100,
      daily,
    };
  }, [transactions]);

  // ---- per-booking allocation edits ----
  const [allocEdits, setAllocEdits] = useState<Record<string, string>>({});

  return (
    <div>
      <FeedbackBanner feedback={feedback} />

      <div className="mb-4 flex items-start gap-3 rounded border border-sky-400/30 bg-sky-400/10 p-4 text-sm text-sky-200">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" />
        <p>
          This is an <strong>admin-controlled tracker</strong>, not live Claude data. Bookings reserve estimated
          units here so clients only book within the allowance you set. Read the real figure from{" "}
          <strong>claude.ai → Settings → Usage</strong> and record it below to keep the tracker honest.
          {usageSettings?.last_recorded_at ? (
            <>
              {" "}Last recorded: <strong>{usageSettings.last_recorded_actual_pct}%</strong> on{" "}
              {fmtDateTimeIST(usageSettings.last_recorded_at)}.
            </>
          ) : null}
        </p>
      </div>

      {state.state !== "normal" ? (
        <div
          className={`mb-4 flex items-start gap-3 rounded border p-4 text-sm ${
            state.state === "approaching"
              ? "border-amber-400/30 bg-amber-400/10 text-amber-200"
              : "border-rose-400/30 bg-rose-400/10 text-rose-200"
          }`}
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>
            <strong>{state.label}:</strong> {state.usedPct}% of capacity is used or reserved
            ({capacity.actual_usage} used + {capacity.reserved_capacity} reserved of {capacity.total_capacity}{" "}
            {capacity.unit_label}).
            {state.state === "exhausted"
              ? " New bookings will be blocked until usage resets or you raise capacity."
              : " Consider recording the actual % from claude.ai or raising total capacity."}
          </p>
        </div>
      ) : null}

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Total capacity" value={capacity.total_capacity} hint={capacity.unit_label} />
        <StatCard label="Actual usage" value={capacity.actual_usage} />
        <StatCard label="Reserved (upcoming)" value={capacity.reserved_capacity} />
        <StatCard label="Available" value={capacity.available_capacity} hint={state.label} />
      </div>

      <Card className="mb-4">
        <CapacityBar capacity={capacity} />
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-400">
          <span>Recorded consumption today: <strong className="text-slate-200">{consumption.today}</strong> units</span>
          <span>This week: <strong className="text-slate-200">{consumption.week}</strong></span>
          <span>This month: <strong className="text-slate-200">{consumption.month}</strong></span>
          <span>Reset: {capacity.reset_period}{capacity.next_reset_at ? ` · next ${fmtDateTimeIST(capacity.next_reset_at)}` : ""}</span>
        </div>
        {consumption.daily.some((d) => d.usage > 0) ? (
          <div className="mt-3 h-28 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={consumption.daily} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} interval={1} />
                <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: "rgba(59,130,246,0.08)" }} contentStyle={{ background: "#0a0e17", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 10, color: "#e2e8f0", fontSize: 12 }} />
                <Bar dataKey="usage" name="Usage recorded" fill="#3b82f6" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-400">No usage recorded in the last 14 days.</p>
        )}
      </Card>

      <div className="mb-4 grid gap-3 lg:grid-cols-2">
        <Card>
          <h2 className="mb-1 text-sm font-semibold text-white">Record actual usage from claude.ai</h2>
          <p className="mb-3 text-xs text-slate-400">
            Open claude.ai → Settings → Usage, read the percentage of your allowance used, and enter it here.
            It is converted to units against the total capacity ({capacity.total_capacity}).
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Actual usage (%)</label>
              <input type="number" min="0" max="100" step="0.1" className={inputCls} value={actualPct} onChange={(e) => setActualPct(e.target.value)} placeholder="e.g. 42" />
            </div>
            <div>
              <label className={labelCls}>Reason</label>
              <input className={inputCls} value={actualReason} onChange={(e) => setActualReason(e.target.value)} />
            </div>
          </div>
          <button type="button" className={`${btnPrimary} mt-3`} disabled={busy || actualPct === ""} onClick={recordActual}>
            Record actual{actualUnits != null ? ` (${actualUnits} units)` : ""}
          </button>
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold text-white">Add / deduct / reset</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Units (+ add, − deduct)</label>
              <input type="number" step="0.5" className={inputCls} value={delta} onChange={(e) => setDelta(e.target.value)} placeholder="e.g. 10 or -5" />
            </div>
            <div>
              <label className={labelCls}>Reason</label>
              <input className={inputCls} value={deltaReason} onChange={(e) => setDeltaReason(e.target.value)} placeholder="Why is usage changing?" />
            </div>
          </div>
          <button
            type="button" className={`${btnSecondary} mt-3`} disabled={busy || delta === "" || Number(delta) === 0}
            onClick={() => run(
              (s) => s.rpc("cw_add_usage", { p_delta: Number(delta), p_reason: deltaReason.trim() || "Manual adjustment by admin" }),
              `Usage ${Number(delta) > 0 ? "increased" : "reduced"} by ${Math.abs(Number(delta))} units.`
            ).then(() => setDelta(""))}
          >
            Apply adjustment
          </button>
          <div className="mt-5 border-t border-white/10 pt-4">
            <label className={labelCls}>Reset reason</label>
            <div className="flex gap-2">
              <input className={inputCls} value={resetReason} onChange={(e) => setResetReason(e.target.value)} />
              <button
                type="button" className={btnDanger} disabled={busy}
                onClick={() => {
                  if (!window.confirm("Reset recorded actual usage to zero now? Active reservations stay in place.")) return;
                  run((s) => s.rpc("cw_reset_usage", { p_reason: resetReason.trim() || "Manual reset by admin" }), "Usage reset to zero.");
                }}
              >
                Reset now
              </button>
            </div>
          </div>
        </Card>
      </div>

      <Card className="mb-4">
        <h2 className="mb-3 text-sm font-semibold text-white">Capacity &amp; reset settings</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={labelCls}>Total capacity (units)</label>
            <input type="number" min="1" className={inputCls} value={totalCapacity} onChange={(e) => setTotalCapacity(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Unit label</label>
            <input className={inputCls} value={unitLabel} onChange={(e) => setUnitLabel(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Warn threshold (%)</label>
            <input type="number" min="0" max="100" className={inputCls} value={warnPct} onChange={(e) => setWarnPct(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Low threshold (%)</label>
            <input type="number" min="0" max="100" className={inputCls} value={lowPct} onChange={(e) => setLowPct(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Reset period</label>
            <select className={inputCls} value={resetPeriod} onChange={(e) => setResetPeriod(e.target.value)}>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="none">No automatic reset</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Reset weekday</label>
            <select className={inputCls} value={resetWeekday} onChange={(e) => setResetWeekday(e.target.value)} disabled={resetPeriod !== "weekly"}>
              {WEEKDAYS.map((d, i) => (
                <option key={d} value={i}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Reset time (IST)</label>
            <input type="time" className={inputCls} value={resetTime} onChange={(e) => setResetTime(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Next reset (IST)</label>
            <input type="datetime-local" className={inputCls} value={nextResetAt} onChange={(e) => setNextResetAt(e.target.value)} />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className={labelCls}>Notes</label>
            <textarea className={inputCls} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Internal notes about your Claude plan / allowance" />
          </div>
        </div>
        <button type="button" className={`${btnPrimary} mt-3`} disabled={busy} onClick={saveSettings}>
          Save usage settings
        </button>
      </Card>

      <h2 className="mb-2 text-sm font-semibold text-white">Active per-booking allocations</h2>
      {reservations.length === 0 ? (
        <div className="mb-4">
          <EmptyState title="No active reservations" hint="Upcoming bookings reserve usage here until they complete or are cancelled." />
        </div>
      ) : (
        <div className={`${tableWrapCls} mb-4`}>
          <table className={tableCls}>
            <thead className={theadCls}>
              <tr>
                <th className={thCls}>Booking</th>
                <th className={thCls}>Client</th>
                <th className={thCls}>Session (IST)</th>
                <th className={thCls}>Reserved units</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reservations.map((r) => {
                const b = bookingsById[r.booking_id];
                return (
                  <tr key={r.id} className={rowCls}>
                    <td className={tdCls}><span className="font-semibold text-white">{b?.booking_code ?? r.booking_id.slice(0, 8)}</span></td>
                    <td className={tdCls}>{clientName(b?.cw_profiles ?? profilesById[r.client_id])}</td>
                    <td className={tdCls}>{b ? fmtDateTimeIST(b.starts_at) : "—"}</td>
                    <td className={tdCls}>
                      <input
                        type="number" min="0" className={`${inputCls} !w-24`}
                        value={allocEdits[r.booking_id] ?? String(r.amount)}
                        onChange={(e) => setAllocEdits((prev) => ({ ...prev, [r.booking_id]: e.target.value }))}
                        aria-label="Reserved units"
                      />
                    </td>
                    <td className={tdCls}>
                      <div className="flex gap-2">
                        <button
                          type="button" className={btnSmall} disabled={busy}
                          onClick={() => run(
                            (s) => s.rpc("cw_update_allocation", {
                              p_booking_id: r.booking_id,
                              p_amount: Number(allocEdits[r.booking_id] ?? r.amount),
                              p_reason: "Admin allocation update from usage page",
                            }),
                            "Allocation updated."
                          )}
                        >
                          Update
                        </button>
                        <button
                          type="button" className={btnDanger} disabled={busy}
                          onClick={() => {
                            if (!window.confirm("Release this reservation? The booking stays, but its units return to the available pool.")) return;
                            run(
                              (s) => s.rpc("cw_release_reservation", { p_booking_id: r.booking_id, p_reason: "Released by admin from usage page" }),
                              "Reservation released."
                            );
                          }}
                        >
                          Release
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mb-2 text-sm font-semibold text-white">Usage history</h2>
      {transactions.length === 0 ? (
        <EmptyState title="No usage transactions yet" hint="Recordings, adjustments, completions and resets will be logged here." />
      ) : (
        <div className={tableWrapCls}>
          <table className={tableCls}>
            <thead className={theadCls}>
              <tr>
                <th className={thCls}>When (IST)</th>
                <th className={thCls}>Type</th>
                <th className={thCls}>Amount</th>
                <th className={thCls}>Actual before → after</th>
                <th className={thCls}>Reason</th>
                <th className={thCls}>Actor</th>
                <th className={thCls}>Booking</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id} className={rowCls}>
                  <td className={tdCls}>{fmtDateTimeIST(t.created_at)}</td>
                  <td className={`${tdCls} capitalize`}>{String(t.type).replace(/_/g, " ")}</td>
                  <td className={tdCls}>{t.amount ?? "—"}</td>
                  <td className={tdCls}>
                    {t.previous_actual ?? "—"} → {t.new_actual ?? "—"}
                  </td>
                  <td className={tdCls}>{t.reason ?? "—"}</td>
                  <td className={tdCls}>{t.actor_id ? clientName(profilesById[t.actor_id]) : "System"}</td>
                  <td className={tdCls}>{t.booking_id ? bookingsById[t.booking_id]?.booking_code ?? "—" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
