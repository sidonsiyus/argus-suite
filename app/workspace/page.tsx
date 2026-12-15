import Link from "next/link";
import { getPublicWorkspaceData } from "@/lib/workspace/data";
import { getCwSession } from "@/lib/workspace/auth";
import { addDaysKey, estimateUsage, fmtDateIST, generateSlots, istDateKey } from "@/lib/workspace/format";
import { CapacityBar, SetupNotice, btnPrimary, btnSecondary } from "@/components/workspace/ui";

export const dynamic = "force-dynamic";

function wallLabel(wall: string): string {
  const [h, m] = wall.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

export default async function WorkspaceLandingPage() {
  const [data, session] = await Promise.all([getPublicWorkspaceData(), getCwSession()]);
  const { configured, settings, categories, capacity, bookedRanges, blockedPeriods, overrides } = data;

  const todayKey = istDateKey();
  const next7 = Array.from({ length: 7 }, (_, i) => {
    const dateKey = addDaysKey(todayKey, i);
    const slots = generateSlots({
      dateKey,
      durationMinutes: settings.default_duration,
      settings,
      override: overrides.find((o) => o.date === dateKey) ?? null,
      blocked: blockedPeriods,
      booked: bookedRanges,
    });
    return {
      dateKey,
      available: slots.filter((s) => s.status === "available").length,
      closed: slots.length === 0,
    };
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="text-sm font-semibold text-aviation-950">Your Work, Powered by Claude.</h1>
      <p className="mt-1 text-[13px] text-ink-muted">
        Book a working session for coursework, books, presentations or research. Sessions{" "}
        {wallLabel(settings.work_start)}–{wallLabel(settings.work_end)} IST, {settings.durations.join(" / ")} min,
        book {settings.min_advance_hours}h ahead.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href="/workspace/book" className={btnPrimary}>Book a session</Link>
        <Link href="/workspace/availability" className={btnSecondary}>Availability</Link>
        {!session.user ? (
          <>
            <Link href="/workspace/login" className={btnSecondary}>Login</Link>
            <Link href="/workspace/register" className={btnSecondary}>Register</Link>
          </>
        ) : null}
      </div>

      {!configured ? (
        <div className="mt-4">
          <SetupNotice />
        </div>
      ) : null}

      <h2 className="mt-4 text-sm font-semibold text-aviation-950">Services</h2>
      <ul className="mt-1 divide-y divide-surface-border border-y border-surface-border">
        {categories.map((cat) => (
          <li key={cat.id} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2 text-[13px]">
            <span>
              <span className="font-medium text-aviation-950">{cat.name}</span>
              {cat.description ? <span className="text-ink-muted"> — {cat.description}</span> : null}
            </span>
            <span className="whitespace-nowrap text-xs text-ink-muted">
              from ~{estimateUsage(cat, settings.durations[0] ?? 30)} units ·{" "}
              <Link
                href={`/workspace/book?category=${encodeURIComponent(cat.slug)}`}
                className="font-medium text-aviation-800 hover:underline"
              >
                Book
              </Link>
            </span>
          </li>
        ))}
      </ul>

      <h2 className="mt-4 text-sm font-semibold text-aviation-950">Capacity</h2>
      <div className="mt-1">
        <CapacityBar capacity={capacity} compact />
      </div>

      <h2 className="mt-4 text-sm font-semibold text-aviation-950">
        Next 7 days{" "}
        <Link href="/workspace/availability" className="text-xs font-normal text-aviation-800 hover:underline">
          full availability
        </Link>
      </h2>
      <ul className="mt-1 divide-y divide-surface-border border-y border-surface-border text-[13px]">
        {next7.map((day) => (
          <li key={day.dateKey} className="flex items-center justify-between py-1.5">
            <span>{fmtDateIST(`${day.dateKey}T12:00:00+05:30`)}</span>
            <span className={day.closed ? "text-ink-muted" : day.available > 0 ? "text-emerald-700" : "text-rose-700"}>
              {day.closed ? "Closed" : day.available > 0 ? `${day.available} open` : "Fully booked"}
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-xs text-ink-muted">
        How it works: pick a service, describe the work and attach files, choose a slot, track progress and download
        deliverables from your dashboard.
      </p>
    </div>
  );
}
