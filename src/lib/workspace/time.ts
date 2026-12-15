import {
  AvailabilitySettings,
  AvailabilitySlotOverride,
  BlockedPeriod,
  ComputedSlot,
  DayAvailabilitySummary,
  PublicBusyWindow,
  WeekdayKey,
} from './types';

export const WORKSPACE_TIMEZONE = 'Asia/Kolkata';

const WEEKDAY_KEYS: WeekdayKey[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

export function timeToMinutes(timeStr: string): number {
  const parts = timeStr.trim().split(':');
  const h = parseInt(parts[0] || '0', 10);
  const m = parseInt(parts[1] || '0', 10);
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60 - 1, totalMinutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(timeStr: string): string {
  const [hStr, mStr] = timeStr.slice(0, 5).split(':');
  let h = parseInt(hStr || '0', 10);
  const m = mStr || '00';
  const suffix = h >= 12 ? 'PM' : 'AM';
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${h}:${m} ${suffix}`;
}

/**
 * Returns the current wall-clock date/time in Asia/Kolkata (IST),
 * independent of the host/server timezone.
 */
export function getNowIST(referenceDate: Date = new Date()): {
  dateStr: string;
  timeStr: string;
  minutes: number;
  utcMs: number;
} {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: WORKSPACE_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const parts = Object.fromEntries(fmt.formatToParts(referenceDate).map((p) => [p.type, p.value]));
  const dateStr = `${parts.year}-${parts.month}-${parts.day}`;
  const hour = parts.hour === '24' ? '00' : parts.hour;
  const timeStr = `${hour}:${parts.minute}`;
  return {
    dateStr,
    timeStr,
    minutes: timeToMinutes(timeStr),
    utcMs: referenceDate.getTime(),
  };
}

/**
 * Converts an IST calendar date (YYYY-MM-DD) and wall-clock time (HH:MM)
 * into a UTC Date object and ISO string.
 */
export function istDateTimeToUtc(dateStr: string, timeStr: string): Date {
  const cleanTime = timeStr.length === 5 ? `${timeStr}:00` : timeStr.slice(0, 8);
  return new Date(`${dateStr}T${cleanTime}+05:30`);
}

export function formatISTDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00+05:30`);
  if (isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: WORKSPACE_TIMEZONE,
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatISTTimestamp(isoStr: string | null | undefined): string {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return isoStr;
  return (
    new Intl.DateTimeFormat('en-IN', {
      timeZone: WORKSPACE_TIMEZONE,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(d) + ' IST'
  );
}

export function getDayKeyFromDateStr(dateStr: string): WeekdayKey {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return WEEKDAY_KEYS[dt.getUTCDay()];
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function getMonthDateRange(year: number, monthIndex0: number): {
  startDate: string;
  endDate: string;
  daysInMonth: number;
  firstWeekday: number;
} {
  const first = new Date(Date.UTC(year, monthIndex0, 1));
  const last = new Date(Date.UTC(year, monthIndex0 + 1, 0));
  return {
    startDate: first.toISOString().slice(0, 10),
    endDate: last.toISOString().slice(0, 10),
    daysInMonth: last.getUTCDate(),
    firstWeekday: first.getUTCDay(),
  };
}

export function getWeekDates(anchorDateStr: string): string[] {
  const [y, m, d] = anchorDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = dt.getUTCDay(); // 0=Sun
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(Date.UTC(y, m - 1, d + mondayOffset));
  return Array.from({ length: 7 }, (_, i) => {
    const cur = new Date(Date.UTC(monday.getUTCFullYear(), monday.getUTCMonth(), monday.getUTCDate() + i));
    return cur.toISOString().slice(0, 10);
  });
}

/**
 * Computes public-safe availability slots and status for a single IST date.
 */
export function computeDayAvailability(params: {
  dateStr: string;
  settings: AvailabilitySettings;
  override?: AvailabilitySlotOverride | null;
  blockedPeriods: BlockedPeriod[];
  bookedWindows: PublicBusyWindow[];
  durationMinutes?: number;
  now?: Date;
}): DayAvailabilitySummary {
  const {
    dateStr,
    settings,
    override,
    blockedPeriods,
    bookedWindows,
    durationMinutes = settings.default_duration_minutes || 60,
    now = new Date(),
  } = params;

  const nowIST = getNowIST(now);
  const dayBlocks = blockedPeriods.filter(
    (b) => dateStr >= b.start_date && dateStr <= b.end_date
  );
  const allDayBlock = dayBlocks.find((b) => b.all_day);

  const dayBookings = bookedWindows.filter((b) => b.booking_date === dateStr);

  if (allDayBlock) {
    return {
      date: dateStr,
      day_status: allDayBlock.block_type === 'HOLIDAY' ? 'HOLIDAY' : 'BLOCKED',
      available_count: 0,
      booked_count: dayBookings.length,
      max_bookings: 0,
      block_title: allDayBlock.title,
      working_window: null,
      breaks: [],
      slots: [],
    };
  }

  let enabled = false;
  let winStart = '09:00';
  let winEnd = '18:00';
  let breaks = [] as { start: string; end: string; label?: string }[];
  let maxBookings = settings.max_bookings_per_day;

  if (override) {
    enabled = override.is_available;
    winStart = (override.start_time || '09:00').slice(0, 5);
    winEnd = (override.end_time || '18:00').slice(0, 5);
    breaks = Array.isArray(override.break_periods) ? override.break_periods : [];
    if (override.max_bookings_override != null) {
      maxBookings = override.max_bookings_override;
    }
  } else {
    const dayKey = getDayKeyFromDateStr(dateStr);
    const dayCfg = settings.working_hours[dayKey];
    if (dayCfg && dayCfg.enabled) {
      enabled = true;
      winStart = dayCfg.start.slice(0, 5);
      winEnd = dayCfg.end.slice(0, 5);
      breaks = Array.isArray(dayCfg.breaks) ? dayCfg.breaks : [];
    }
  }

  if (!enabled) {
    return {
      date: dateStr,
      day_status: 'CLOSED',
      available_count: 0,
      booked_count: dayBookings.length,
      max_bookings: maxBookings,
      working_window: null,
      breaks: [],
      slots: [],
    };
  }

  const startMin = timeToMinutes(winStart);
  const endMin = timeToMinutes(winEnd);
  const step = Math.max(15, settings.slot_interval_minutes || 30);
  const dur = Math.max(15, durationMinutes);
  const minAdvanceCutoffMs = nowIST.utcMs + (settings.min_advance_hours || 0) * 3600 * 1000;
  const reachedDayCap = dayBookings.length >= maxBookings;

  const slots: ComputedSlot[] = [];
  let availableCount = 0;

  for (let s = startMin; s + dur <= endMin; s += step) {
    const e = s + dur;
    const sStr = minutesToTime(s);
    const eStr = minutesToTime(e);
    const label = `${formatTime12h(sStr)} – ${formatTime12h(eStr)}`;

    // Check breaks
    const hitsBreak = breaks.some((br) => {
      const bs = timeToMinutes(br.start);
      const be = timeToMinutes(br.end);
      return s < be && e > bs;
    });

    if (hitsBreak) {
      slots.push({ start_time: sStr, end_time: eStr, duration_minutes: dur, status: 'BREAK', label });
      continue;
    }

    // Check partial-day blocked periods
    const hitsPartialBlock = dayBlocks.some((blk) => {
      if (blk.all_day || !blk.start_time || !blk.end_time) return false;
      const bs = timeToMinutes(blk.start_time);
      const be = timeToMinutes(blk.end_time);
      return s < be && e > bs;
    });

    if (hitsPartialBlock) {
      slots.push({ start_time: sStr, end_time: eStr, duration_minutes: dur, status: 'BLOCKED', label });
      continue;
    }

    // Check booked overlap
    const hitsBooked = dayBookings.some((bk) => {
      const bs = timeToMinutes(bk.start_time);
      const be = timeToMinutes(bk.end_time);
      return s < be && e > bs;
    });

    if (hitsBooked) {
      slots.push({ start_time: sStr, end_time: eStr, duration_minutes: dur, status: 'BOOKED', label });
      continue;
    }

    // Check minimum advance booking notice (in IST)
    const slotStartUtcMs = istDateTimeToUtc(dateStr, sStr).getTime();
    if (slotStartUtcMs < minAdvanceCutoffMs) {
      slots.push({ start_time: sStr, end_time: eStr, duration_minutes: dur, status: 'PAST_NOTICE', label });
      continue;
    }

    if (reachedDayCap) {
      slots.push({ start_time: sStr, end_time: eStr, duration_minutes: dur, status: 'BLOCKED', label });
      continue;
    }

    availableCount += 1;
    slots.push({ start_time: sStr, end_time: eStr, duration_minutes: dur, status: 'AVAILABLE', label });
  }

  const dayStatus: DayAvailabilitySummary['day_status'] =
    reachedDayCap && availableCount === 0 ? 'FULL' : 'OPEN';

  return {
    date: dateStr,
    day_status: dayStatus,
    available_count: availableCount,
    booked_count: dayBookings.length,
    max_bookings: maxBookings,
    working_window: { start: winStart, end: winEnd },
    breaks,
    slots,
  };
}
