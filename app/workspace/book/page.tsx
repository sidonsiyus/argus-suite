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
    <div className="aw-fade-up mx-auto max-w-3xl px-4 py-10">
      <PageTitle
        title="Book a session"
        subtitle="Name and email only — no account. Confirmation and manage link are emailed to you."
      />
      {!configured ? (
        <>
          <SetupNotice />
          <Card className="mt-4">
            <p className="text-sm text-slate-400">
              Booking opens once Argus Workspace is connected to its database. Meanwhile you can{" "}
              <Link href="/workspace/services" className="font-semibold text-argus-300 hover:underline">explore services</Link>{" "}
              and{" "}
              <Link href="/workspace/availability" className="font-semibold text-argus-300 hover:underline">preview availability</Link>.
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
