// Argus Workspace — minimal shared UI. Small, plain, straight to the point.
import Link from "next/link";
import type { ReactNode } from "react";
import { capacityState } from "@/lib/workspace/format";
import { BOOKING_STATUS_LABELS, PROJECT_STATUS_LABELS, type CwCapacity } from "@/lib/workspace/types";

export const inputCls =
  "w-full rounded border border-surface-border bg-white px-2 py-1.5 text-[13px] text-ink outline-none focus:border-aviation-600 disabled:opacity-50";
export const labelCls = "mb-0.5 block text-xs text-ink-muted";
export const btnPrimary =
  "inline-flex items-center justify-center gap-1.5 rounded bg-aviation px-3 py-1.5 text-[13px] font-medium text-white hover:bg-aviation-800 disabled:cursor-not-allowed disabled:opacity-50";
export const btnSecondary =
  "inline-flex items-center justify-center gap-1.5 rounded border border-surface-border bg-white px-3 py-1.5 text-[13px] font-medium text-aviation-900 hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50";
export const btnDanger =
  "inline-flex items-center justify-center gap-1 rounded border border-rose-200 bg-white px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50";
export const btnSmall =
  "inline-flex items-center justify-center gap-1 rounded border border-surface-border bg-white px-2 py-1 text-xs font-medium text-aviation-900 hover:bg-surface-muted disabled:opacity-50";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded border border-surface-border bg-white p-3 ${className}`}>{children}</div>;
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div>
        <h1 className="text-base font-semibold text-aviation-950">{title}</h1>
        {subtitle ? <p className="text-xs text-ink-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded border border-surface-border bg-white px-3 py-2">
      <span className="text-base font-semibold text-aviation-950">{value}</span>{" "}
      <span className="text-xs text-ink-muted">{label}</span>
      {hint ? <div className="text-[11px] text-ink-muted">{hint}</div> : null}
    </div>
  );
}

const STATUS_TEXT: Record<string, string> = {
  confirmed: "text-emerald-700",
  scheduled: "text-sky-700",
  completed: "text-aviation-800",
  in_progress: "text-amber-700",
  requested: "text-amber-700",
  awaiting_client: "text-orange-700",
  under_review: "text-violet-700",
  cancelled: "text-rose-700",
  reschedule_requested: "text-amber-700",
  cancel_requested: "text-rose-700",
  no_show: "text-gray-500",
};

export function StatusBadge({ status }: { status: string }) {
  const label = BOOKING_STATUS_LABELS[status] ?? PROJECT_STATUS_LABELS[status] ?? status;
  return <span className={`text-xs font-medium ${STATUS_TEXT[status] ?? "text-gray-600"}`}>{label}</span>;
}

export function CapacityBar({ capacity, compact = false }: { capacity: CwCapacity; compact?: boolean }) {
  const { state, usedPct, label } = capacityState(capacity);
  const barColor =
    state === "exhausted" || state === "low" ? "bg-rose-500" : state === "approaching" ? "bg-amber-500" : "bg-aviation-600";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-[13px]">
        <span className="text-aviation-950">
          <strong className="font-semibold">{capacity.available_capacity}</strong> of {capacity.total_capacity} units available
        </span>
        <span className="text-xs text-ink-muted">{label}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded bg-surface-muted">
        <div className={`h-full ${barColor}`} style={{ width: `${usedPct}%` }} />
      </div>
      {!compact ? (
        <div className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-ink-muted">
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
    <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
      <span className="font-medium">Not connected to the database yet.</span>
      {!compact ? (
        <span>
          {" "}
          Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> and apply the migration in{" "}
          <code>supabase/migrations/</code> — see <code>ARGUS-WORKSPACE-SETUP.md</code>.
        </span>
      ) : null}
    </div>
  );
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="rounded border border-dashed border-surface-border bg-white px-3 py-4 text-center">
      <p className="text-[13px] font-medium text-aviation-950">{title}</p>
      {hint ? <p className="mt-0.5 text-xs text-ink-muted">{hint}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function PublicHeader({ signedIn = false, isAdmin = false }: { signedIn?: boolean; isAdmin?: boolean }) {
  return (
    <header className="border-b border-surface-border bg-[#FBFBFA]">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2">
        <Link href="/workspace" className="text-sm font-semibold text-aviation-950">
          Argus Workspace
        </Link>
        <nav className="flex items-center gap-3 text-[13px] text-ink-secondary">
          <Link href="/workspace/services" className="hover:text-aviation-800">Services</Link>
          <Link href="/workspace/availability" className="hover:text-aviation-800">Availability</Link>
          <Link href="/workspace/book" className="hover:text-aviation-800">Book</Link>
          {signedIn ? (
            <>
              {isAdmin ? <Link href="/workspace/admin" className="hover:text-aviation-800">Admin</Link> : null}
              <Link href="/workspace/dashboard" className="font-medium text-aviation-900 hover:underline">Dashboard</Link>
            </>
          ) : (
            <>
              <Link href="/workspace/login" className="hover:text-aviation-800">Login</Link>
              <Link href="/workspace/register" className="font-medium text-aviation-900 hover:underline">Register</Link>
            </>
          )}
        </nav>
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
    <div className="mx-auto max-w-5xl px-4 py-4">
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-surface-border pb-2">
        <span className="text-[13px] font-semibold text-aviation-950">{title}</span>
        {userLabel ? <span className="truncate text-xs text-ink-muted">{userLabel}</span> : null}
        <nav className="flex flex-wrap gap-x-3 gap-y-1 text-[13px]">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="text-ink-secondary hover:text-aviation-800 hover:underline">
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <main className="min-w-0">{children}</main>
    </div>
  );
}

export const CLIENT_NAV: NavItem[] = [
  { href: "/workspace/dashboard", label: "Dashboard" },
  { href: "/workspace/book", label: "Book" },
  { href: "/workspace/calendar", label: "Calendar" },
  { href: "/workspace/bookings", label: "Bookings" },
  { href: "/workspace/projects", label: "Projects" },
  { href: "/workspace/files", label: "Files" },
  { href: "/workspace/notifications", label: "Notifications" },
  { href: "/workspace/profile", label: "Profile" },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/workspace/admin", label: "Overview" },
  { href: "/workspace/admin/calendar", label: "Calendar" },
  { href: "/workspace/admin/bookings", label: "Bookings" },
  { href: "/workspace/admin/usage", label: "Usage" },
  { href: "/workspace/admin/clients", label: "Clients" },
  { href: "/workspace/admin/projects", label: "Projects" },
  { href: "/workspace/admin/logs", label: "Logs" },
  { href: "/workspace/admin/files", label: "Files" },
  { href: "/workspace/admin/reports", label: "Reports" },
  { href: "/workspace/admin/notifications", label: "Notifications" },
  { href: "/workspace/admin/settings", label: "Settings" },
];
