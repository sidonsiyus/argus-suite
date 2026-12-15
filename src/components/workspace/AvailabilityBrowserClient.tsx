'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Clock } from 'lucide-react';
import { AvailabilitySettings, CapacitySummary, ComputedSlot, DayAvailabilitySummary } from '@/lib/workspace/types';
import { formatISTDate, formatTime12h } from '@/lib/workspace/time';
import { CapacityIndicator } from './CapacityIndicator';
import { InteractiveCalendar } from './InteractiveCalendar';
import { PublicHeader } from './PublicHeader';

export function AvailabilityBrowserClient({
  settings,
  initialDays,
  initialCapacity,
  initialDate,
  isLoggedIn,
  isAdmin,
}: {
  settings: AvailabilitySettings;
  initialDays: DayAvailabilitySummary[];
  initialCapacity: CapacitySummary;
  initialDate: string;
  isLoggedIn: boolean;
  isAdmin: boolean;
}) {
  const [days, setDays] = useState<DayAvailabilitySummary[]>(initialDays);
  const [capacity, setCapacity] = useState<CapacitySummary>(initialCapacity);
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [selectedSlot, setSelectedSlot] = useState<ComputedSlot | null>(null);
  const [duration, setDuration] = useState<number>(settings.default_duration_minutes || 60);
  const [range, setRange] = useState<{ start: string; end: string }>({
    start: initialDays[0]?.date || initialDate,
    end: initialDays[initialDays.length - 1]?.date || initialDate,
  });

  const reloadAvailability = async (start: string, end: string, dur: number) => {
    try {
      const res = await fetch(
        `/api/workspace/availability?start=${start}&end=${end}&duration=${dur}`
      );
      const data = await res.json();
      if (data.days) setDays(data.days);
      if (data.capacity) setCapacity(data.capacity);
    } catch {}
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBFA]">
      <PublicHeader isLoggedIn={isLoggedIn} isAdmin={isAdmin} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
              Public Schedule &amp; Capacity
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#062820] mt-1">
              Session Availability (IST)
            </h1>
            <p className="text-xs text-stone-600 mt-1">
              Check open working windows and remaining Claude capacity before creating an account or booking.
            </p>
          </div>

          <Link
            href={isLoggedIn ? '/workspace/portal/book' : '/workspace/register'}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#062820] text-white text-xs font-semibold hover:bg-[#0A352C]"
          >
            {isLoggedIn ? 'Book Selected Session' : 'Register to Confirm Booking'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <CapacityIndicator capacity={capacity} publicSafe />

        {/* Duration Filter */}
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#062820]">
            <Clock className="w-4 h-4 text-emerald-700" />
            Preview slots for session duration:
          </div>
          <div className="flex flex-wrap gap-2">
            {(settings.allowed_durations || [30, 45, 60, 90, 120]).map((dur) => (
              <button
                key={dur}
                type="button"
                onClick={() => {
                  setDuration(dur);
                  reloadAvailability(range.start, range.end, dur);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  duration === dur
                    ? 'bg-[#062820] text-white border-[#062820]'
                    : 'bg-[#FBFBFA] text-stone-700 border-[#EAE9E4] hover:border-[#062820]/40'
                }`}
              >
                {dur} min
              </button>
            ))}
          </div>
        </div>

        <InteractiveCalendar
          days={days}
          capacity={capacity}
          selectedDate={selectedDate}
          onSelectDate={(d) => {
            setSelectedDate(d);
            setSelectedSlot(null);
          }}
          selectedSlot={selectedSlot?.start_time || null}
          onSelectSlot={(d, slot) => {
            setSelectedDate(d);
            setSelectedSlot(slot);
          }}
          onMonthChange={(s, e) => {
            setRange({ start: s, end: e });
            reloadAvailability(s, e, duration);
          }}
        />

        {selectedSlot && (
          <div className="p-4 rounded-2xl bg-[#F0F5F3] border border-[#062820]/20 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#062820]">
              Selected slot:{' '}
              <strong>
                {formatISTDate(selectedDate)} · {formatTime12h(selectedSlot.start_time)} –{' '}
                {formatTime12h(selectedSlot.end_time)} IST
              </strong>
            </div>
            <Link
              href={
                isLoggedIn
                  ? `/workspace/portal/book?date=${selectedDate}&time=${selectedSlot.start_time}`
                  : `/workspace/register`
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#062820] text-white text-xs font-semibold hover:bg-[#0A352C]"
            >
              {isLoggedIn ? 'Book This Slot' : 'Register & Book This Slot'}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
