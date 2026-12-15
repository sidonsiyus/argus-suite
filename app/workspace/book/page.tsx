import Link from "next/link";
import { getPublicWorkspaceData } from "@/lib/workspace/data";
import { Card, PageTitle, SetupNotice } from "@/components/workspace/ui";
import GuestBookClient from "./book-client";

export const dynamic = "force-dynamic";

export default async function WorkspaceBookPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; date?: string }>;
}) {
  const params = await searchParams;
  const data = await getPublicWorkspaceData();
  const { configured, settings, categories, capacity, bookedRanges, blockedPeriods, overrides } = data;

  return (
    <div className="mx-auto max-w-3xl px-4 py-5">
      <PageTitle
        title="Book a session"
        subtitle="Name and email only — no account. Confirmation and manage link are emailed to you."
      />
      {!configured ? (
        <>
          <SetupNotice />
          <Card className="mt-3">
            <p className="text-sm text-ink-muted">
              Booking opens once Argus Workspace is connected to its database. Meanwhile you can{" "}
              <Link href="/workspace/services" className="font-semibold text-aviation-800 hover:underline">explore services</Link>{" "}
              and{" "}
              <Link href="/workspace/availability" className="font-semibold text-aviation-800 hover:underline">preview availability</Link>.
            </p>
          </Card>
        </>
      ) : (
        <GuestBookClient
          settings={settings}
          categories={categories}
          capacity={capacity}
          bookedRanges={bookedRanges}
          blockedPeriods={blockedPeriods}
          overrides={overrides}
          initialCategorySlug={params.category ?? null}
          initialDate={params.date ?? null}
        />
      )}
    </div>
  );
}
