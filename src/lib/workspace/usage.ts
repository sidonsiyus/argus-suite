import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getServiceOrServerClient } from './auth';
import { CapacitySummary, UsageStatusLevel } from './types';

import {
  DEFAULT_CAPACITY_SUMMARY,
  calculateEstimatedUsage,
  computeUsageStatusLevel,
  withTimeout,
} from './constants';
export {
  DEFAULT_CAPACITY_SUMMARY,
  calculateEstimatedUsage,
  computeUsageStatusLevel,
};

export async function getCapacitySummary(): Promise<CapacitySummary> {
  if (!isSupabaseConfigured()) return DEFAULT_CAPACITY_SUMMARY;
  try {
    const supabase = createClient();
    const rpcRes = await withTimeout(
      supabase.rpc('cw_get_capacity_summary'),
      3000,
      { data: null, error: { message: 'timeout' } } as any
    );

    if (!rpcRes.error && rpcRes.data) {
      return {
        ...DEFAULT_CAPACITY_SUMMARY,
        ...(rpcRes.data as Partial<CapacitySummary>),
      };
    }

    // Only attempt table fallback if RPC was missing (not on network/fetch timeout)
    const errMsg = String(rpcRes.error?.message || '').toLowerCase();
    if (errMsg.includes('fetch failed') || errMsg.includes('timeout')) {
      return DEFAULT_CAPACITY_SUMMARY;
    }

    const db = getServiceOrServerClient();
    const [settingsRes, reservationsRes] = await Promise.all([
      withTimeout(db.from('claude_usage_settings').select('*').eq('id', 'default').maybeSingle(), 2500, { data: null } as any),
      withTimeout(db.from('claude_usage_reservations').select('reserved_units').eq('status', 'ACTIVE'), 2500, { data: null } as any),
    ]);

    const settings = settingsRes.data;
    const reservations = reservationsRes.data;
    if (!settings) return DEFAULT_CAPACITY_SUMMARY;
    const reserved = (reservations || []).reduce((sum: number, r: any) => sum + Number(r.reserved_units || 0), 0);
    const total = Number(settings.total_capacity || 0);
    const actual = Number(settings.actual_consumed || 0);
    const { available, usedPct, status } = computeUsageStatusLevel(
      total,
      actual,
      reserved,
      Number(settings.approaching_threshold_pct || 70),
      Number(settings.low_threshold_pct || 90)
    );

    return {
      unit_label: settings.unit_label || 'Claude Units',
      total_capacity: total,
      actual_consumed: actual,
      reserved_capacity: reserved,
      available_capacity: available,
      used_percentage: usedPct,
      default_allocation_per_hour: Number(settings.default_allocation_per_hour || 10),
      approaching_threshold_pct: Number(settings.approaching_threshold_pct || 70),
      low_threshold_pct: Number(settings.low_threshold_pct || 90),
      reset_period: settings.reset_period || 'MONTHLY',
      reset_at: settings.reset_at,
      last_reset_at: settings.last_reset_at,
      notes: settings.notes,
      status_level: status,
    };
  } catch {
    return DEFAULT_CAPACITY_SUMMARY;
  }
}
