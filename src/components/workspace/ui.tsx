// Argus Workspace — shared UI. Clean, professional blue theme:
// deep navy headings (#0B2A4A), blue-600 accent, soft blue-tinted
// backgrounds, white cards with subtle borders and soft shadows.
import Link from "next/link";
import type { ReactNode } from "react";
import { LogoutButton } from "@/components/workspace/logout-button";
import { capacityState, usagePct } from "@/lib/workspace/format";
import { BOOKING_STATUS_LABELS, PROJECT_STATUS_LABELS, type CwCapacity } from "@/lib/workspace/types";

export const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-argus-500 focus:ring-2 focus:ring-argus-100 disabled:opacity-50";
export const labelCls = "mb-1 block text-[13px] font-medium text-slate-700";
export const btnPrimary =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-argus-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-argus-700 focus:outline-none focus:ring-2 focus:ring-argus-300 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50";
export const btnSecondary =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-argus-900 shadow-sm transition hover:border-argus-300 hover:bg-argus-50 focus:outline-none focus:ring-2 focus:ring-argus-200 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50";
export const btnDanger =
  "inline-flex items-center justify-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-[13px] font-medium text-rose-700 transition hover:bg-rose-50 disabled:opacity-50";
export const btnSmall =
  "inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[13px] font-medium text-argus-900 shadow-sm transition hover:border-argus-300 hover:bg-argus-50 disabled:opacity-50";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(11,42,74,0.06)] ${className}`}>
      {children}
    </div>
  );
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-argus-900">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-[0_1px_3px_rgba(11,42,74,0.06)]">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-bold leading-none text-argus-900">{value}</div>
      {hint ? <div className="mt-1.5 text-xs text-slate-500">{hint}</div> : null}
    </div>
  );
}

const STATUS_PILL: Record<string, string> = {
  confirmed: "border-argus-200 bg-argus-50 text-argus-700",
  scheduled: "border-sky-200 bg-sky-50 text-sky-700",
  completed: "border-slate-200 bg-slate-100 text-slate-600",
  in_progress: "border-amber-200 bg-amber-50 text-amber-700",
  requested: "border-amber-200 bg-amber-50 text-amber-700",
  awaiting_client: "border-orange-200 bg-orange-50 text-orange-700",
  under_review: "border-violet-200 bg-violet-50 text-violet-700",
  cancelled: "border-rose-200 bg-rose-50 text-rose-700",
  reschedule_requested: "border-amber-200 bg-amber-50 text-amber-700",
  cancel_requested: "border-rose-200 bg-rose-50 text-rose-700",
  no_show: "border-slate-200 bg-slate-50 text-slate-500",
};

export function StatusBadge({ status }: { status: string }) {
  const label = BOOKING_STATUS_LABELS[status] ?? PROJECT_STATUS_LABELS[status] ?? status;
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${STATUS_PILL[status] ?? "border-slate-200 bg-slate-50 text-slate-600"}`}
    >
      {label}
    </span>
  );
}

export function CapacityBar({ capacity, compact = false }: { capacity: CwCapacity; compact?: boolean }) {
  const { state, usedPct, label } = capacityState(capacity);
  const barColor =
    state === "exhausted" || state === "low" ? "bg-rose-500" : state === "approaching" ? "bg-amber-500" : "bg-argus-600";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-slate-600">
          <strong className="text-base font-bold text-argus-900">
            {usagePct(capacity.available_capacity, capacity.total_capacity)}
          </strong>{" "}
          of weekly Claude allowance available
        </span>
        <span className="text-xs font-medium text-slate-500">{label}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-argus-100">
        <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${usedPct}%` }} />
      </div>
      {!compact ? (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
          <span>Used: {usagePct(capacity.actual_usage, capacity.total_capacity)}</span>
          <span>Reserved: {usagePct(capacity.reserved_capacity, capacity.total_capacity)}</span>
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
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <span className="font-semibold">Not connected to the database yet.</span>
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
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center">
      <p className="text-sm font-semibold text-argus-900">{title}</p>
      {hint ? <p className="mt-1 text-[13px] text-slate-500">{hint}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export function PublicHeader({ signedIn = false, isAdmin = false }: { signedIn?: boolean; isAdmin?: boolean }) {
  return (
    <header className="border-b border-slate-200 bg-white/90 shadow-[0_1px_2px_rgba(11,42,74,0.04)] backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/workspace" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-argus-600 text-sm font-bold text-white shadow-sm">
            A
          </span>
          <span className="leading-tight">
            <span className="block text-[15px] font-bold tracking-tight text-argus-900">Argus Workspace</span>
            <span className="block text-[11px] font-medium text-slate-500">Your Work, Powered by Claude</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm font-medium text-slate-600">
          <Link href="/workspace/services" className="rounded-lg px-3 py-1.5 transition hover:bg-argus-50 hover:text-argus-700">
            Services
          </Link>
          <Link href="/workspace/availability" className="rounded-lg px-3 py-1.5 transition hover:bg-argus-50 hover:text-argus-700">
            Availability
          </Link>
          <Link href="/workspace/book" className="rounded-lg px-3 py-1.5 transition hover:bg-argus-50 hover:text-argus-700">
            Book
          </Link>
          {signedIn && isAdmin ? (
            <Link
              href="/workspace/admin"
              className="ml-1 rounded-lg bg-argus-600 px-3.5 py-1.5 font-semibold text-white shadow-sm transition hover:bg-argus-700"
            >
              Admin
            </Link>
          ) : null}
          {signedIn && isAdmin ? <LogoutButton /> : null}
          {!(signedIn && isAdmin) ? (
            <Link
              href="/workspace/login"
              className="ml-1 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 font-semibold text-argus-900 shadow-sm transition hover:border-argus-300 hover:bg-argus-50"
            >
              Admin login
            </Link>
          ) : null}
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
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-5 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-[0_1px_3px_rgba(11,42,74,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-base font-bold tracking-tight text-argus-900">{title}</span>
            {userLabel ? <span className="truncate text-[13px] text-slate-500">{userLabel}</span> : null}
          </div>
          <LogoutButton />
        </div>
        <nav className="mt-2.5 flex flex-wrap gap-1 text-sm font-medium">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-2.5 py-1.5 text-slate-600 transition hover:bg-argus-50 hover:text-argus-700"
            >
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
  { href: "/workspace/book", label: "Book" },
  { href: "/workspace/availability", label: "Availability" },
  { href: "/workspace/services", label: "Services" },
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
