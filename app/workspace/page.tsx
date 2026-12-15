import React from 'react';
import { getWorkspaceAuth } from '@/lib/workspace/auth';
import { getPublicAvailabilityRange, getWorkCategories } from '@/lib/workspace/availability';
import { getCapacitySummary } from '@/lib/workspace/usage';
import { getMonthDateRange, getNowIST } from '@/lib/workspace/time';
import { LandingClient } from '@/components/workspace/LandingClient';

export const dynamic = 'force-dynamic';

export default async function WorkspaceLandingPage() {
  const nowIST = getNowIST();
  const y = parseInt(nowIST.dateStr.slice(0, 4), 10);
  const m0 = parseInt(nowIST.dateStr.slice(5, 7), 10) - 1;
  const monthRange = getMonthDateRange(y, m0);

  const [auth, categories, availability, capacity] = await Promise.all([
    getWorkspaceAuth(),
    getWorkCategories(false),
    getPublicAvailabilityRange({
      startDate: monthRange.startDate,
      endDate: monthRange.endDate,
    }),
    getCapacitySummary(),
  ]);

  return (
    <LandingClient
      categories={categories}
      initialDays={availability.days}
      initialCapacity={capacity}
      initialDate={nowIST.dateStr}
      isLoggedIn={Boolean(auth.user)}
      isAdmin={auth.isAdmin}
    />
  );
}
