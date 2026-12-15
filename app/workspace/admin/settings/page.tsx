import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { normalizeCapacity } from "@/lib/workspace/data";
import { fmtDateTimeIST } from "@/lib/workspace/format";
import { DEFAULT_CAPACITY, DEFAULT_SETTINGS } from "@/lib/workspace/types";
import { CapacityBar, Card, PageTitle, btnSecondary } from "@/components/workspace/ui";
import SettingsClient from "./settings-client";
import { ErrorBanner } from "../shared";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  let error: string | null = null;
  let settings: any = DEFAULT_SETTINGS;
  let categories: any[] = [];
  let overrides: any[] = [];
  let blockedPeriods: any[] = [];
  let capacity = DEFAULT_CAPACITY;
  let usageSettings: any = null;
  try {
    const supabase = createClient();
    const [st, cat, ov, blocked, cap, usage] = await Promise.all([
      supabase.from("cw_settings").select("*").eq("id", 1).maybeSingle(),
      supabase.from("cw_categories").select("*").order("sort_order"),
      supabase.from("cw_availability_overrides").select("*").order("date", { ascending: false }).limit(200),
      supabase.from("cw_blocked_periods").select("*").order("starts_at", { ascending: false }).limit(200),
      supabase.rpc("cw_public_capacity"),
      supabase.from("cw_usage_settings").select("*").eq("id", 1).maybeSingle(),
    ]);
    error = [cat, ov, blocked].find((r) => r.error)?.error?.message ?? null;
    settings = st.data ?? DEFAULT_SETTINGS;
    categories = cat.data ?? [];
    overrides = ov.data ?? [];
    blockedPeriods = blocked.data ?? [];
    capacity = normalizeCapacity(cap.data);
    usageSettings = usage.data ?? null;
  } catch (e: any) {
    error = e?.message ?? "Could not load settings.";
  }

  return (
    <div>
      <PageTitle
        title="Settings"
        subtitle="Portal, booking rules, availability, categories and usage configuration."
      />
      <ErrorBanner message={error} />

      <Card className="mb-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-aviation-950">Claude usage summary</h2>
          <Link href="/workspace/admin/usage" className={btnSecondary}>
            Open usage management
          </Link>
        </div>
        <CapacityBar capacity={capacity} />
        <p className="mt-2 text-xs text-ink-muted">
          Reset period: {capacity.reset_period}
          {capacity.next_reset_at ? ` · next reset ${fmtDateTimeIST(capacity.next_reset_at)}` : ""}
          {usageSettings?.last_recorded_at
            ? ` · actual usage last recorded ${usageSettings.last_recorded_actual_pct}% on ${fmtDateTimeIST(usageSettings.last_recorded_at)}`
            : " · actual usage not recorded yet"}
          . Capacity, thresholds and reset rules are edited on the usage page.
        </p>
      </Card>

      <SettingsClient
        settings={settings}
        categories={categories}
        overrides={overrides}
        blockedPeriods={blockedPeriods}
      />
    </div>
  );
}
