"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type {
  CwAvailabilityOverride,
  CwBlockedPeriod,
  CwSettings,
} from "@/lib/workspace/types";
import {
  fmtDateIST,
  generateSlots,
  istDateKey,
  weekdayOfKey,
  type BookedRange,
} from "@/lib/workspace/format";
import { Card, btnPrimary, btnSmall } from "@/components/workspace/ui";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function AvailabilityClient({
  settings,
  bookedRanges,
  blockedPeriods,
  overrides,
}: {
  settings: CwSettings;
  bookedRanges: BookedRange[];
  blockedPeriods: CwBlockedPeriod[];
  overrides: CwAvailabilityOverride[];
}) {
  const todayKey = istDateKey();
  const [monthOffset, setMonthOffset] = useState(0);
  const [selected, setSelected] = useState<string>(todayKey);
  const [duration, setDuration] = useState<number>(settings.default_duration);

  const [ty, tm] = todayKey.split("-").map(Number);
  const viewDate = new Date(Date.UTC(ty, tm - 1 + monthOffset, 1));
  const vy = viewDate.getUTCFullYear();
  const vm = viewDate.getUTCMonth(); // 0-based
  const firstKey = `${vy}-${String(vm + 1).padStart(2, "0")}-01`;
  const daysInMonth = new Date(Date.UTC(vy, vm + 1, 0)).getUTCDate();
  const leadBlanks = weekdayOfKey(firstKey);

  const overrideFor = (dateKey: string) => overrides.find((o) => o.date === dateKey) ?? null;

  const dayInfo = useMemo(() => {
    const map = new Map<string, { total: number; available: number }>();
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${vy}-${String(vm + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const slots = generateSlots({
        dateKey,
        durationMinutes: duration,
        settings,
        override: overrideFor(dateKey),
        blocked: blockedPeriods,
        booked: bookedRanges,
      });
      map.set(dateKey, {
        total: slots.length,
        available: slots.filter((s) => s.status === "available").length,
      });
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vy, vm, daysInMonth, duration, settings, bookedRanges, blockedPeriods, overrides]);

  const selectedSlots = useMemo(
    () =>
      generateSlots({
        dateKey: selected,
        durationMinutes: duration,
        settings,
        override: overrideFor(selected),
        blocked: blockedPeriods,
        booked: bookedRanges,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selected, duration, settings, bookedRanges, blockedPeriods, overrides]
  );
  const selectedOverride = overrideFor(selected);

  return (
    <div className="grid gap-3 lg:grid-cols-5">
      <Card className="lg:col-span-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">
            {MONTHS[vm]} {vy}
          </h2>
          <div className="flex gap-1.5">
            <button
              type="button"
              aria-label="Previous month"
              disabled={monthOffset <= 0}
              onClick={() => setMonthOffset((v) => Math.max(0, v - 1))}
              className={btnSmall}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next month"
              disabled={monthOffset >= 2}
              onClick={() => setMonthOffset((v) => Math.min(2, v + 1))}
              className={btnSmall}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Session length</span>
          {settings.durations.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDuration(d)}
              className={`rounded-full border px-3 py-1 text-[13px] font-medium transition ${
                duration === d
                  ? "border-argus-400 bg-gradient-to-b from-argus-500 to-argus-600 text-white shadow-[0_0_20px_rgba(37,99,235,0.5)]"
                  : "border-white/15 bg-white/[0.04] text-white hover:border-argus-400/50 hover:bg-white/[0.06]"
              }`}
            >
              {d} min
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-1">{w}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: leadBlanks }).map((_, i) => (
            <div key={`blank-${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const d = i + 1;
            const dateKey = `${vy}-${String(vm + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const info = dayInfo.get(dateKey) ?? { total: 0, available: 0 };
            const isPast = dateKey < todayKey;
            const closed = info.total === 0;
            const full = !closed && info.available === 0;
            const isSelected = dateKey === selected;
            const cls = isPast
              ? "border-white/10 bg-white/[0.06] text-slate-400"
              : closed
                ? "border-white/10 bg-white/[0.03] text-slate-400"
                : full
                  ? "border-rose-400/30 bg-rose-400/10 text-rose-300"
                  : "border-argus-400/30 bg-argus-500/10 text-slate-100 hover:border-argus-400/60";
            return (
              <button
                key={dateKey}
                type="button"
                disabled={isPast}
                onClick={() => setSelected(dateKey)}
                className={`rounded-lg border px-1 py-2 text-sm font-semibold transition ${cls} ${
                  isSelected ? "shadow-[0_0_18px_rgba(37,99,235,0.45)] ring-2 ring-argus-400 ring-offset-2 ring-offset-[#05070d]" : ""
                } disabled:cursor-not-allowed`}
                aria-label={`${fmtDateIST(`${dateKey}T12:00:00+05:30`)}: ${
                  isPast ? "past" : closed ? "closed" : full ? "fully booked" : `${info.available} slots open`
                }`}
              >
                {d}
                <span className="block text-[10px] font-medium leading-tight">
                  {isPast ? "—" : closed ? "Closed" : full ? "Full" : `${info.available} open`}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded bg-argus-400" /> Slots available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded bg-rose-400/25" /> Fully booked / unavailable
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded bg-white/[0.08]" /> Closed
          </span>
        </div>
      </Card>

      <Card className="lg:col-span-2">
        <h2 className="text-base font-semibold text-white">{fmtDateIST(`${selected}T12:00:00+05:30`)}</h2>
        <p className="mt-1 text-sm text-slate-400">
          {duration}-minute slots, IST. Booked slots show no client details.
          {selectedOverride?.note ? <> Note: {selectedOverride.note}</> : null}
        </p>
        {selectedSlots.length === 0 ? (
          <p className="mt-4 rounded-xl bg-white/[0.03] p-4 text-sm text-slate-400">
            Closed on this day. Pick another date to see open slots.
          </p>
        ) : (
          <ul className="mt-4 space-y-1.5">
            {selectedSlots.map((slot) => (
              <li
                key={slot.startISO}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${
                  slot.status === "available"
                    ? "border-argus-400/30 bg-argus-500/10"
                    : slot.status === "booked"
                      ? "border-rose-400/30 bg-rose-400/10"
                      : "border-white/10 bg-white/[0.03]"
                }`}
              >
                <span className="font-medium text-white">{slot.label} IST</span>
                <span
                  className={`text-xs font-semibold ${
                    slot.status === "available"
                      ? "text-argus-300"
                      : slot.status === "booked"
                        ? "text-rose-300"
                        : "text-slate-400"
                  }`}
                >
                  {slot.status === "available"
                    ? "Available"
                    : slot.status === "booked"
                      ? "Booked"
                      : slot.status === "blocked"
                        ? "Unavailable"
                        : "Too soon"}
                </span>
              </li>
            ))}
          </ul>
        )}
        <Link href={`/workspace/book?date=${selected}`} className={`${btnPrimary} mt-5 w-full`}>
          Book a Session
        </Link>
        <p className="mt-2 text-center text-xs text-slate-400">
          Bookings open {settings.min_advance_hours} hours ahead · max {settings.max_bookings_per_day} sessions/day.
        </p>
      </Card>
    </div>
  );
}
