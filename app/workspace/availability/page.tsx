import React from 'react';
import { getWorkspaceAuth } from '@/lib/workspace/auth';
import { getPublicAvailabilityRange } from '@/lib/workspace/availability';
import { getCapacitySummary } from '@/lib/workspace/usage';
import { getMonthDateRange, getNowIST } from '@/lib/workspace/time';
import { AvailabilityBrowserClient } from '@/components/workspace/AvailabilityBrowserClient';

export const dynamic = 'force-dynamic';

export default async function WorkspaceAvailabilityPage() {
  const nowIST = getNowIST();
  const y = parseInt(nowIST.dateStr.slice(0, 4), 10);
  const m0 = parseInt(nowIST.dateStr.slice(5, 7), 10) - 1;
  const monthRange = getMonthDateRange(y, m0);

  const [auth, availability, capacity] = await Promise.all([
    getWorkspaceAuth(),
    getPublicAvailabilityRange({
      startDate: monthRange.startDate,
      endDate: monthRange.endDate,
    }),
    getCapacitySummary(),
  ]);

  return (
    <AvailabilityBrowserClient
      settings={availability.settings}
      initialDays={availability.days}
      initialCapacity={capacity}
      initialDate={nowIST.dateStr}
      isLoggedIn={Boolean(auth.user)}
      isAdmin={auth.isAdmin}
    />
  );
}
