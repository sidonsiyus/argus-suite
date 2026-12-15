// Argus Workspace — shared UI. Dark Grok / SpaceX-AI inspired theme:
// near-black background, deep navy panels, electric-blue accent with a
// subtle glow, thin white/10 borders, uppercase letterspaced labels.
import Link from "next/link";
import type { ReactNode } from "react";
import { LogoutButton } from "@/components/workspace/logout-button";
import { capacityState, usagePct } from "@/lib/workspace/format";
import { BOOKING_STATUS_LABELS, PROJECT_STATUS_LABELS, type CwCapacity } from "@/lib/workspace/types";

export const inputCls =
  "w-full rounded-lg border border-white/10 bg-[#0a0e17]/80 px-3 py-2 text-sm text-slate-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] outline-none transition duration-200 placeholder:text-slate-500 hover:border-white/20 focus:border-argus-400 focus:ring-2 focus:ring-argus-500/30 disabled:opacity-50";
export const labelCls = "mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400";
export const btnPrimary =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-b from-argus-500 to-argus-600 px-4 py-2 text-sm font-semibold text-white shadow-[0_0_18px_rgba(37,99,235,0.35)] transition duration-200 hover:from-argus-400 hover:to-argus-500 hover:shadow-[0_0_28px_rgba(59,130,246,0.55)] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-argus-400/60 focus:ring-offset-2 focus:ring-offset-[#05070d] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none";
export const btnSecondary =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.03] px-4 py-2 text-sm font-semibold text-slate-100 backdrop-blur transition duration-200 hover:border-argus-400/60 hover:bg-argus-500/10 hover:text-white hover:shadow-[0_0_20px_rgba(37,99,235,0.25)] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-argus-400/50 focus:ring-offset-2 focus:ring-offset-[#05070d] disabled:cursor-not-allowed disabled:opacity-50";
export const btnDanger =
  "inline-flex items-center justify-center gap-1 rounded-lg border border-rose-400/30 bg-rose-400/[0.06] px-2.5 py-1.5 text-[13px] font-medium text-rose-300 transition duration-200 hover:border-rose-400/60 hover:bg-rose-400/10 active:scale-[0.98] disabled:opacity-50";
export const btnSmall =
  "inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/[0.03] px-2.5 py-1.5 text-[13px] font-medium text-slate-100 transition duration-200 hover:border-argus-400/60 hover:bg-argus-500/10 hover:text-white active:scale-[0.98] disabled:opacity-50";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`aw-card rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_8px_30px_rgba(0,0,0,0.35)] backdrop-blur-sm ${className}`}>
      {children}
    </div>
  );
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="aw-fade-up mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-3xl tracking-tight text-white">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-slate-400">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="aw-card aw-card-hover rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 shadow-[0_8px_30px_rgba(0,0,0,0.35)]">
      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-bold leading-none text-white">{value}</div>
      {hint ? <div className="mt-1.5 text-xs text-slate-400">{hint}</div> : null}
    </div>
  );
}

const STATUS_PILL: Record<string, string> = {
  confirmed: "border-argus-400/30 bg-argus-500/10 text-argus-300",
  scheduled: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  completed: "border-white/10 bg-white/[0.06] text-slate-300",
  in_progress: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  requested: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  awaiting_client: "border-orange-400/30 bg-orange-400/10 text-orange-300",
  under_review: "border-violet-400/30 bg-violet-400/10 text-violet-300",
  cancelled: "border-rose-400/30 bg-rose-400/10 text-rose-300",
  reschedule_requested: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  cancel_requested: "border-rose-400/30 bg-rose-400/10 text-rose-300",
  no_show: "border-white/10 bg-white/[0.03] text-slate-400",
};

export function StatusBadge({ status }: { status: string }) {
  const label = BOOKING_STATUS_LABELS[status] ?? PROJECT_STATUS_LABELS[status] ?? status;
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${STATUS_PILL[status] ?? "border-white/10 bg-white/[0.03] text-slate-300"}`}
    >
      {label}
    </span>
  );
}

export function CapacityBar({ capacity, compact = false }: { capacity: CwCapacity; compact?: boolean }) {
  const { state, usedPct, label } = capacityState(capacity);
  const barColor =
    state === "exhausted" || state === "low"
      ? "bg-gradient-to-r from-rose-500 to-rose-400"
      : state === "approaching"
        ? "bg-gradient-to-r from-amber-500 to-amber-400"
        : "bg-gradient-to-r from-argus-600 via-argus-500 to-argus-400";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-slate-300">
          <strong className="text-base font-bold text-white">
            {usagePct(capacity.available_capacity, capacity.total_capacity)}
          </strong>{" "}
          of weekly Claude allowance available
        </span>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400"><span className="aw-pulse-dot h-1.5 w-1.5 rounded-full bg-argus-400" />{label}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.08] shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]">
        <div className={`aw-capacity-fill h-full rounded-full ${barColor}`} style={{ width: `${usedPct}%` }} />
      </div>
      {!compact ? (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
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
    <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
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
    <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.04] px-4 py-8 text-center">
      <p className="text-sm font-semibold text-white">{title}</p>
      {hint ? <p className="mt-1 text-[13px] text-slate-400">{hint}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export function PublicHeader({ signedIn = false, isAdmin = false }: { signedIn?: boolean; isAdmin?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#05070d]/75 shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/workspace" className="group flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-argus-400 via-argus-600 to-[#0b2a4a] text-sm font-bold text-white shadow-[0_0_20px_rgba(37,99,235,0.55)] ring-1 ring-white/20 transition duration-300 group-hover:shadow-[0_0_30px_rgba(59,130,246,0.8)]">
            A
          </span>
          <span className="leading-tight">
            <span className="block text-[15px] font-bold tracking-tight text-white">Argus Workspace</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Your Work, Powered by Claude</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm font-medium text-slate-300">
          <Link href="/workspace/services" className="aw-nav-link rounded-lg px-3 py-1.5 hover:bg-white/[0.05] hover:text-white">
            Services
          </Link>
          <Link href="/workspace/availability" className="aw-nav-link rounded-lg px-3 py-1.5 hover:bg-white/[0.05] hover:text-white">
            Availability
          </Link>
          <Link href="/workspace/book" className="aw-nav-link rounded-lg px-3 py-1.5 hover:bg-white/[0.05] hover:text-white">
            Book
          </Link>
          {signedIn && isAdmin ? (
            <Link
              href="/workspace/admin"
              className="ml-1 rounded-lg bg-gradient-to-b from-argus-500 to-argus-600 px-3.5 py-1.5 font-semibold text-white shadow-[0_0_16px_rgba(37,99,235,0.4)] transition duration-200 hover:shadow-[0_0_24px_rgba(59,130,246,0.6)] active:scale-[0.98]"
            >
              Admin
            </Link>
          ) : null}
          {signedIn && isAdmin ? <LogoutButton /> : null}
          {!(signedIn && isAdmin) ? (
            <Link
              href="/workspace/login"
              className="ml-1 rounded-lg border border-white/15 bg-white/[0.03] px-3.5 py-1.5 font-semibold text-slate-100 transition duration-200 hover:border-argus-400/60 hover:bg-argus-500/10 hover:text-white active:scale-[0.98]"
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
      <div className="aw-fade-up mb-5 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 shadow-[0_8px_30px_rgba(0,0,0,0.35)] backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[13px] font-bold uppercase tracking-[0.22em] text-white">{title}</span>
            {userLabel ? <span className="truncate text-[13px] text-slate-400">{userLabel}</span> : null}
          </div>
          <LogoutButton />
        </div>
        <nav className="mt-2.5 flex flex-wrap gap-1 text-sm font-medium">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="aw-nav-link rounded-lg px-2.5 py-1.5 text-slate-300 hover:bg-white/[0.05] hover:text-white"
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
