import { getPublicWorkspaceData } from "@/lib/workspace/data";
import { CapacityBar, Card, PageTitle, SetupNotice } from "@/components/workspace/ui";
import AvailabilityClient from "./availability-client";

export const dynamic = "force-dynamic";

export default async function WorkspaceAvailabilityPage() {
  const data = await getPublicWorkspaceData();
  const { configured, settings, capacity, bookedRanges, blockedPeriods, overrides } = data;

  return (
    <div className="aw-fade-up mx-auto max-w-4xl px-4 py-10">
      <PageTitle
        title="Availability"
        subtitle="Open session slots in IST (Asia/Kolkata). This is a public preview — booked slots never show who booked them."
      />
      {!configured ? (
        <div className="mb-3">
          <SetupNotice />
        </div>
      ) : null}

      <AvailabilityClient
        settings={settings}
        bookedRanges={bookedRanges}
        blockedPeriods={blockedPeriods}
        overrides={overrides}
      />

      <Card className="mt-4">
        <h2 className="text-sm font-semibold text-white">Claude capacity</h2>
        <p className="mt-1 text-sm text-slate-400">
          Even when a slot is open, a booking needs enough remaining weekly capacity for its estimated usage.
        </p>
        <div className="mt-4 max-w-xl">
          <CapacityBar capacity={capacity} />
        </div>
      </Card>
    </div>
  );
}
