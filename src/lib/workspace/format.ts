// Argus Workspace — IST date/time helpers + slot generation.
// Timestamps are stored in UTC; everything is displayed in Asia/Kolkata.
// IST is a fixed +05:30 offset (no DST), so wall-time <-> UTC conversion is exact.

import type {
  CwAvailabilityOverride,
  CwBlockedPeriod,
  CwCapacity,
  CwCategory,
  CwSettings,
} from "./types";
import { CW_TIMEZONE } from "./types";

const IST_OFFSET_MIN = 330;

export function fmtDateIST(iso: string | Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: CW_TIMEZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function fmtTimeIST(iso: string | Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: CW_TIMEZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

export function fmtDateTimeIST(iso: string | Date): string {
  return `${fmtDateIST(iso)}, ${fmtTimeIST(iso)} IST`;
}

/** yyyy-mm-dd for the given instant, in IST. */
export function istDateKey(d: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CW_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function addDaysKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/** JS weekday (0=Sun..6=Sat) for an IST date key. */
export function weekdayOfKey(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** UTC instant for an IST wall time "HH:MM[:SS]" on dateKey. */
export function istWallToUtc(dateKey: string, wall: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  const [hh, mm] = wall.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - IST_OFFSET_MIN * 60_000);
}

export function estimateUsage(
  category: Pick<CwCategory, "usage_per_30min"> | null | undefined,
  durationMinutes: number
): number {
  const per30 = category?.usage_per_30min ?? 5;
  return Math.ceil((per30 * durationMinutes) / 30);
}

/** Usage value as a percentage of total capacity, for display (e.g. "10%"). */
export function usagePct(value: number, totalCapacity: number): string {
  if (!totalCapacity || totalCapacity <= 0) return `${value}%`;
  const pct = (value / totalCapacity) * 100;
  return `${Number.isInteger(pct) ? pct : pct.toFixed(1)}%`;
}

export type CapacityState = "normal" | "approaching" | "low" | "exhausted";

export function capacityState(cap: CwCapacity): { state: CapacityState; usedPct: number; label: string } {
  const total = cap.total_capacity || 1;
  const usedPct = Math.min(100, Math.round(((cap.actual_usage + cap.reserved_capacity) / total) * 100));
  if (cap.available_capacity <= 0) return { state: "exhausted", usedPct, label: "Capacity exhausted" };
  if (usedPct >= cap.low_threshold_pct) return { state: "low", usedPct, label: "Low capacity" };
  if (usedPct >= cap.warn_threshold_pct) return { state: "approaching", usedPct, label: "Approaching capacity" };
  return { state: "normal", usedPct, label: "Capacity available" };
}

export interface CwSlot {
  startISO: string;
  endISO: string;
  label: string;
  status: "available" | "booked" | "blocked" | "past" | "closed";
}

export interface BookedRange {
  starts_at: string;
  ends_at: string;
  estimated_usage?: number | null;
  duration_minutes?: number | null;
}

/**
 * Generate candidate start slots for one IST date at the given duration.
 * A slot is available only if the whole session fits inside working hours,
 * does not overlap a booked range or blocked period, and respects the
 * minimum-advance rule. The database RPC re-validates all of this atomically.
 */
export function generateSlots(args: {
  dateKey: string;
  durationMinutes: number;
  settings: CwSettings;
  override?: CwAvailabilityOverride | null;
  blocked?: CwBlockedPeriod[];
  booked?: BookedRange[];
  now?: Date;
}): CwSlot[] {
  const { dateKey, durationMinutes, settings } = args;
  const now = args.now ?? new Date();
  const override = args.override ?? null;

  const isWorkingDay = settings.working_days.includes(weekdayOfKey(dateKey));
  const open = override ? override.is_open : isWorkingDay;
  if (!open) return [];

  const startWall = override?.work_start ?? settings.work_start;
  const endWall = override?.work_end ?? settings.work_end;
  const dayStart = istWallToUtc(dateKey, startWall);
  const dayEnd = istWallToUtc(dateKey, endWall);
  const interval = Math.max(5, settings.slot_interval_minutes || 30);
  const minStart = new Date(now.getTime() + settings.min_advance_hours * 3600_000);

  const overlaps = (s: Date, e: Date, rs: string, re: string) =>
    s < new Date(re) && e > new Date(rs);

  const slots: CwSlot[] = [];
  for (
    let t = dayStart.getTime();
    t + durationMinutes * 60_000 <= dayEnd.getTime();
    t += interval * 60_000
  ) {
    const s = new Date(t);
    const e = new Date(t + durationMinutes * 60_000);
    let status: CwSlot["status"] = "available";
    if (s < minStart) status = "past";
    else if ((args.blocked ?? []).some((b) => overlaps(s, e, b.starts_at, b.ends_at))) status = "blocked";
    else if ((args.booked ?? []).some((b) => overlaps(s, e, b.starts_at, b.ends_at))) status = "booked";
    slots.push({
      startISO: s.toISOString(),
      endISO: e.toISOString(),
      label: `${fmtTimeIST(s)} – ${fmtTimeIST(e)}`,
      status,
    });
  }
  return slots;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
