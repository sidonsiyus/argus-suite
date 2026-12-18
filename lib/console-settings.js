"use client";

// Instructor Console settings (2026-12-17) — console_settings key/value
// table (faculty-only RLS). Class/semester config + email signature override.
import { supabase, supabaseConfigured } from "@/lib/supabase";

export const DEFAULT_CLASS_CONFIG = {
  programme: "B.Sc Aeronautical Science",
  classLabel: "II-A",
  semester: "Sem IV",
  term: "Even Semester",
  academicYear: "2026–27",
  classIncharge: "Siddarth J",
  cohortCode: "AERO-2025-28",
};

export async function getConsoleSettings() {
  const out = { class_config: { ...DEFAULT_CLASS_CONFIG }, signature: "", theme: "" };
  if (!supabaseConfigured || !supabase) return out;
  const { data, error } = await supabase.from("console_settings").select("key, value");
  if (error) throw error;
  for (const row of data || []) {
    if (row.key === "class_config") out.class_config = { ...DEFAULT_CLASS_CONFIG, ...(row.value || {}) };
    if (row.key === "signature") out.signature = row.value?.text || "";
    if (row.key === "theme") out.theme = row.value?.mode || "";
  }
  return out;
}

export async function saveConsoleSetting(key, value) {
  const { data: auth } = await supabase.auth.getUser();
  const { error } = await supabase.from("console_settings").upsert(
    { key, value, updated_by: auth?.user?.id ?? null, updated_at: new Date().toISOString() },
    { onConflict: "key" }
  );
  if (error) throw error;
}
