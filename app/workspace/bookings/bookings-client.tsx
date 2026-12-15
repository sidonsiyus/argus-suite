"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  CwAvailabilityOverride,
  CwBlockedPeriod,
  CwSettings,
} from "@/lib/workspace/types";
import {
  addDaysKey,
  fmtDateIST,
  fmtDateTimeIST,
  generateSlots,
  istDateKey,
  weekdayOfKey,
  type BookedRange,
} from "@/lib/workspace/format";
import {
  Card,
  EmptyState,
  StatusBadge,
  btnDanger,
  btnPrimary,
  btnSecondary,
  btnSmall,
  inputCls,
  labelCls,
} from "@/components/workspace/ui";

export interface BookingRow {
  id: string;
  booking_code: string;
  project_id: string;
  projectTitle: string;
  categoryName: string | null;
  starts_at: string;
  ends_at: string;
  duration_minutes: number;
  status: string;
  estimated_usage: number;
  actual_usage: number | null;
  requirements: string | null;
  reschedule_requested_start: string | null;
  cancel_reason: string | null;
}

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function BookingsClient({
  bookings,
  settings,
  bookedRanges,
  blockedPeriods,
  overrides,
}: {
  bookings: BookingRow[];
  settings: CwSettings;
  bookedRanges: BookedRange[];
  blockedPeriods: CwBlockedPeriod[];
  overrides: CwAvailabilityOverride[];
}) {
  const router = useRouter();
  const now = Date.now();
  const [openPanel, setOpenPanel] = useState<{ id: string; kind: "cancel" | "reschedule" } | null>(null);
  const [reason, setReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, { ok: boolean; text: string }>>({});
  const [cancelFailedId, setCancelFailedId] = useState<string | null>(null);

  const todayKey = istDateKey();
  const dateOptions = useMemo(
    () => Array.from({ length: 30 }, (_, i) => addDaysKey(todayKey, i)),
    [todayKey]
  );
  const [reschedDate, setReschedDate] = useState<string>(todayKey);
  const [reschedSlot, setReschedSlot] = useState<string | null>(null);

  const groups: Array<{ title: string; rows: BookingRow[] }> = [
    {
      title: "Upcoming & Confirmed",
      rows: bookings.filter(
        (b) => b.status === "confirmed" && new Date(b.starts_at).getTime() >= now
      ),
    },
    {
      title: "Reschedule / Cancellation Requested",
      rows: bookings.filter((b) => ["reschedule_requested", "cancel_requested"].includes(b.status)),
    },
    {
      title: "Past Sessions",
      rows: bookings.filter(
        (b) => b.status === "confirmed" && new Date(b.starts_at).getTime() < now
      ),
    },
    { title: "Completed", rows: bookings.filter((b) => b.status === "completed") },
    {
      title: "Cancelled & No Show",
      rows: bookings.filter((b) => ["cancelled", "no_show"].includes(b.status)),
    },
  ].filter((g) => g.rows.length > 0);

  function setMessage(id: string, ok: boolean, text: string) {
    setMessages((prev) => ({ ...prev, [id]: { ok, text } }));
  }

  async function cancelBooking(booking: BookingRow, asRequest: boolean) {
    setBusyId(booking.id);
    const supabase = createClient();
    const { error } = await supabase.rpc(asRequest ? "cw_request_cancel" : "cw_cancel_booking", {
      p_booking_id: booking.id,
      p_reason: reason.trim() || null,
    });
    setBusyId(null);
    if (error) {
      setMessage(booking.id, false, error.message);
      if (!asRequest) setCancelFailedId(booking.id);
      return;
    }
    setCancelFailedId(null);
    setOpenPanel(null);
    setReason("");
    setMessage(
      booking.id,
      true,
      asRequest
        ? "Cancellation requested. The admin will review it and you will be notified."
        : "Booking cancelled. Reserved capacity has been released."
    );
    router.refresh();
  }

  async function requestReschedule(booking: BookingRow) {
    if (!reschedSlot) {
      setMessage(booking.id, false, "Pick a new date and time slot first.");
      return;
    }
    setBusyId(booking.id);
    const supabase = createClient();
    const { error } = await supabase.rpc("cw_request_reschedule", {
      p_booking_id: booking.id,
      p_new_start: reschedSlot,
    });
    setBusyId(null);
    if (error) {
      setMessage(booking.id, false, error.message);
      return;
    }
    setOpenPanel(null);
    setReschedSlot(null);
    setMessage(
      booking.id,
      true,
      `Reschedule requested for ${fmtDateTimeIST(reschedSlot)}. Your current slot stays booked until the admin approves the change.`
    );
    router.refresh();
  }

  if (!bookings.length) {
    return (
      <EmptyState
        title="No bookings yet"
        hint="Book your first Claude-assisted work session to see it here."
        action={
          <Link href="/workspace/book" className={btnPrimary}>
            Book a Session
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      {groups.map((group) => (
        <section key={group.title}>
          <h2 className="mb-3 text-base font-semibold text-aviation-950">
            {group.title} <span className="text-sm font-medium text-ink-muted">({group.rows.length})</span>
          </h2>
          <div className="space-y-3">
            {group.rows.map((b) => {
              const isFuture = new Date(b.starts_at).getTime() >= now;
              const actionable = isFuture && ["confirmed", "reschedule_requested"].includes(b.status);
              const hoursUntil = (new Date(b.starts_at).getTime() - now) / 3600_000;
              const withinCancelCutoff = hoursUntil < settings.cancel_cutoff_hours;
              const panel = openPanel?.id === b.id ? openPanel.kind : null;
              const msg = messages[b.id];
              const reschedSlots =
                panel === "reschedule"
                  ? generateSlots({
                      dateKey: reschedDate,
                      durationMinutes: b.duration_minutes,
                      settings,
                      override: overrides.find((o) => o.date === reschedDate) ?? null,
                      blocked: blockedPeriods,
                      booked: bookedRanges,
                    })
                  : [];

              return (
                <Card key={b.id} className="!p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-aviation-950">{b.booking_code}</span>
                        <StatusBadge status={b.status} />
                      </div>
                      <p className="mt-1.5 font-semibold text-aviation-950">
                        <Link href={`/workspace/projects/${b.project_id}`} className="hover:underline">
                          {b.projectTitle}
                        </Link>
                        {b.categoryName ? (
                          <span className="font-normal text-ink-muted"> · {b.categoryName}</span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 text-sm text-ink-muted">
                        {fmtDateTimeIST(b.starts_at)} · {b.duration_minutes} minutes ·{" "}
                        {b.actual_usage != null
                          ? `${b.actual_usage} usage units (actual)`
                          : `~${b.estimated_usage} usage units reserved`}
                      </p>
                      {b.status === "reschedule_requested" && b.reschedule_requested_start ? (
                        <p className="mt-1 text-xs font-medium text-amber-700">
                          Reschedule requested to {fmtDateTimeIST(b.reschedule_requested_start)} — awaiting
                          admin approval.
                        </p>
                      ) : null}
                      {b.status === "cancel_requested" ? (
                        <p className="mt-1 text-xs font-medium text-rose-700">
                          Cancellation requested — awaiting admin review.
                        </p>
                      ) : null}
                      {b.cancel_reason && ["cancelled", "cancel_requested"].includes(b.status) ? (
                        <p className="mt-1 text-xs text-ink-muted">Reason: {b.cancel_reason}</p>
                      ) : null}
                    </div>
                    {actionable ? (
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button
                          type="button"
                          className={btnSmall}
                          onClick={() => {
                            setOpenPanel(panel === "reschedule" ? null : { id: b.id, kind: "reschedule" });
                            setReschedSlot(null);
                            setReschedDate(todayKey);
                          }}
                        >
                          <CalendarClock className="h-3.5 w-3.5" /> Request Reschedule
                        </button>
                        <button
                          type="button"
                          className={btnDanger}
                          onClick={() => {
                            setOpenPanel(panel === "cancel" ? null : { id: b.id, kind: "cancel" });
                            setReason("");
                            setCancelFailedId(null);
                          }}
                        >
                          <XCircle className="h-3.5 w-3.5" /> Cancel
                        </button>
                      </div>
                    ) : null}
                  </div>

                  {msg ? (
                    <p
                      role="status"
                      className={`mt-3 rounded-lg border px-3 py-2 text-sm ${
                        msg.ok
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-rose-200 bg-rose-50 text-rose-700"
                      }`}
                    >
                      {msg.text}
                    </p>
                  ) : null}

                  {panel === "cancel" ? (
                    <div className="mt-4 rounded border border-rose-200 bg-rose-50/60 p-4">
                      <label htmlFor={`reason-${b.id}`} className={labelCls}>
                        Cancellation reason (optional)
                      </label>
                      <textarea
                        id={`reason-${b.id}`}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        rows={2}
                        className={inputCls}
                        placeholder="Why do you need to cancel?"
                      />
                      {withinCancelCutoff ? (
                        <p className="mt-2 text-xs text-rose-700">
                          This session starts in under {settings.cancel_cutoff_hours} hours, so direct
                          cancellation may be declined by policy — you can then send a cancellation request
                          for admin review.
                        </p>
                      ) : null}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() => cancelBooking(b, false)}
                          className={btnDanger}
                        >
                          {busyId === b.id ? "Cancelling…" : "Confirm Cancellation"}
                        </button>
                        {cancelFailedId === b.id ? (
                          <button
                            type="button"
                            disabled={busyId === b.id}
                            onClick={() => cancelBooking(b, true)}
                            className={btnPrimary}
                          >
                            Request Cancellation Instead
                          </button>
                        ) : null}
                        <button type="button" className={btnSecondary} onClick={() => setOpenPanel(null)}>
                          Keep Booking
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {panel === "reschedule" ? (
                    <div className="mt-4 rounded border border-surface-border bg-surface-muted/50 p-4">
                      <p className="text-sm font-semibold text-aviation-950">
                        Request a new time ({b.duration_minutes} minutes, IST)
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        This sends a reschedule request — your current slot stays booked until the admin
                        approves. Requests inside {settings.reschedule_cutoff_hours} hours of the session may
                        be declined.
                      </p>
                      <span className={`${labelCls} mt-4`}>New date</span>
                      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
                        {dateOptions.map((key) => {
                          const daySlots = generateSlots({
                            dateKey: key,
                            durationMinutes: b.duration_minutes,
                            settings,
                            override: overrides.find((o) => o.date === key) ?? null,
                            blocked: blockedPeriods,
                            booked: bookedRanges,
                          });
                          const open = daySlots.filter((s) => s.status === "available").length;
                          const closed = daySlots.length === 0;
                          const [, m, d] = key.split("-").map(Number);
                          return (
                            <button
                              key={key}
                              type="button"
                              disabled={closed}
                              onClick={() => {
                                setReschedDate(key);
                                setReschedSlot(null);
                              }}
                              className={`w-[62px] shrink-0 rounded border px-2 py-2 text-center transition ${
                                key === reschedDate
                                  ? "border-aviation bg-aviation text-white"
                                  : closed
                                    ? "border-gray-200 bg-gray-50 text-gray-400"
                                    : open > 0
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                                      : "border-rose-200 bg-rose-50 text-rose-800"
                              } disabled:cursor-not-allowed`}
                            >
                              <span className="block text-[11px] font-semibold uppercase">
                                {WEEKDAY_SHORT[weekdayOfKey(key)]}
                              </span>
                              <span className="block text-base font-semibold leading-tight">{d}</span>
                              <span className="block text-[10px]">
                                {new Date(Date.UTC(2000, m - 1, 1)).toLocaleDateString("en-IN", {
                                  month: "short",
                                  timeZone: "UTC",
                                })}{" "}
                                · {closed ? "Closed" : open > 0 ? `${open} open` : "Full"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <span className={`${labelCls} mt-3`}>
                        New slot — {fmtDateIST(`${reschedDate}T12:00:00+05:30`)}
                      </span>
                      {reschedSlots.length === 0 ? (
                        <p className="rounded-lg bg-white p-3 text-sm text-ink-muted">
                          Closed on this day. Pick another date.
                        </p>
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {reschedSlots.map((slot) => {
                            const available = slot.status === "available";
                            const active = slot.startISO === reschedSlot;
                            return (
                              <button
                                key={slot.startISO}
                                type="button"
                                disabled={!available}
                                onClick={() => setReschedSlot(slot.startISO)}
                                className={`rounded border px-3 py-2 text-left text-sm transition ${
                                  active
                                    ? "border-aviation bg-aviation text-white"
                                    : available
                                      ? "border-emerald-200 bg-emerald-50 hover:border-emerald-400"
                                      : "border-gray-200 bg-gray-50 text-gray-400"
                                } disabled:cursor-not-allowed`}
                              >
                                <span className="block font-semibold">{slot.label} IST</span>
                                <span className="block text-xs">
                                  {slot.status === "available"
                                    ? "Available"
                                    : slot.status === "booked"
                                      ? "Booked"
                                      : slot.status === "blocked"
                                        ? "Unavailable"
                                        : "Too soon"}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === b.id || !reschedSlot}
                          onClick={() => requestReschedule(b)}
                          className={btnPrimary}
                        >
                          {busyId === b.id ? "Sending request…" : "Send Reschedule Request"}
                        </button>
                        <button type="button" className={btnSecondary} onClick={() => setOpenPanel(null)}>
                          Keep Current Time
                        </button>
                      </div>
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
