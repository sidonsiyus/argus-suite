import Link from "next/link";
import { getPublicWorkspaceData } from "@/lib/workspace/data";
import { estimateUsage, usagePct } from "@/lib/workspace/format";
import { CapacityBar, PageTitle, SetupNotice, btnPrimary } from "@/components/workspace/ui";

export const dynamic = "force-dynamic";

export default async function WorkspaceServicesPage() {
  const { configured, settings, categories, capacity } = await getPublicWorkspaceData();

  return (
    <div className="mx-auto max-w-3xl px-4 py-5">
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

      <ul className="divide-y divide-surface-border border-y border-surface-border">
        {categories.map((cat) => (
          <li key={cat.id} className="py-3 text-[13px]">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-medium text-aviation-950">{cat.name}</span>
              <Link
                href={`/workspace/book?category=${encodeURIComponent(cat.slug)}`}
                className="text-xs font-medium text-aviation-800 hover:underline"
              >
                Book
              </Link>
            </div>
            {cat.description ? <p className="mt-0.5 text-ink-muted">{cat.description}</p> : null}
            {cat.examples?.length ? (
              <p className="mt-0.5 text-xs text-ink-muted">{cat.examples.join(" · ")}</p>
            ) : null}
            <p className="mt-1 text-xs text-ink-muted">
              {settings.durations.map((d) => `${d} min ≈ ${usagePct(estimateUsage(cat, d), capacity.total_capacity)}`).join(" · ")} of
              weekly Claude allowance
            </p>
          </li>
        ))}
      </ul>

      <h2 className="mt-5 text-sm font-semibold text-aviation-950">Capacity</h2>
      <div className="mt-1 max-w-md">
        <CapacityBar capacity={capacity} />
      </div>
      <p className="mt-3 text-xs text-ink-muted">
        Open slots:{" "}
        <Link href="/workspace/availability" className="font-medium text-aviation-800 hover:underline">
          availability
        </Link>
        {settings.contact_email ? (
          <>
            {" "}· Questions:{" "}
            <a href={`mailto:${settings.contact_email}`} className="font-medium text-aviation-800 hover:underline">
              {settings.contact_email}
            </a>
          </>
        ) : null}
      </p>
    </div>
  );
}
