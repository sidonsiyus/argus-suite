import Link from "next/link";
import { getPublicWorkspaceData } from "@/lib/workspace/data";
import { estimateUsage, usagePct } from "@/lib/workspace/format";
import { CapacityBar, PageTitle, SetupNotice, btnPrimary } from "@/components/workspace/ui";

export const dynamic = "force-dynamic";

export default async function WorkspaceServicesPage() {
  const { configured, settings, categories, capacity } = await getPublicWorkspaceData();

  return (
    <div className="aw-fade-up mx-auto max-w-4xl px-4 py-10">
      <PageTitle
        title="Services"
        subtitle="Usage estimate is shown before you confirm."
        action={
          <Link href="/workspace/book" className={btnPrimary}>
            Book a session
          </Link>
        }
      />
      {!configured ? (
        <div className="mb-3">
          <SetupNotice />
        </div>
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2">
        {categories.map((cat) => (
          <li key={cat.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_8px_30px_rgba(0,0,0,0.35)] transition hover:border-argus-400/40">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-[15px] font-semibold text-white">{cat.name}</span>
              <Link
                href={`/workspace/book?category=${encodeURIComponent(cat.slug)}`}
                className="text-sm font-semibold text-argus-400 hover:text-argus-300 hover:underline"
              >
                Book
              </Link>
            </div>
            {cat.description ? <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{cat.description}</p> : null}
            {cat.examples?.length ? (
              <p className="mt-2 text-xs text-slate-400">{cat.examples.join(" · ")}</p>
            ) : null}
            <p className="mt-3 border-t border-white/[0.06] pt-3 text-[13px] font-medium text-slate-300">
              {settings.durations.map((d) => `${d} min ≈ ${usagePct(estimateUsage(cat, d), capacity.total_capacity)}`).join(" · ")} of
              weekly Claude allowance
            </p>
          </li>
        ))}
      </ul>

      <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_8px_30px_rgba(0,0,0,0.35)]">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">Capacity</h2>
        <CapacityBar capacity={capacity} />
      </div>
      <p className="mt-4 text-sm text-slate-400">
        Open slots:{" "}
        <Link href="/workspace/availability" className="font-medium text-argus-300 hover:underline">
          availability
        </Link>
        {settings.contact_email ? (
          <>
            {" "}· Questions:{" "}
            <a href={`mailto:${settings.contact_email}`} className="font-medium text-argus-300 hover:underline">
              {settings.contact_email}
            </a>
          </>
        ) : null}
      </p>
    </div>
  );
}
