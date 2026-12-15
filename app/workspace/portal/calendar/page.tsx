'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { CapacitySummary, DayAvailabilitySummary } from '@/lib/workspace/types';
import { getMonthDateRange, getNowIST } from '@/lib/workspace/time';
import { InteractiveCalendar } from '@/components/workspace/InteractiveCalendar';
import { CapacityIndicator } from '@/components/workspace/CapacityIndicator';

export default function ClientCalendarPage() {
  const router = useRouter();
  const nowIST = getNowIST();
  const [selectedDate, setSelectedDate] = useState(nowIST.dateStr);
  const [days, setDays] = useState<DayAvailabilitySummary[]>([]);
  const [capacity, setCapacity] = useState<CapacitySummary | null>(null);
  const [loading, setLoading] = useState(true);

  const loadRange = async (start: string, end: string) => {
    try {
      const res = await fetch(`/api/workspace/availability?start=${start}&end=${end}`);
      const data = await res.json();
      if (data.days) setDays(data.days);
      if (data.capacity) setCapacity(data.capacity);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const y = parseInt(nowIST.dateStr.slice(0, 4), 10);
    const m0 = parseInt(nowIST.dateStr.slice(5, 7), 10) - 1;
    const range = getMonthDateRange(y, m0);
    loadRange(range.startDate, range.endDate);
  }, []);

  if (loading || !capacity) {
    return (
      <div className="py-16 flex justify-center text-stone-500 text-xs items-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading calendar...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#062820]">Booking Calendar (IST)</h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Select any open date and click an available time slot to start booking your session.
        </p>
      </div>

      <CapacityIndicator capacity={capacity} publicSafe compact />

      <InteractiveCalendar
        days={days}
        capacity={capacity}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        onSelectSlot={(d, slot) => {
          router.push(`/workspace/portal/book?date=${d}&time=${slot.start_time}`);
        }}
        onMonthChange={loadRange}
      />
    </div>
  );
}
