// Argus Workspace — shared UI primitives (emerald #062820 / warm white #FBFBFA).
import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, CalendarDays } from "lucide-react";
import { capacityState } from "@/lib/workspace/format";
import { BOOKING_STATUS_LABELS, PROJECT_STATUS_LABELS, type CwCapacity } from "@/lib/workspace/types";

export const inputCls =
  "w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm text-ink outline-none focus:border-aviation-600 focus:ring-2 focus:ring-aviation-100 disabled:opacity-50";
export const labelCls = "block text-xs font-semibold uppercase tracking-wide text-ink-muted mb-1";
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-aviation px-4 py-2 text-sm font-semibold text-white transition hover:bg-aviation-800 disabled:cursor-not-allowed disabled:opacity-50";
export const btnSecondary =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-surface-border bg-white px-4 py-2 text-sm font-semibold text-aviation-900 transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50";
export const btnDanger =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50";
export const btnSmall =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-surface-border bg-white px-3 py-1.5 text-xs font-semibold text-aviation-900 transition hover:bg-surface-muted disabled:opacity-50";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-surface-border bg-white p-5 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-aviation-950">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-ink-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <Card className="!p-4">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">{label}</div>
      <div className="mt-1 text-2xl font-bold text-aviation-950">{value}</div>
      {hint ? <div className="mt-0.5 text-xs text-ink-muted">{hint}</div> : null}
    </Card>
  );
}

const STATUS_STYLES: Record<string, string> = {
  confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  scheduled: "bg-sky-50 text-sky-700 border-sky-200",
  completed: "bg-aviation-50 text-aviation-800 border-aviation-200",
  in_progress: "bg-amber-50 text-amber-700 border-amber-200",
  requested: "bg-amber-50 text-amber-700 border-amber-200",
  awaiting_client: "bg-orange-50 text-orange-700 border-orange-200",
  under_review: "bg-violet-50 text-violet-700 border-violet-200",
  cancelled: "bg-rose-50 text-rose-700 border-rose-200",
  reschedule_requested: "bg-amber-50 text-amber-700 border-amber-200",
  cancel_requested: "bg-rose-50 text-rose-700 border-rose-200",
  no_show: "bg-gray-100 text-gray-600 border-gray-200",
};

export function StatusBadge({ status }: { status: string }) {
  const label = BOOKING_STATUS_LABELS[status] ?? PROJECT_STATUS_LABELS[status] ?? status;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
        STATUS_STYLES[status] ?? "bg-gray-100 text-gray-600 border-gray-200"
      }`}
    >
      {label}
    </span>
  );
}

export function CapacityBar({ capacity, compact = false }: { capacity: CwCapacity; compact?: boolean }) {
  const { state, usedPct, label } = capacityState(capacity);
  const barColor =
    state === "exhausted" || state === "low"
      ? "bg-rose-500"
      : state === "approaching"
        ? "bg-amber-500"
        : "bg-aviation-600";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-aviation-950">
          {capacity.available_capacity} of {capacity.total_capacity} units available
        </span>
        <span className="text-xs text-ink-muted">{label}</span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-muted">
        <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${usedPct}%` }} />
      </div>
      {!compact ? (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
          <span>Used: {capacity.actual_usage}</span>
          <span>Reserved: {capacity.reserved_capacity}</span>
          <span>Unit: {capacity.unit_label}</span>
          {capacity.next_reset_at ? (
            <span>Resets: {new Date(capacity.next_reset_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function SetupNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div className="text-sm text-amber-900">
          <p className="font-semibold">Argus Workspace is not connected to its database yet.</p>
          {!compact ? (
            <p className="mt-1">
              Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> and apply the
              migration in <code>supabase/migrations/</code> — see <code>ARGUS-WORKSPACE-SETUP.md</code>. Browsing works
              with seeded defaults; registration and booking activate once connected.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-surface-border bg-white p-8 text-center">
      <CalendarDays className="mx-auto h-8 w-8 text-aviation-300" />
      <p className="mt-3 font-semibold text-aviation-950">{title}</p>
      {hint ? <p className="mt-1 text-sm text-ink-muted">{hint}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function PublicHeader({ signedIn = false, isAdmin = false }: { signedIn?: boolean; isAdmin?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-surface-border bg-[#FBFBFA]/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/workspace" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-aviation text-sm font-bold text-white">A</span>
          <span className="leading-tight">
            <span className="block font-bold text-aviation-950">Argus Workspace</span>
            <span className="block text-[11px] text-ink-muted">Your Work, Powered by Claude.</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm font-medium text-ink-secondary md:flex">
          <Link href="/workspace/services" className="hover:text-aviation-800">Services</Link>
          <Link href="/workspace/availability" className="hover:text-aviation-800">Availability</Link>
          <Link href="/workspace/book" className="hover:text-aviation-800">Book a Session</Link>
        </nav>
        <div className="flex items-center gap-2">
          {signedIn ? (
            <>
              {isAdmin ? (
                <Link href="/workspace/admin" className={btnSecondary}>Admin</Link>
              ) : null}
              <Link href="/workspace/dashboard" className={btnPrimary}>Dashboard</Link>
            </>
          ) : (
            <>
              <Link href="/workspace/login" className={btnSecondary}>Client Login</Link>
              <Link href="/workspace/register" className={btnPrimary}>Register</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export interface NavItem {
  href: string;
  label: string;
}

export function PortalShell({
  title,
  nav,
  userLabel,
  children,
}: {
  title: string;
  nav: NavItem[];
  userLabel?: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:flex-row">
      <aside className="shrink-0 lg:w-56">
        <div className="rounded-2xl border border-surface-border bg-aviation p-4 text-white lg:sticky lg:top-20">
          <div className="text-sm font-bold">{title}</div>
          {userLabel ? <div className="mt-0.5 truncate text-xs text-aviation-200">{userLabel}</div> : null}
          <nav className="mt-4 flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-aviation-100 transition hover:bg-aviation-800 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}

export const CLIENT_NAV: NavItem[] = [
  { href: "/workspace/dashboard", label: "Dashboard" },
  { href: "/workspace/book", label: "Book a Session" },
  { href: "/workspace/calendar", label: "Calendar" },
  { href: "/workspace/bookings", label: "My Bookings" },
  { href: "/workspace/projects", label: "My Projects" },
  { href: "/workspace/files", label: "Files & Deliverables" },
  { href: "/workspace/notifications", label: "Notifications" },
  { href: "/workspace/profile", label: "Profile" },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/workspace/admin", label: "Overview" },
  { href: "/workspace/admin/calendar", label: "Booking Calendar" },
  { href: "/workspace/admin/bookings", label: "All Bookings" },
  { href: "/workspace/admin/usage", label: "Claude Usage" },
  { href: "/workspace/admin/clients", label: "Clients" },
  { href: "/workspace/admin/projects", label: "Projects" },
  { href: "/workspace/admin/logs", label: "Work Logs" },
  { href: "/workspace/admin/files", label: "File Management" },
  { href: "/workspace/admin/reports", label: "Reports" },
  { href: "/workspace/admin/notifications", label: "Notifications" },
  { href: "/workspace/admin/settings", label: "Settings" },
];
