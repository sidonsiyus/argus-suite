import React from 'react';
import { getServiceOrServerClient, getWorkspaceAuth } from '@/lib/workspace/auth';
import { getPublicAvailabilityRange, getWorkCategories } from '@/lib/workspace/availability';
import { getCapacitySummary } from '@/lib/workspace/usage';
import { getMonthDateRange, getNowIST } from '@/lib/workspace/time';
import { BookingWizardClient } from '@/components/workspace/BookingWizardClient';

export const dynamic = 'force-dynamic';

export default async function ClientBookSessionPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; project?: string; date?: string; time?: string }>;
}) {
  const sp = await searchParams;
  const auth = await getWorkspaceAuth();
  const user = auth.user!;
  const db = getServiceOrServerClient();

  const nowIST = getNowIST();
  const targetDate = sp.date || nowIST.dateStr;
  const y = parseInt(targetDate.slice(0, 4), 10);
  const m0 = parseInt(targetDate.slice(5, 7), 10) - 1;
  const monthRange = getMonthDateRange(y, m0);

  const [categories, availability, capacity, { data: projects }] = await Promise.all([
    getWorkCategories(false),
    getPublicAvailabilityRange({
      startDate: monthRange.startDate,
      endDate: monthRange.endDate,
    }),
    getCapacitySummary(),
    db
      .from('projects')
      .select('*, category:work_categories(id, slug, name, color, icon)')
      .eq('client_id', user.id)
      .neq('status', 'Cancelled')
      .order('updated_at', { ascending: false }),
  ]);

  return (
    <BookingWizardClient
      categories={categories}
      existingProjects={(projects || []) as any}
      settings={availability.settings}
      initialDays={availability.days}
      initialCapacity={capacity}
      initialDate={targetDate}
      initialCategoryId={sp.category}
      initialProjectId={sp.project}
      initialTime={sp.time}
      emailVerified={user.email_verified}
    />
  );
}
