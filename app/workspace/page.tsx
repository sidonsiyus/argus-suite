import Link from "next/link";
import { getPublicWorkspaceData } from "@/lib/workspace/data";
import { addDaysKey, estimateUsage, fmtDateIST, generateSlots, istDateKey, usagePct } from "@/lib/workspace/format";
import { CapacityBar, SetupNotice, btnPrimary, btnSecondary } from "@/components/workspace/ui";

export const dynamic = "force-dynamic";

function wallLabel(wall: string): string {
  const [h, m] = wall.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

export default async function WorkspaceLandingPage() {
  const data = await getPublicWorkspaceData();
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
    <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
      {/* Hero */}
      <section className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center rounded-full border border-argus-200 bg-argus-50 px-3 py-1 text-xs font-semibold text-argus-700">
          Mon–Fri · {wallLabel(settings.work_start)}–{wallLabel(settings.work_end)} IST
        </span>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-argus-900 sm:text-5xl">
          Your Work, Powered by Claude.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-600">
          Book a dedicated working session for coursework, books, presentations or research.
          Sessions run {settings.durations.join(" / ")} minutes — book at least {settings.min_advance_hours} hours
          ahead, no account needed.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link href="/workspace/book" className={`${btnPrimary} px-6 py-2.5 text-[15px]`}>
            Book a session
          </Link>
          <Link href="/workspace/availability" className={`${btnSecondary} px-6 py-2.5 text-[15px]`}>
            View availability
          </Link>
        </div>
      </section>

      {!configured ? (
        <div className="mx-auto mt-8 max-w-2xl">
          <SetupNotice />
        </div>
      ) : null}

      {/* Capacity */}
      <section className="mx-auto mt-10 max-w-2xl rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(11,42,74,0.06)]">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">This week&apos;s capacity</h2>
        <CapacityBar capacity={capacity} />
      </section>

      {/* Services */}
      <section className="mt-12">
        <h2 className="text-xl font-bold tracking-tight text-argus-900">Services</h2>
        <p className="mt-1 text-sm text-slate-500">
          Estimated usage is shown as a share of the weekly Claude allowance.
        </p>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {categories.map((cat) => (
            <li
              key={cat.id}
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(11,42,74,0.06)] transition hover:border-argus-200 hover:shadow-[0_4px_14px_rgba(11,42,74,0.08)]"
            >
              <span className="text-[15px] font-semibold text-argus-900">{cat.name}</span>
              {cat.description ? (
                <span className="mt-1 flex-1 text-sm leading-relaxed text-slate-600">{cat.description}</span>
              ) : (
                <span className="flex-1" />
              )}
              <span className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-[13px] text-slate-500">
                  from ~{usagePct(estimateUsage(cat, settings.durations[0] ?? 30), capacity.total_capacity)} of weekly
                  allowance
                </span>
                <Link
                  href={`/workspace/book?category=${encodeURIComponent(cat.slug)}`}
                  className="text-sm font-semibold text-argus-600 hover:text-argus-700 hover:underline"
                >
                  Book →
                </Link>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Next 7 days */}
      <section className="mt-12">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold tracking-tight text-argus-900">Next 7 days</h2>
          <Link href="/workspace/availability" className="text-sm font-semibold text-argus-600 hover:text-argus-700 hover:underline">
            Full availability →
          </Link>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {next7.map((day) => (
            <li
              key={day.dateKey}
              className={`rounded-xl border bg-white px-3 py-3 text-center shadow-[0_1px_3px_rgba(11,42,74,0.06)] ${
                day.closed ? "border-slate-200 opacity-60" : "border-slate-200"
              }`}
            >
              <span className="block text-[13px] font-semibold text-argus-900">
                {fmtDateIST(`${day.dateKey}T12:00:00+05:30`)}
              </span>
              <span
                className={`mt-1 block text-xs font-semibold ${
                  day.closed ? "text-slate-500" : day.available > 0 ? "text-argus-600" : "text-rose-600"
                }`}
              >
                {day.closed ? "Closed" : day.available > 0 ? `${day.available} open` : "Fully booked"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works */}
      <section className="mt-12">
        <h2 className="text-xl font-bold tracking-tight text-argus-900">How it works</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            ["1", "Pick a slot", "Choose a service, date and time that suits you."],
            ["2", "Enter name & email", "No account or password — just your name and email address."],
            ["3", "Get confirmation email", "Your booking code and a private manage link arrive by email."],
          ].map(([n, title, text]) => (
            <li key={n} className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_3px_rgba(11,42,74,0.06)]">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-argus-600 text-sm font-bold text-white">
                {n}
              </span>
              <span className="mt-3 block text-[15px] font-semibold text-argus-900">{title}</span>
              <span className="mt-1 block text-sm leading-relaxed text-slate-600">{text}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
