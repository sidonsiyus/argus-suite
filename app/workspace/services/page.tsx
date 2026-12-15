import Link from "next/link";
import { ArrowRight, BookOpen, Check, ClipboardList, MonitorPlay, Shapes } from "lucide-react";
import { getPublicWorkspaceData } from "@/lib/workspace/data";
import { estimateUsage } from "@/lib/workspace/format";
import { CapacityBar, Card, PageTitle, SetupNotice, btnPrimary } from "@/components/workspace/ui";

export const dynamic = "force-dynamic";

const CATEGORY_ICONS: Record<string, typeof BookOpen> = {
  coursework: ClipboardList,
  "book-work": BookOpen,
  presentations: MonitorPlay,
  "other-work": Shapes,
};

export default async function WorkspaceServicesPage() {
  const { configured, settings, categories, capacity } = await getPublicWorkspaceData();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageTitle
        title="Services"
        subtitle="Dedicated Claude-assisted working sessions. Every booking reserves estimated usage from the shared weekly allowance — you always see the estimate before you confirm."
        action={
          <Link href="/workspace/book" className={btnPrimary}>
            Book a Session <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />
      {!configured ? (
        <div className="mb-6">
          <SetupNotice />
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {categories.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.slug] ?? Shapes;
          return (
            <Card key={cat.id} className="flex flex-col">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-aviation-50 text-aviation-800">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-aviation-950">{cat.name}</h2>
                  <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">{cat.description}</p>
                </div>
              </div>

              {cat.examples?.length ? (
                <ul className="mt-4 grid gap-1.5 sm:grid-cols-2">
                  {cat.examples.map((ex) => (
                    <li key={ex} className="flex items-start gap-1.5 text-sm text-ink-secondary">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-aviation-600" /> {ex}
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="mt-5 overflow-hidden rounded-xl border border-surface-border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-surface-muted text-left text-xs uppercase tracking-wide text-ink-muted">
                      <th className="px-3 py-2 font-semibold">Session length</th>
                      <th className="px-3 py-2 font-semibold">Estimated usage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {settings.durations.map((d) => (
                      <tr key={d} className="border-t border-surface-border">
                        <td className="px-3 py-2 font-medium text-aviation-950">{d} minutes</td>
                        <td className="px-3 py-2 text-ink-secondary">
                          ~{estimateUsage(cat, d)} units ({capacity.unit_label})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs text-ink-muted">
                Estimates are reserved at booking; actual usage is recorded after your session.
              </p>

              <Link
                href={`/workspace/book?category=${encodeURIComponent(cat.slug)}`}
                className={`${btnPrimary} mt-5 self-start`}
              >
                Book {cat.name} <ArrowRight className="h-4 w-4" />
              </Link>
            </Card>
          );
        })}
      </div>

      <Card className="mt-6">
        <h2 className="text-lg font-bold text-aviation-950">Current Claude capacity</h2>
        <p className="mt-1 text-sm text-ink-muted">
          If the remaining capacity is lower than your session estimate, booking pauses until the allowance
          resets — you will see this clearly before confirming.
        </p>
        <div className="mt-4 max-w-xl">
          <CapacityBar capacity={capacity} />
        </div>
        <p className="mt-4 text-sm text-ink-muted">
          Working hours and open slots are on the{" "}
          <Link href="/workspace/availability" className="font-semibold text-aviation-800 hover:underline">
            availability page
          </Link>
          . Questions?{" "}
          {settings.contact_email ? (
            <a href={`mailto:${settings.contact_email}`} className="font-semibold text-aviation-800 hover:underline">
              {settings.contact_email}
            </a>
          ) : (
            "contact the workspace admin"
          )}
          .
        </p>
      </Card>
    </div>
  );
}
