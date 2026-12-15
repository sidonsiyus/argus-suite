"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type {
  CwAvailabilityOverride,
  CwBlockedPeriod,
  CwCapacity,
  CwSettings,
} from "@/lib/workspace/types";
import {
  addDaysKey,
  fmtDateIST,
  fmtTimeIST,
  generateSlots,
  istDateKey,
  weekdayOfKey,
  type BookedRange,
} from "@/lib/workspace/format";
import { CapacityBar, Card, StatusBadge, btnPrimary, btnSmall, inputCls } from "@/components/workspace/ui";

export interface CalendarBooking {
  id: string;
  booking_code: string;
  title: string;
  categoryName: string | null;
  starts_at: string;
  ends_at: string;
  status: string;
}

type View = "month" | "week" | "day";
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function CalendarClient({
  settings,
  capacity,
  bookings,
  bookedRanges,
  blockedPeriods,
  overrides,
}: {
  settings: CwSettings;
  capacity: CwCapacity;
  bookings: CalendarBooking[];
  bookedRanges: BookedRange[];
  blockedPeriods: CwBlockedPeriod[];
  overrides: CwAvailabilityOverride[];
}) {
  const todayKey = istDateKey();
  const [view, setView] = useState<View>("month");
  const [anchor, setAnchor] = useState<string>(todayKey); // selected/focused IST date
  const [monthOffset, setMonthOffset] = useState(0);

  const overrideFor = (dateKey: string) => overrides.find((o) => o.date === dateKey) ?? null;
  const slotsFor = (dateKey: string) =>
    generateSlots({
      dateKey,
      durationMinutes: settings.default_duration,
      settings,
      override: overrideFor(dateKey),
      blocked: blockedPeriods,
      booked: bookedRanges,
    });
  const ownOn = (dateKey: string) => bookings.filter((b) => istDateKey(new Date(b.starts_at)) === dateKey);
  const blockedOn = (dateKey: string) =>
    blockedPeriods.filter(
      (b) =>
        istDateKey(new Date(b.starts_at)) <= dateKey && istDateKey(new Date(b.ends_at)) >= dateKey
    );

  const dayState = (dateKey: string) => {
    const slots = slotsFor(dateKey);
    const available = slots.filter((s) => s.status === "available").length;
    const blockedKinds = new Set(blockedOn(dateKey).map((b) => b.kind));
    return {
      slots,
      available,
      closed: slots.length === 0,
      holiday: blockedKinds.has("holiday"),
      hasBreak: blockedKinds.has("break"),
      own: ownOn(dateKey),
    };
  };

  const [ty, tm] = todayKey.split("-").map(Number);
  const viewDate = new Date(Date.UTC(ty, tm - 1 + monthOffset, 1));
  const vy = viewDate.getUTCFullYear();
  const vm = viewDate.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(vy, vm + 1, 0)).getUTCDate();
  const firstKey = `${vy}-${String(vm + 1).padStart(2, "0")}-01`;
  const leadBlanks = weekdayOfKey(firstKey);

  const weekStart = useMemo(() => addDaysKey(anchor, -weekdayOfKey(anchor)), [anchor]);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysKey(weekStart, i)),
    [weekStart]
  );

  const anchorState = dayState(anchor);

  function cellClasses(dateKey: string, state: ReturnType<typeof dayState>): string {
    if (dateKey < todayKey) return "border-surface-border bg-surface-muted text-gray-400";
    if (state.holiday) return "border-violet-200 bg-violet-50 text-violet-800";
    if (state.closed) return "border-gray-200 bg-gray-50 text-gray-400";
    if (state.available > 0) return "border-emerald-200 bg-emerald-50 text-emerald-900 hover:border-emerald-400";
    return "border-rose-200 bg-rose-50 text-rose-800";
  }

  function cellLabel(dateKey: string, state: ReturnType<typeof dayState>): string {
    if (dateKey < todayKey) return "—";
    if (state.holiday) return "Holiday";
    if (state.closed) return "Closed";
    if (state.available > 0) return `${state.available} open`;
    return state.hasBreak ? "Break" : "Full";
  }

  return (
    <div>
      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1.5" role="tablist" aria-label="Calendar view">
            {(["month", "week", "day"] as View[]).map((v) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={`rounded-full border px-4 py-1.5 text-sm font-semibold capitalize transition ${
                  view === v
                    ? "border-aviation bg-aviation text-white"
                    : "border-surface-border bg-white text-aviation-900 hover:bg-surface-muted"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
          <div className="min-w-[260px] flex-1 sm:max-w-sm">
            <CapacityBar capacity={capacity} compact />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-emerald-200" /> Available — click a day to book</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-rose-200" /> Booked / unavailable</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-amber-200" /> Break</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-violet-200" /> Holiday</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-gray-200" /> Closed</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-aviation" /> Your booking</span>
        </div>
      </Card>

      {view === "month" ? (
        <Card>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-aviation-950">
              {MONTHS[vm]} {vy}
            </h2>
            <div className="flex gap-1.5">
              <button type="button" aria-label="Previous month" disabled={monthOffset <= 0}
                onClick={() => setMonthOffset((v) => Math.max(0, v - 1))} className={btnSmall}>
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" aria-label="Next month" disabled={monthOffset >= 2}
                onClick={() => setMonthOffset((v) => Math.min(2, v + 1))} className={btnSmall}>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            {WEEKDAYS.map((w) => <div key={w} className="py-1">{w}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: leadBlanks }).map((_, i) => <div key={`b-${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const d = i + 1;
              const dateKey = `${vy}-${String(vm + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
              const state = dayState(dateKey);
              const bookable = dateKey >= todayKey && state.available > 0;
              const inner = (
                <>
                  <span className="flex items-center justify-center gap-1">
                    {d}
                    {state.own.length ? <span className="h-2 w-2 rounded-full bg-aviation" aria-label="You have a booking" /> : null}
                  </span>
                  <span className="block text-[10px] font-medium leading-tight">{cellLabel(dateKey, state)}</span>
                </>
              );
              const cls = `rounded-lg border px-1 py-2 text-center text-sm font-semibold transition ${cellClasses(dateKey, state)}`;
              return bookable ? (
                <Link key={dateKey} href={`/workspace/book?date=${dateKey}`} className={cls}
                  title={`Book on ${fmtDateIST(`${dateKey}T12:00:00+05:30`)}`}>
                  {inner}
                </Link>
              ) : (
                <button key={dateKey} type="button" className={cls}
                  onClick={() => { setAnchor(dateKey); setView("day"); }}>
                  {inner}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-ink-muted">
            Showing {settings.default_duration}-minute slot counts. Click an available day to start booking it;
            click any other day to inspect it.
          </p>
        </Card>
      ) : null}

      {view === "week" ? (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-aviation-950">
              Week of {fmtDateIST(`${weekStart}T12:00:00+05:30`)}
            </h2>
            <div className="flex gap-1.5">
              <button type="button" className={btnSmall} onClick={() => setAnchor(addDaysKey(anchor, -7))}>
                <ChevronLeft className="h-4 w-4" /> Prev week
              </button>
              <button type="button" className={btnSmall} onClick={() => setAnchor(todayKey)}>Today</button>
              <button type="button" className={btnSmall} onClick={() => setAnchor(addDaysKey(anchor, 7))}>
                Next week <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
            {weekDays.map((dateKey) => {
              const state = dayState(dateKey);
              const bookable = dateKey >= todayKey && state.available > 0;
              return (
                <div key={dateKey} className={`rounded border p-3 ${cellClasses(dateKey, state)}`}>
                  <button type="button" className="w-full text-left"
                    onClick={() => { setAnchor(dateKey); setView("day"); }}>
                    <span className="block text-[11px] font-semibold uppercase">{WEEKDAYS[weekdayOfKey(dateKey)]}</span>
                    <span className="block text-sm font-semibold leading-tight">{Number(dateKey.split("-")[2])}</span>
                    <span className="block text-xs font-medium">{cellLabel(dateKey, state)}</span>
                  </button>
                  {state.own.map((b) => (
                    <div key={b.id} className="mt-2 rounded-lg bg-white/80 p-2 text-xs text-aviation-950">
                      <span className="font-mono font-semibold">{b.booking_code}</span>
                      <span className="block truncate">{b.title}</span>
                      <span className="block text-ink-muted">{fmtTimeIST(b.starts_at)} IST</span>
                    </div>
                  ))}
                  {bookable ? (
                    <Link href={`/workspace/book?date=${dateKey}`}
                      className="mt-2 block rounded-lg bg-aviation px-2 py-1.5 text-center text-xs font-semibold text-white hover:bg-aviation-800">
                      Book this day
                    </Link>
                  ) : null}
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}

      {view === "day" ? (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-aviation-950">
              {fmtDateIST(`${anchor}T12:00:00+05:30`)}
            </h2>
            <div className="flex items-center gap-1.5">
              <button type="button" aria-label="Previous day" className={btnSmall}
                onClick={() => setAnchor(addDaysKey(anchor, -1))}>
                <ChevronLeft className="h-4 w-4" />
              </button>
              <input type="date" value={anchor} onChange={(e) => e.target.value && setAnchor(e.target.value)}
                className={`${inputCls} !w-auto`} aria-label="Pick a date" />
              <button type="button" aria-label="Next day" className={btnSmall}
                onClick={() => setAnchor(addDaysKey(anchor, 1))}>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {anchorState.own.length ? (
            <div className="mt-4 space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Your bookings</h3>
              {anchorState.own.map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-aviation-200 bg-aviation-50 px-3 py-2.5 text-sm">
                  <span>
                    <span className="font-mono font-semibold text-aviation-950">{b.booking_code}</span>{" "}
                    <span className="font-medium text-aviation-950">{b.title}</span>
                    {b.categoryName ? <span className="text-ink-muted"> · {b.categoryName}</span> : null}
                    <span className="block text-xs text-ink-muted">
                      {fmtTimeIST(b.starts_at)} – {fmtTimeIST(b.ends_at)} IST
                    </span>
                  </span>
                  <StatusBadge status={b.status} />
                </div>
              ))}
            </div>
          ) : null}

          {blockedOn(anchor).length ? (
            <ul className="mt-4 space-y-1.5 text-sm">
              {blockedOn(anchor).map((b) => (
                <li key={b.id} className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900">
                  <span className="font-semibold capitalize">{b.kind}</span>
                  {b.reason ? <> — {b.reason}</> : null}{" "}
                  <span className="text-xs">
                    ({fmtTimeIST(b.starts_at)} – {fmtTimeIST(b.ends_at)} IST)
                  </span>
                </li>
              ))}
            </ul>
          ) : null}

          <h3 className="mt-5 text-sm font-semibold uppercase tracking-wide text-ink-muted">
            {settings.default_duration}-minute slots
          </h3>
          {anchorState.slots.length === 0 ? (
            <p className="mt-2 rounded bg-surface-muted p-4 text-sm text-ink-muted">
              Closed on this day{overrideFor(anchor)?.note ? ` — ${overrideFor(anchor)?.note}` : ""}.
            </p>
          ) : (
            <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {anchorState.slots.map((slot) => {
                const mine = bookings.find(
                  (b) => slot.startISO < b.ends_at && slot.endISO > b.starts_at &&
                    !["cancelled", "no_show"].includes(b.status)
                );
                const label = mine
                  ? `Your booking ${mine.booking_code}`
                  : slot.status === "available"
                    ? "Available"
                    : slot.status === "booked"
                      ? "Booked"
                      : slot.status === "blocked"
                        ? "Unavailable / break"
                        : "Too soon to book";
                const cls = mine
                  ? "border-aviation-200 bg-aviation-50"
                  : slot.status === "available"
                    ? "border-emerald-200 bg-emerald-50"
                    : slot.status === "booked"
                      ? "border-rose-200 bg-rose-50"
                      : slot.status === "blocked"
                        ? "border-amber-200 bg-amber-50"
                        : "border-gray-200 bg-gray-50";
                return (
                  <li key={slot.startISO} className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${cls}`}>
                    <span className="font-medium text-aviation-950">{slot.label} IST</span>
                    <span className="text-xs font-semibold text-ink-secondary">{label}</span>
                  </li>
                );
              })}
            </ul>
          )}
          {anchor >= todayKey && anchorState.available > 0 ? (
            <Link href={`/workspace/book?date=${anchor}`} className={`${btnPrimary} mt-5`}>
              Book on this day
            </Link>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}
