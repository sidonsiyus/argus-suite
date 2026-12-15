'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  Lock,
  Coffee,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import {
  CapacitySummary,
  ComputedSlot,
  DayAvailabilitySummary,
  WorkspaceBooking,
} from '@/lib/workspace/types';
import {
  formatISTDate,
  formatTime12h,
  getMonthDateRange,
  getNowIST,
  getWeekDates,
} from '@/lib/workspace/time';

type CalendarViewMode = 'month' | 'week' | 'day';

interface InteractiveCalendarProps {
  days: DayAvailabilitySummary[];
  capacity: CapacitySummary;
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  selectedSlot?: string | null;
  onSelectSlot?: (dateStr: string, slot: ComputedSlot) => void;
  adminBookings?: WorkspaceBooking[];
  onAdminBookingClick?: (booking: WorkspaceBooking) => void;
  isAdmin?: boolean;
  onMonthChange?: (startDate: string, endDate: string) => void;
}

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function InteractiveCalendar({
  days,
  capacity,
  selectedDate,
  onSelectDate,
  selectedSlot,
  onSelectSlot,
  adminBookings = [],
  onAdminBookingClick,
  isAdmin = false,
  onMonthChange,
}: InteractiveCalendarProps) {
  const nowIST = getNowIST();
  const [view, setView] = useState<CalendarViewMode>('month');
  const [cursorYear, setCursorYear] = useState<number>(() =>
    parseInt((selectedDate || nowIST.dateStr).slice(0, 4), 10)
  );
  const [cursorMonth0, setCursorMonth0] = useState<number>(() =>
    parseInt((selectedDate || nowIST.dateStr).slice(5, 7), 10) - 1
  );

  const dayMap = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);

  const monthMeta = useMemo(
    () => getMonthDateRange(cursorYear, cursorMonth0),
    [cursorYear, cursorMonth0]
  );

  const monthLabel = useMemo(() => {
    const dt = new Date(Date.UTC(cursorYear, cursorMonth0, 1));
    return new Intl.DateTimeFormat('en-IN', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(dt);
  }, [cursorYear, cursorMonth0]);

  const shiftMonth = (delta: number) => {
    let nextM = cursorMonth0 + delta;
    let nextY = cursorYear;
    if (nextM < 0) {
      nextM = 11;
      nextY -= 1;
    } else if (nextM > 11) {
      nextM = 0;
      nextY += 1;
    }
    setCursorMonth0(nextM);
    setCursorYear(nextY);
    const range = getMonthDateRange(nextY, nextM);
    onMonthChange?.(range.startDate, range.endDate);
  };

  const selectedDayData = dayMap.get(selectedDate);
  const weekDates = useMemo(() => getWeekDates(selectedDate || nowIST.dateStr), [selectedDate, nowIST.dateStr]);

  const adminBookingsForDate = (dateStr: string) =>
    adminBookings.filter((b) => b.booking_date === dateStr && b.status !== 'Cancelled');

  const dayBadgeStyle = (d?: DayAvailabilitySummary) => {
    if (!d) return 'bg-stone-50 text-stone-400 border-stone-200';
    if (d.day_status === 'HOLIDAY') return 'bg-amber-50 text-amber-800 border-amber-200';
    if (d.day_status === 'BLOCKED') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (d.day_status === 'CLOSED') return 'bg-stone-100 text-stone-500 border-stone-200';
    if (d.day_status === 'FULL' || d.available_count === 0) {
      return 'bg-stone-100 text-stone-600 border-stone-300';
    }
    return 'bg-emerald-50 text-[#062820] border-emerald-200';
  };

  const monthCells = useMemo(() => {
    const cells: Array<{ dateStr: string | null; dayNum?: number }> = [];
    for (let i = 0; i < monthMeta.firstWeekday; i++) {
      cells.push({ dateStr: null });
    }
    for (let dayNum = 1; dayNum <= monthMeta.daysInMonth; dayNum++) {
      const mm = String(cursorMonth0 + 1).padStart(2, '0');
      const dd = String(dayNum).padStart(2, '0');
      cells.push({ dateStr: `${cursorYear}-${mm}-${dd}`, dayNum });
    }
    return cells;
  }, [monthMeta, cursorYear, cursorMonth0]);

  return (
    <div className="bg-white border border-[#EAE9E4] rounded-2xl shadow-xs overflow-hidden">
      {/* Calendar Header Controls */}
      <div className="p-4 sm:p-5 border-b border-[#EAE9E4] flex flex-wrap items-center justify-between gap-3 bg-[#FBFBFA]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#062820] text-white flex items-center justify-center">
            <CalendarIcon className="w-4 h-4 text-emerald-200" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#062820]">{monthLabel}</div>
            <div className="text-[11px] text-stone-500">
              All times in IST (Asia/Kolkata) · {capacity.available_capacity} {capacity.unit_label} available
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Switcher */}
          <div className="inline-flex rounded-xl border border-[#EAE9E4] bg-white p-0.5">
            {(['month', 'week', 'day'] as CalendarViewMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors ${
                  view === mode
                    ? 'bg-[#062820] text-white'
                    : 'text-stone-600 hover:text-[#062820]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="p-2 rounded-xl border border-[#EAE9E4] bg-white hover:bg-[#F4F3EF] text-stone-700"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const y = parseInt(nowIST.dateStr.slice(0, 4), 10);
                const m0 = parseInt(nowIST.dateStr.slice(5, 7), 10) - 1;
                setCursorYear(y);
                setCursorMonth0(m0);
                onSelectDate(nowIST.dateStr);
                const range = getMonthDateRange(y, m0);
                onMonthChange?.(range.startDate, range.endDate);
              }}
              className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-[#EAE9E4] bg-white hover:bg-[#F4F3EF] text-[#062820]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="p-2 rounded-xl border border-[#EAE9E4] bg-white hover:bg-[#F4F3EF] text-stone-700"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="px-4 py-2.5 border-b border-[#EAE9E4] bg-white flex flex-wrap items-center gap-4 text-[11px] text-stone-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-stone-400" /> Booked / Unavailable
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" /> Break
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> Holiday
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Blocked
        </span>
      </div>

      {/* Body Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left/Top View: Month or Week or Day */}
        <div className={`${view === 'day' ? 'lg:col-span-12' : 'lg:col-span-7'} p-4 border-b lg:border-b-0 lg:border-r border-[#EAE9E4]`}>
          {view === 'month' && (
            <div>
              <div className="grid grid-cols-7 gap-1.5 mb-2">
                {WEEKDAY_HEADERS.map((w) => (
                  <div key={w} className="text-center text-[11px] font-semibold text-stone-500 py-1">
                    {w}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {monthCells.map((cell, idx) => {
                  if (!cell.dateStr) {
                    return <div key={`empty-${idx}`} className="h-16 sm:h-20 rounded-xl bg-[#FBFBFA]/50" />;
                  }
                  const d = dayMap.get(cell.dateStr);
                  const isSelected = cell.dateStr === selectedDate;
                  const isPast = cell.dateStr < nowIST.dateStr;
                  const isToday = cell.dateStr === nowIST.dateStr;
                  const dayBks = isAdmin ? adminBookingsForDate(cell.dateStr) : [];

                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => onSelectDate(cell.dateStr!)}
                      className={`h-16 sm:h-20 p-1.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                        isSelected
                          ? 'border-[#062820] ring-2 ring-[#062820]/20 bg-[#F0F5F3]'
                          : 'border-[#EAE9E4] hover:border-[#062820]/40 bg-white'
                      } ${isPast && !isAdmin ? 'opacity-55' : ''}`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`text-xs font-semibold ${
                            isToday
                              ? 'px-1.5 py-0.5 rounded-md bg-[#062820] text-white'
                              : 'text-stone-800'
                          }`}
                        >
                          {cell.dayNum}
                        </span>
                        {d && (
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${dayBadgeStyle(
                              d
                            )}`}
                          >
                            {d.day_status === 'OPEN'
                              ? `${d.available_count}`
                              : d.day_status.slice(0, 3)}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-stone-500 truncate w-full">
                        {isAdmin && dayBks.length > 0 ? (
                          <span className="font-semibold text-[#062820]">{dayBks.length} booked</span>
                        ) : d?.block_title ? (
                          d.block_title
                        ) : d?.day_status === 'OPEN' ? (
                          d.available_count > 0 ? `${d.available_count} slots` : 'Full'
                        ) : (
                          'Closed'
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {view === 'week' && (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2">
                Weekly Schedule (IST)
              </div>
              {weekDates.map((dateStr) => {
                const d = dayMap.get(dateStr);
                const isSelected = dateStr === selectedDate;
                const bks = isAdmin ? adminBookingsForDate(dateStr) : [];
                return (
                  <div
                    key={dateStr}
                    onClick={() => onSelectDate(dateStr)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-[#062820] bg-[#F0F5F3]'
                        : 'border-[#EAE9E4] hover:border-[#062820]/40 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-bold text-[#062820]">{formatISTDate(dateStr)}</div>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${dayBadgeStyle(d)}`}>
                        {d ? `${d.day_status} · ${d.available_count} open` : 'Unavailable'}
                      </span>
                    </div>
                    {d?.working_window && (
                      <div className="text-[11px] text-stone-500 mt-1">
                        Hours: {formatTime12h(d.working_window.start)} – {formatTime12h(d.working_window.end)} IST
                      </div>
                    )}
                    {isAdmin && bks.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {bks.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAdminBookingClick?.(b);
                            }}
                            className="text-[11px] px-2 py-1 rounded-lg bg-[#062820] text-white hover:opacity-90"
                          >
                            {b.start_time.slice(0, 5)} · {b.booking_code} ({b.client?.full_name || 'Client'})
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {view === 'day' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-[#062820]">{formatISTDate(selectedDate)}</h4>
                  <p className="text-xs text-stone-500">
                    {selectedDayData?.working_window
                      ? `Working Hours: ${formatTime12h(selectedDayData.working_window.start)} – ${formatTime12h(selectedDayData.working_window.end)} IST`
                      : selectedDayData?.block_title || 'Unavailable / Closed'}
                  </p>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${dayBadgeStyle(selectedDayData)}`}>
                  {selectedDayData?.day_status || 'CLOSED'}
                </span>
              </div>

              {isAdmin && adminBookingsForDate(selectedDate).length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#062820]">Scheduled Sessions</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {adminBookingsForDate(selectedDate).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onAdminBookingClick?.(b)}
                        className="p-3 rounded-xl border border-[#EAE9E4] bg-[#FBFBFA] hover:border-[#062820] text-left transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#062820]">
                            {formatTime12h(b.start_time)} – {formatTime12h(b.end_time)}
                          </span>
                          <span className="text-[10px] font-mono text-stone-500">{b.booking_code}</span>
                        </div>
                        <div className="text-xs font-medium text-stone-800 mt-1">
                          {b.project?.title || 'Session'} · {b.client?.full_name || 'Client'}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {(selectedDayData?.slots || []).map((slot) => {
                  const isAvail = slot.status === 'AVAILABLE';
                  const isPicked = selectedSlot === slot.start_time;
                  return (
                    <button
                      key={`${slot.start_time}-${slot.end_time}`}
                      type="button"
                      disabled={!isAvail || !onSelectSlot}
                      onClick={() => isAvail && onSelectSlot?.(selectedDate, slot)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        isPicked
                          ? 'bg-[#062820] text-white border-[#062820]'
                          : isAvail
                          ? 'bg-emerald-50/60 hover:bg-emerald-100/70 border-emerald-200 text-[#062820]'
                          : 'bg-stone-50 border-stone-200 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      <div className="text-xs font-semibold">{formatTime12h(slot.start_time)}</div>
                      <div className="text-[10px] mt-0.5 opacity-85">
                        {slot.status === 'AVAILABLE'
                          ? `${slot.duration_minutes}m · Available`
                          : slot.status === 'BOOKED'
                          ? 'Unavailable'
                          : slot.status === 'BREAK'
                          ? 'Break'
                          : slot.status === 'PAST_NOTICE'
                          ? 'Notice cutoff'
                          : 'Blocked'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Side Panel (for Month & Week views): Selected Day Time Slots */}
        {view !== 'day' && (
          <div className="lg:col-span-5 p-4 bg-[#FBFBFA] flex flex-col">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EAE9E4]">
              <div>
                <div className="text-xs font-bold text-[#062820]">{formatISTDate(selectedDate)}</div>
                <div className="text-[11px] text-stone-500">
                  {selectedDayData?.working_window
                    ? `${formatTime12h(selectedDayData.working_window.start)} – ${formatTime12h(
                        selectedDayData.working_window.end
                      )} IST`
                    : selectedDayData?.block_title || 'No working hours on this date'}
                </div>
              </div>
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${dayBadgeStyle(selectedDayData)}`}>
                {selectedDayData?.day_status || 'CLOSED'}
              </span>
            </div>

            {isAdmin && adminBookingsForDate(selectedDate).length > 0 && (
              <div className="mt-3 space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                  Confirmed / Active Sessions
                </div>
                {adminBookingsForDate(selectedDate).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onAdminBookingClick?.(b)}
                    className="w-full p-2.5 rounded-xl bg-white border border-[#EAE9E4] hover:border-[#062820] text-left flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#062820] truncate">
                        {b.booking_code} · {b.client?.full_name || 'Client'}
                      </div>
                      <div className="text-[11px] text-stone-500 truncate">
                        {formatTime12h(b.start_time)} – {formatTime12h(b.end_time)} · {b.project?.title}
                      </div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                      {b.status}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="mt-3 flex-1 overflow-y-auto max-h-[380px] space-y-1.5 pr-1">
              {!selectedDayData || selectedDayData.slots.length === 0 ? (
                <div className="py-10 text-center text-xs text-stone-500">
                  <Ban className="w-6 h-6 mx-auto mb-2 text-stone-400" />
                  {selectedDayData?.block_title
                    ? `Blocked: ${selectedDayData.block_title}`
                    : 'No sessions open on this date.'}
                </div>
              ) : (
                selectedDayData.slots.map((slot) => {
                  const isAvail = slot.status === 'AVAILABLE';
                  const isPicked = selectedSlot === slot.start_time;
                  return (
                    <button
                      key={`${slot.start_time}-${slot.end_time}`}
                      type="button"
                      disabled={!isAvail || !onSelectSlot}
                      onClick={() => isAvail && onSelectSlot?.(selectedDate, slot)}
                      className={`w-full px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs transition-all ${
                        isPicked
                          ? 'bg-[#062820] text-white border-[#062820] shadow-xs'
                          : isAvail
                          ? 'bg-white hover:bg-emerald-50 border-[#EAE9E4] hover:border-emerald-300 text-[#062820]'
                          : 'bg-stone-100/70 border-[#EAE9E4] text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 font-medium">
                        <Clock className="w-3.5 h-3.5" />
                        {slot.label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
                        {slot.status === 'AVAILABLE' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Available
                          </>
                        ) : slot.status === 'BOOKED' ? (
                          <>
                            <Lock className="w-3 h-3" /> Unavailable
                          </>
                        ) : slot.status === 'BREAK' ? (
                          <>
                            <Coffee className="w-3 h-3" /> Break
                          </>
                        ) : (
                          'Closed'
                        )}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
