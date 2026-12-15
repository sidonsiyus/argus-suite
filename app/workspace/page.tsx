import Link from "next/link";
import { getPublicWorkspaceData } from "@/lib/workspace/data";
import { addDaysKey, estimateUsage, fmtDateIST, fmtTimeIST, generateSlots, istDateKey, usagePct } from "@/lib/workspace/format";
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
  const nowMs = Date.now();
  const currentSession =
    bookedRanges.find(
      (r) => new Date(r.starts_at).getTime() <= nowMs && new Date(r.ends_at).getTime() > nowMs
    ) ?? null;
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
    <div className="mx-auto max-w-5xl overflow-x-clip px-4 py-12 sm:py-16">
      {/* Hero */}
      <section className="mx-auto max-w-2xl text-center">
        <span className="aw-fade-up inline-flex items-center rounded-full border border-white/10 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
          Mon–Fri · {wallLabel(settings.work_start)}–{wallLabel(settings.work_end)} IST
        </span>
        <h1 className="aw-fade-up aw-delay-1 mt-6 text-4xl tracking-tight text-white sm:text-5xl">
          Your Work, Powered by Claude.
        </h1>
        <p className="aw-fade-up aw-delay-2 mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-300">
          Book a dedicated working session for coursework, books, presentations or research.
          Sessions run {settings.durations.join(" / ")} minutes — book at least {settings.min_advance_hours} hours
          ahead, no account needed.
        </p>
        <div className="aw-fade-up aw-delay-3 mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/workspace/book" className={`${btnPrimary} px-7 py-3 text-[15px]`}>
            Book a session
          </Link>
          <Link href="/workspace/availability" className={`${btnSecondary} px-7 py-3 text-[15px]`}>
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
      <section className="aw-fade-up aw-delay-4 mx-auto mt-12 max-w-2xl rounded-lg border border-white/[0.08] bg-[#11141b] p-5">
        <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Usage</h2>
        <CapacityBar capacity={capacity} />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-md border border-white/[0.08] bg-white/[0.03] p-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Current session</p>
            {currentSession ? (
              <>
                <p className="mt-1 text-xl font-semibold text-white">
                  ~{usagePct(currentSession.estimated_usage ?? 0, capacity.total_capacity)}
                </p>
                <p className="text-xs text-slate-400">
                  In progress until {fmtTimeIST(currentSession.ends_at)} IST
                </p>
              </>
            ) : (
              <>
                <p className="mt-1 text-xl font-semibold text-white">—</p>
                <p className="text-xs text-slate-400">No session in progress</p>
              </>
            )}
          </div>
          <div className="rounded-md border border-white/[0.08] bg-white/[0.03] p-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">This week</p>
            <p className="mt-1 text-xl font-semibold text-white">
              {usagePct(capacity.actual_usage, capacity.total_capacity)} used
            </p>
            <p className="text-xs text-slate-400">
              {usagePct(capacity.reserved_capacity, capacity.total_capacity)} reserved ·{" "}
              {usagePct(capacity.available_capacity, capacity.total_capacity)} remaining
            </p>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="aw-fade-up mt-14">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">What we can build</p>
        <h2 className="mt-1.5 text-3xl tracking-tight text-white">Services</h2>
        <p className="mt-1 text-sm text-slate-400">
          Estimated usage is shown as a share of the weekly Claude allowance.
        </p>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {categories.map((cat, i) => (
            <li
              key={cat.id}
              style={{ animationDelay: `${i * 0.08}s` }}
              className="aw-fade-up flex flex-col rounded-lg border border-white/[0.08] bg-[#11141b] p-5 transition-colors duration-150 hover:border-white/20"
            >
              <span className="text-[15px] font-semibold text-white">{cat.name}</span>
              {cat.description ? (
                <span className="mt-1 flex-1 text-sm leading-relaxed text-slate-300">{cat.description}</span>
              ) : (
                <span className="flex-1" />
              )}
              <span className="mt-4 flex items-center justify-between border-t border-white/[0.07] pt-3">
                <span className="text-[13px] text-slate-400">
                  from ~{usagePct(estimateUsage(cat, settings.durations[0] ?? 30), capacity.total_capacity)} of weekly
                  allowance
                </span>
                <Link
                  href={`/workspace/book?category=${encodeURIComponent(cat.slug)}`}
                  className="text-sm font-medium text-argus-400 transition-colors hover:text-argus-300 hover:underline"
                >
                  Book →
                </Link>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Next 7 days */}
      <section className="aw-fade-up mt-14">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div><p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Availability</p>
          <h2 className="mt-1.5 text-3xl tracking-tight text-white">Next 7 days</h2></div>
          <Link href="/workspace/availability" className="text-sm font-medium text-argus-400 transition-colors hover:text-argus-300 hover:underline">
            Full availability →
          </Link>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {next7.map((day, i) => (
            <li
              key={day.dateKey}
              style={{ animationDelay: `${i * 0.06}s` }}
              className={`aw-fade-up rounded-lg border bg-[#11141b] px-3 py-3 text-center ${
                day.closed ? "border-white/10 opacity-50" : "border-white/10"
              }`}
            >
              <span className="block text-[13px] font-semibold text-white">
                {fmtDateIST(`${day.dateKey}T12:00:00+05:30`)}
              </span>
              <span
                className={`mt-1 block text-xs font-semibold ${
                  day.closed ? "text-slate-400" : day.available > 0 ? "text-argus-300" : "text-rose-300"
                }`}
              >
                {day.closed ? "Closed" : day.available > 0 ? `${day.available} open` : "Fully booked"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works */}
      <section className="aw-fade-up mt-14">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Simple by design</p>
        <h2 className="mt-1.5 text-3xl tracking-tight text-white">How it works</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            ["1", "Pick a slot", "Choose a service, date and time that suits you."],
            ["2", "Enter name & email", "No account or password — just your name and email address."],
            ["3", "Get confirmation email", "Your booking code and a private manage link arrive by email."],
          ].map(([n, title, text], i) => (
            <li key={n} style={{ animationDelay: `${i * 0.1}s` }} className="aw-fade-up rounded-lg border border-white/[0.08] bg-[#11141b] p-5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-sm font-medium text-slate-300">
                {n}
              </span>
              <span className="mt-3 block text-[15px] font-semibold text-white">{title}</span>
              <span className="mt-1 block text-sm leading-relaxed text-slate-300">{text}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
