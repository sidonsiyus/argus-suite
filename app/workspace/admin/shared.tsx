// Argus Workspace admin — shared helpers for admin pages/client components.
// No hooks and no browser APIs at module level, so server pages may import
// the constants/helpers too. All datetimes are IST (Asia/Kolkata, UTC+05:30).
import { istWallToUtc } from "@/lib/workspace/format";

export const thCls =
  "whitespace-nowrap px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400";
export const tdCls = "px-3 py-2.5 align-top text-sm text-slate-200";
export const tableWrapCls =
  "overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.04] shadow-[0_8px_30px_rgba(0,0,0,0.35)]";
export const tableCls = "w-full min-w-[640px] border-collapse";
export const theadCls = "border-b border-white/10 bg-argus-500/10";
export const rowCls = "border-b border-white/[0.06] last:border-0 transition hover:bg-white/[0.05]";

export const CHART_COLORS = [
  "#60a5fa", "#93c5fd", "#fbbf24", "#22d3ee",
  "#fb7185", "#a78bfa", "#38bdf8", "#94a3b8",
];

export type Feedback = { kind: "ok" | "err"; msg: string } | null;

export function FeedbackBanner({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null;
  return (
    <div
      role="status"
      className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
        feedback.kind === "ok"
          ? "border-argus-400/30 bg-argus-500/10 text-slate-100"
          : "border-rose-400/30 bg-rose-400/10 text-rose-300"
      }`}
    >
      {feedback.msg}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <div role="alert" className="mb-4 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">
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
