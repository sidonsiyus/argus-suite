// Argus Workspace — server data access for public/shared reads.
// Every function degrades to seeded defaults + configured:false when Supabase
// env vars are absent, so pages render a clear setup state instead of 500s.
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  DEFAULT_CAPACITY,
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  type CwAvailabilityOverride,
  type CwBlockedPeriod,
  type CwCapacity,
  type CwCategory,
  type CwSettings,
} from "./types";
import type { BookedRange } from "./format";

export interface PublicWorkspaceData {
  configured: boolean;
  settings: CwSettings;
  categories: CwCategory[];
  capacity: CwCapacity;
  bookedRanges: BookedRange[];
  blockedPeriods: CwBlockedPeriod[];
  overrides: CwAvailabilityOverride[];
}

function fallbackCategories(): CwCategory[] {
  const now = new Date(0).toISOString();
  return DEFAULT_CATEGORIES.map((c, i) => ({
    ...c,
    id: `default-${i}`,
    is_active: true,
    created_at: now,
    updated_at: now,
  }));
}

export async function getPublicWorkspaceData(daysAhead = 62): Promise<PublicWorkspaceData> {
  const base: PublicWorkspaceData = {
    configured: false,
    settings: DEFAULT_SETTINGS,
    categories: fallbackCategories(),
    capacity: DEFAULT_CAPACITY,
    bookedRanges: [],
    blockedPeriods: [],
    overrides: [],
  };
  if (!isSupabaseConfigured()) return base;
  try {
    const supabase = createClient();
    const from = new Date(Date.now() - 24 * 3600_000).toISOString();
    const to = new Date(Date.now() + daysAhead * 24 * 3600_000).toISOString();
    const [settingsRes, categoriesRes, capacityRes, bookedRes, blockedRes, overridesRes] =
      await Promise.all([
        supabase.from("cw_settings").select("*").eq("id", 1).maybeSingle(),
        supabase.from("cw_categories").select("*").eq("is_active", true).order("sort_order"),
        supabase.rpc("cw_public_capacity"),
        supabase
          .from("cw_public_booked_ranges")
          .select("starts_at, ends_at, estimated_usage, duration_minutes")
          .gte("ends_at", from)
          .lte("starts_at", to),
        supabase
          .from("cw_public_blocked_periods")
          .select("*")
          .gte("ends_at", from)
          .lte("starts_at", to),
        supabase.from("cw_availability_overrides").select("*").gte("date", from.slice(0, 10)),
      ]);
    return {
      configured: true,
      settings: (settingsRes.data as CwSettings) ?? DEFAULT_SETTINGS,
      categories: categoriesRes.data?.length ? (categoriesRes.data as CwCategory[]) : fallbackCategories(),
      capacity: normalizeCapacity(capacityRes.data),
      bookedRanges: (bookedRes.data as BookedRange[]) ?? [],
      blockedPeriods: (blockedRes.data as CwBlockedPeriod[]) ?? [],
      overrides: (overridesRes.data as CwAvailabilityOverride[]) ?? [],
    };
  } catch {
    return { ...base, configured: true };
  }
}

export function normalizeCapacity(raw: any): CwCapacity {
  const row = Array.isArray(raw) ? raw[0] : raw;
  if (!row) return DEFAULT_CAPACITY;
  const total = Number(row.total_capacity ?? DEFAULT_CAPACITY.total_capacity);
  const actual = Number(row.actual_usage ?? 0);
  const reserved = Number(row.reserved_capacity ?? 0);
  return {
    total_capacity: total,
    actual_usage: actual,
    reserved_capacity: reserved,
    available_capacity: Number(row.available_capacity ?? total - actual - reserved),
    unit_label: row.unit_label ?? DEFAULT_CAPACITY.unit_label,
    reset_period: row.reset_period ?? "weekly",
    next_reset_at: row.next_reset_at ?? null,
    warn_threshold_pct: Number(row.warn_threshold_pct ?? 70),
    low_threshold_pct: Number(row.low_threshold_pct ?? 90),
  };
}
