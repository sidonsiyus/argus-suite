import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getServiceOrServerClient } from './auth';
import {
  AvailabilitySettings,
  AvailabilitySlotOverride,
  BlockedPeriod,
  DayAvailabilitySummary,
  PublicBusyWindow,
  WeeklySchedule,
  WorkCategory,
} from './types';
import { addDaysToDateStr, computeDayAvailability, getNowIST } from './time';

import {
  DEFAULT_AVAILABILITY_SETTINGS,
  DEFAULT_WEEKLY_SCHEDULE,
  DEFAULT_WORK_CATEGORIES,
  withTimeout,
} from './constants';
export { DEFAULT_AVAILABILITY_SETTINGS, DEFAULT_WEEKLY_SCHEDULE, DEFAULT_WORK_CATEGORIES };

export async function getAvailabilitySettings(): Promise<AvailabilitySettings> {
  if (!isSupabaseConfigured()) return DEFAULT_AVAILABILITY_SETTINGS;
  try {
    const supabase = createClient();
    const { data, error } = await withTimeout(
      supabase.from('availability_settings').select('*').eq('id', 'default').maybeSingle(),
      3000,
      { data: null, error: null } as any
    );

    if (error || !data) return DEFAULT_AVAILABILITY_SETTINGS;
    return {
      ...DEFAULT_AVAILABILITY_SETTINGS,
      ...data,
      working_hours: (data.working_hours as WeeklySchedule) || DEFAULT_WEEKLY_SCHEDULE,
      allowed_durations: Array.isArray(data.allowed_durations)
        ? data.allowed_durations
        : DEFAULT_AVAILABILITY_SETTINGS.allowed_durations,
    };
  } catch {
    return DEFAULT_AVAILABILITY_SETTINGS;
  }
}

export async function getWorkCategories(includeInactive = false): Promise<WorkCategory[]> {
  if (!isSupabaseConfigured()) return DEFAULT_WORK_CATEGORIES;
  try {
    const db = includeInactive ? getServiceOrServerClient() : createClient();
    let query = db.from('work_categories').select('*').order('sort_order', { ascending: true });
    if (!includeInactive) {
      query = query.eq('is_active', true);
    }
    const { data, error } = await withTimeout(query, 3000, { data: null, error: { message: 'timeout' } } as any);
    if (error || !data || data.length === 0) return DEFAULT_WORK_CATEGORIES;
    return data as WorkCategory[];
  } catch {
    return DEFAULT_WORK_CATEGORIES;
  }
}

export async function getPublicAvailabilityRange(params: {
  startDate?: string;
  endDate?: string;
  durationMinutes?: number;
}): Promise<{
  settings: AvailabilitySettings;
  days: DayAvailabilitySummary[];
  blockedPeriods: BlockedPeriod[];
  overrides: AvailabilitySlotOverride[];
}> {
  const nowIST = getNowIST();
  const startDate = params.startDate || nowIST.dateStr;
  const endDate = params.endDate || addDaysToDateStr(startDate, 30);

  const settings = await getAvailabilitySettings();
  if (!isSupabaseConfigured()) {
    return { settings, days: [], blockedPeriods: [], overrides: [] };
  }

  const supabase = createClient();

  const [overridesRes, blockedRes, busyRes] = await Promise.all([
    withTimeout(
      supabase.from('availability_slots').select('*').gte('slot_date', startDate).lte('slot_date', endDate),
      3000,
      { data: [] } as any
    ),
    withTimeout(
      supabase.from('blocked_periods').select('*').lte('start_date', endDate).gte('end_date', startDate).order('start_date', { ascending: true }),
      3000,
      { data: [] } as any
    ),
    withTimeout(
      supabase.rpc('cw_get_booked_windows', { p_start_date: startDate, p_end_date: endDate }),
      3000,
      { data: [] } as any
    ),
  ]);

  const overrides = overridesRes.data || [];
  const blocked = blockedRes.data || [];
  const busyWindows = busyRes.data || [];

  const overrideMap = new Map<string, AvailabilitySlotOverride>();
  (overrides || []).forEach((o: any) => overrideMap.set(o.slot_date, o));

  const blockedList = (blocked || []) as BlockedPeriod[];
  const busyList = (busyWindows || []) as PublicBusyWindow[];
  const duration = params.durationMinutes || settings.default_duration_minutes;

  const days: DayAvailabilitySummary[] = [];
  let cursor = startDate;
  let guard = 0;
  while (cursor <= endDate && guard < 62) {
    days.push(
      computeDayAvailability({
        dateStr: cursor,
        settings,
        override: overrideMap.get(cursor) || null,
        blockedPeriods: blockedList,
        bookedWindows: busyList,
        durationMinutes: duration,
      })
    );
    cursor = addDaysToDateStr(cursor, 1);
    guard += 1;
  }

  return {
    settings,
    days,
    blockedPeriods: blockedList,
    overrides: (overrides || []) as AvailabilitySlotOverride[],
  };
}
