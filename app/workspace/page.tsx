import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  FolderUp,
  MonitorPlay,
  Shapes,
  Sparkles,
} from "lucide-react";
import { getPublicWorkspaceData } from "@/lib/workspace/data";
import { getCwSession } from "@/lib/workspace/auth";
import {
  addDaysKey,
  estimateUsage,
  fmtDateIST,
  generateSlots,
  istDateKey,
} from "@/lib/workspace/format";
import { CapacityBar, Card, SetupNotice, btnPrimary, btnSecondary } from "@/components/workspace/ui";

export const dynamic = "force-dynamic";

const CATEGORY_ICONS: Record<string, typeof BookOpen> = {
  coursework: ClipboardList,
  "book-work": BookOpen,
  presentations: MonitorPlay,
  "other-work": Shapes,
};

const STEPS = [
  {
    icon: Shapes,
    title: "Choose your work type",
    body: "Coursework, book work, presentations or a custom request — pick the category that fits.",
  },
  {
    icon: FolderUp,
    title: "Describe it & attach files",
    body: "Tell us what you need, the deadline and any instructions, and upload your source files.",
  },
  {
    icon: CalendarCheck,
    title: "Pick a session slot",
    body: "Choose a date, duration and an available time (IST). Your slot reserves Claude capacity for you.",
  },
  {
    icon: Sparkles,
    title: "Track & download",
    body: "Follow progress in your portal and download deliverables as soon as they are ready.",
  },
];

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
    const available = slots.filter((s) => s.status === "available").length;
    return { dateKey, total: slots.length, available, closed: slots.length === 0 };
  });

  return (
    <div>
      {/* Hero */}
      <section className="bg-aviation text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-aviation-300">Argus Workspace</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Your Work, Powered by Claude.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-aviation-100 sm:text-lg">
            Book dedicated working sessions for coursework, books, presentations, research and professional
            projects — with clear scheduling, tracked progress and deliverables in one portal.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/workspace/book" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-aviation-950 transition hover:bg-aviation-50">
              Book a Session <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/workspace/services" className="inline-flex items-center gap-2 rounded-lg border border-aviation-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-aviation-800">
              Explore Services
            </Link>
            <Link href="/workspace/availability" className="inline-flex items-center gap-2 rounded-lg border border-aviation-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-aviation-800">
              <CalendarDays className="h-4 w-4" /> View Availability
            </Link>
            {!session.user ? (
              <>
                <Link href="/workspace/login" className="inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-aviation-100 underline-offset-4 hover:underline">
                  Login
                </Link>
                <Link href="/workspace/register" className="inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-aviation-100 underline-offset-4 hover:underline">
                  Register
                </Link>
              </>
            ) : null}
          </div>
          <p className="mt-6 text-sm text-aviation-200">
            Sessions run {wallLabel(settings.work_start)} – {wallLabel(settings.work_end)} IST,{" "}
            {settings.durations.join(" / ")} minutes. Book at least {settings.min_advance_hours} hours ahead.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-12">
        {!configured ? (
          <div className="mb-10">
            <SetupNotice />
          </div>
        ) : null}

        {/* Categories */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-aviation-950">What can we work on?</h2>
            <p className="mt-1 text-sm text-ink-muted">Four session types, one simple booking flow.</p>
          </div>
          <Link href="/workspace/services" className={btnSecondary}>
            Explore Services <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.slug] ?? Shapes;
            return (
              <Card key={cat.id} className="flex flex-col">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-aviation-50 text-aviation-800">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3 font-bold text-aviation-950">{cat.name}</h3>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-ink-muted">{cat.description}</p>
                <p className="mt-3 text-xs font-medium text-ink-muted">
                  From ~{estimateUsage(cat, settings.durations[0] ?? 30)} usage units ·{" "}
                  {settings.durations[0] ?? 30} min
                </p>
                <Link
                  href={`/workspace/book?category=${encodeURIComponent(cat.slug)}`}
                  className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-aviation-800 hover:underline"
                >
                  Book this <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Card>
            );
          })}
        </div>

        {/* How it works */}
        <h2 className="mt-14 text-2xl font-bold tracking-tight text-aviation-950">How it works</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <Card key={step.title}>
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-aviation text-white">
                  <step.icon className="h-5 w-5" />
                </span>
                <span className="text-2xl font-bold text-aviation-100">{i + 1}</span>
              </div>
              <h3 className="mt-3 font-bold text-aviation-950">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{step.body}</p>
            </Card>
          ))}
        </div>

        {/* Availability preview + capacity */}
        <div className="mt-14 grid gap-4 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-aviation-950">Next 7 days</h2>
              <Link href="/workspace/availability" className="text-sm font-semibold text-aviation-800 hover:underline">
                Full availability →
              </Link>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Open {settings.default_duration}-minute slots, IST. Counts only — no client details are shown.
            </p>
            <ul className="mt-4 divide-y divide-surface-border">
              {next7.map((day) => (
                <li key={day.dateKey} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="font-medium text-aviation-950">
                    {fmtDateIST(`${day.dateKey}T12:00:00+05:30`)}
                  </span>
                  {day.closed ? (
                    <span className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-semibold text-gray-500">
                      Closed
                    </span>
                  ) : day.available > 0 ? (
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      {day.available} slot{day.available === 1 ? "" : "s"} open
                    </span>
                  ) : (
                    <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                      Fully booked
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </Card>
          <Card className="lg:col-span-2">
            <h2 className="text-lg font-bold text-aviation-950">Claude capacity</h2>
            <p className="mt-1 text-xs text-ink-muted">
              Sessions draw from a shared weekly Claude allowance. Booking reserves your estimated usage up front.
            </p>
            <div className="mt-4">
              <CapacityBar capacity={capacity} />
            </div>
            <Link href="/workspace/book" className={`${btnPrimary} mt-6 w-full`}>
              Book a Session <ArrowRight className="h-4 w-4" />
            </Link>
            {!session.user ? (
              <p className="mt-3 text-center text-xs text-ink-muted">
                New here?{" "}
                <Link href="/workspace/register" className="font-semibold text-aviation-800 hover:underline">
                  Create an account
                </Link>{" "}
                · Already registered?{" "}
                <Link href="/workspace/login" className="font-semibold text-aviation-800 hover:underline">
                  Login
                </Link>
              </p>
            ) : null}
          </Card>
        </div>
      </div>
    </div>
  );
}
