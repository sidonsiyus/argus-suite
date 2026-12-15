// Argus Workspace admin — shared helpers for admin pages/client components.
// No hooks and no browser APIs at module level, so server pages may import
// the constants/helpers too. All datetimes are IST (Asia/Kolkata, UTC+05:30).
import { istWallToUtc } from "@/lib/workspace/format";

export const thCls =
  "whitespace-nowrap px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-muted";
export const tdCls = "px-3 py-2.5 align-top text-sm text-ink";
export const tableWrapCls = "overflow-x-auto rounded-2xl border border-surface-border bg-white shadow-sm";
export const tableCls = "w-full min-w-[640px] border-collapse";
export const theadCls = "border-b border-surface-border bg-surface-muted/60";
export const rowCls = "border-b border-surface-border/70 last:border-0 hover:bg-surface-muted/40";

export const CHART_COLORS = [
  "#0b6e4f", "#2d5a50", "#b7791f", "#2563eb",
  "#e11d48", "#7c3aed", "#0891b2", "#65a30d",
];

export type Feedback = { kind: "ok" | "err"; msg: string } | null;

export function FeedbackBanner({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null;
  return (
    <div
      role="status"
      className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
        feedback.kind === "ok"
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-rose-200 bg-rose-50 text-rose-700"
      }`}
    >
      {feedback.msg}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      {message}
    </div>
  );
}

export function errMsg(e: any): string {
  if (!e) return "Something went wrong. Please try again.";
  return e.message ?? String(e);
}

/** "2026-12-15T17:00" (datetime-local, IST wall time) -> UTC ISO string. */
export function datetimeLocalToUtcISO(value: string): string | null {
  if (!value) return null;
  const [dateKey, time] = value.split("T");
  if (!dateKey || !time) return null;
  return istWallToUtc(dateKey, time.slice(0, 5)).toISOString();
}

/** UTC ISO -> "yyyy-mm-ddTHH:MM" IST wall time for datetime-local inputs. */
export function utcToDatetimeLocalIST(iso: string | null | undefined): string {
  if (!iso) return "";
  const shifted = new Date(new Date(iso).getTime() + 330 * 60_000);
  return shifted.toISOString().slice(0, 16);
}

export function clientName(p: { full_name?: string | null; email?: string | null } | null | undefined): string {
  if (!p) return "Unknown client";
  return p.full_name?.trim() || p.email || "Unknown client";
}

/** Insert a notification for a client (admin RLS permits this). Best-effort. */
export async function notifyClient(
  supabase: any,
  args: { userId: string; type: string; title: string; body?: string; link?: string }
): Promise<void> {
  try {
    await supabase.from("cw_notifications").insert({
      user_id: args.userId,
      type: args.type,
      title: args.title,
      body: args.body ?? null,
      link: args.link ?? null,
    });
  } catch {
    /* notification is best-effort; the underlying change already succeeded */
  }
}

/** Insert an activity-log row. Best-effort (never blocks the main action). */
export async function logActivity(
  supabase: any,
  args: {
    projectId?: string | null;
    bookingId?: string | null;
    clientId?: string | null;
    actorId?: string | null;
    type: string;
    description: string;
    visibility: "client" | "private";
  }
): Promise<void> {
  try {
    await supabase.from("cw_activity_logs").insert({
      project_id: args.projectId ?? null,
      booking_id: args.bookingId ?? null,
      client_id: args.clientId ?? null,
      actor_id: args.actorId ?? null,
      type: args.type,
      description: args.description,
      visibility: args.visibility,
    });
  } catch {
    /* best-effort */
  }
}
