import { NextRequest, NextResponse } from 'next/server';
import { getPublicAvailabilityRange, getWorkCategories } from '@/lib/workspace/availability';
import { getCapacitySummary } from '@/lib/workspace/usage';
import { addDaysToDateStr, getNowIST } from '@/lib/workspace/time';
import { isValidDateStr } from '@/lib/utils/validation';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const nowIST = getNowIST();
    const startParam = searchParams.get('start');
    const endParam = searchParams.get('end');
    const durationParam = searchParams.get('duration');

    const startDate = startParam && isValidDateStr(startParam) ? startParam : nowIST.dateStr;
    const endDate =
      endParam && isValidDateStr(endParam) && endParam >= startDate
        ? endParam
        : addDaysToDateStr(startDate, 34);
    const duration = durationParam ? Math.max(15, Math.min(480, parseInt(durationParam, 10) || 60)) : undefined;

    const [availability, categories, capacity] = await Promise.all([
      getPublicAvailabilityRange({
        startDate,
        endDate,
        durationMinutes: duration,
      }),
      getWorkCategories(false),
      getCapacitySummary(),
    ]);

    return NextResponse.json({
      timezone: 'Asia/Kolkata',
      nowIST,
      settings: availability.settings,
      days: availability.days,
      blockedPeriods: availability.blockedPeriods,
      categories,
      capacity,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to load availability.' },
      { status: 500 }
    );
  }
}
