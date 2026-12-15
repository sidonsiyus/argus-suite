// Argus Workspace admin — shared helpers for admin pages/client components.
// No hooks and no browser APIs at module level, so server pages may import
// the constants/helpers too. All datetimes are IST (Asia/Kolkata, UTC+05:30).
import { istWallToUtc } from "@/lib/workspace/format";

export const thCls =
  "whitespace-nowrap px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500";
export const tdCls = "px-3 py-2.5 align-top text-sm text-slate-800";
export const tableWrapCls =
  "overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(11,42,74,0.06)]";
export const tableCls = "w-full min-w-[640px] border-collapse";
export const theadCls = "border-b border-slate-200 bg-argus-50";
export const rowCls = "border-b border-slate-100 last:border-0 transition hover:bg-argus-50/60";

export const CHART_COLORS = [
  "#2563eb", "#0b2a4a", "#b7791f", "#0891b2",
  "#e11d48", "#7c3aed", "#0ea5e9", "#64748b",
];

export type Feedback = { kind: "ok" | "err"; msg: string } | null;

export function FeedbackBanner({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null;
  return (
    <div
      role="status"
      className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
        feedback.kind === "ok"
          ? "border-argus-200 bg-argus-50 text-argus-800"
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
