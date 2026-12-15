'use client';

import React, { useEffect, useState } from 'react';
import { CalendarOff, Loader2, Plus, Trash2 } from 'lucide-react';
import {
  AvailabilitySlotOverride,
  BlockedPeriod,
  CapacitySummary,
  DayAvailabilitySummary,
  WorkspaceBooking,
} from '@/lib/workspace/types';
import { getMonthDateRange, getNowIST } from '@/lib/workspace/time';
import { InteractiveCalendar } from '@/components/workspace/InteractiveCalendar';
import { useToast } from '@/components/ui/ToastProvider';

export default function AdminCalendarPage() {
  const toast = useToast();
  const nowIST = getNowIST();
  const [selectedDate, setSelectedDate] = useState(nowIST.dateStr);
  const [days, setDays] = useState<DayAvailabilitySummary[]>([]);
  const [capacity, setCapacity] = useState<CapacitySummary | null>(null);
  const [bookings, setBookings] = useState<WorkspaceBooking[]>([]);
  const [blockedPeriods, setBlockedPeriods] = useState<BlockedPeriod[]>([]);
  const [overrides, setOverrides] = useState<AvailabilitySlotOverride[]>([]);
  const [loading, setLoading] = useState(true);

  // Date override form
  const [ovAvail, setOvAvail] = useState(true);
  const [ovStart, setOvStart] = useState('09:00');
  const [ovEnd, setOvEnd] = useState('18:00');
  const [ovNote, setOvNote] = useState('');

  // Block period form
  const [blkTitle, setBlkTitle] = useState('');
  const [blkType, setBlkType] = useState<'HOLIDAY' | 'BREAK' | 'BLOCKED' | 'MAINTENANCE'>('HOLIDAY');
  const [blkStart, setBlkStart] = useState(nowIST.dateStr);
  const [blkEnd, setBlkEnd] = useState(nowIST.dateStr);
  const [blkAllDay, setBlkAllDay] = useState(true);
  const [blkTimeStart, setBlkTimeStart] = useState('13:00');
  const [blkTimeEnd, setBlkTimeEnd] = useState('15:00');

  const loadAll = async (start?: string, end?: string) => {
    const y = parseInt(nowIST.dateStr.slice(0, 4), 10);
    const m0 = parseInt(nowIST.dateStr.slice(5, 7), 10) - 1;
    const range = getMonthDateRange(y, m0);
    const s = start || range.startDate;
    const e = end || range.endDate;

    const [availRes, bkRes, adminAvailRes] = await Promise.all([
      fetch(`/api/workspace/availability?start=${s}&end=${e}`),
      fetch('/api/workspace/bookings'),
      fetch('/api/workspace/admin/availability'),
    ]);
    const [availData, bkData, adminAvailData] = await Promise.all([
      availRes.json(),
      bkRes.json(),
      adminAvailRes.json(),
    ]);
    if (availData.days) setDays(availData.days);
    if (availData.capacity) setCapacity(availData.capacity);
    setBookings(bkData.bookings || []);
    setBlockedPeriods(adminAvailData.blockedPeriods || []);
    setOverrides(adminAvailData.overrides || []);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const saveDateOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/workspace/admin/availability', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'UPSERT',
        slot_date: selectedDate,
        is_available: ovAvail,
        start_time: ovAvail ? ovStart : null,
        end_time: ovAvail ? ovEnd : null,
        note: ovNote,
      }),
    });
    if (res.ok) {
      toast.success(`Custom hours saved for ${selectedDate}.`);
      await loadAll();
    } else {
      toast.error('Failed to save custom hours.');
    }
  };

  const removeDateOverride = async (dateStr: string) => {
    await fetch('/api/workspace/admin/availability', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'DELETE', slot_date: dateStr }),
    });
    toast.success('Override removed.');
    await loadAll();
  };

  const addBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/workspace/admin/availability', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'CREATE',
        title: blkTitle,
        block_type: blkType,
        start_date: blkStart,
        end_date: blkEnd,
        all_day: blkAllDay,
        start_time: blkAllDay ? null : blkTimeStart,
        end_time: blkAllDay ? null : blkTimeEnd,
      }),
    });
    if (res.ok) {
      toast.success('Blocked period / holiday created.');
      setBlkTitle('');
      await loadAll();
    } else {
      toast.error('Failed to add blocked period.');
    }
  };

  const removeBlock = async (id: string) => {
    await fetch('/api/workspace/admin/availability', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'DELETE', id }),
    });
    toast.success('Blocked period removed.');
    await loadAll();
  };

  if (loading || !capacity) {
    return (
      <div className="py-20 flex justify-center items-center gap-2 text-xs text-stone-500">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading calendar...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#062820]">Booking Calendar &amp; Overrides</h1>
        <p className="text-xs text-stone-500 mt-0.5">
          View all sessions, set custom hours for individual dates, and manage holidays or blocked periods.
        </p>
      </div>

      <InteractiveCalendar
        days={days}
        capacity={capacity}
        selectedDate={selectedDate}
        onSelectDate={(d) => {
          setSelectedDate(d);
          setBlkStart(d);
          setBlkEnd(d);
        }}
        adminBookings={bookings}
        isAdmin
        onMonthChange={(s, e) => loadAll(s, e)}
      />

      {/* Custom Date Hours + Holidays / Blocked Dates */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={saveDateOverride} className="bg-white border border-[#EAE9E4] rounded-2xl p-5 space-y-4 text-xs">
          <div className="text-sm font-bold text-[#062820]">
            Custom Working Hours for {selectedDate}
          </div>
          <label className="flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={ovAvail}
              onChange={(e) => setOvAvail(e.target.checked)}
            />
            Open for bookings on {selectedDate}
          </label>
          {ovAvail && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Start Time (IST)</label>
                <input type="time" value={ovStart} onChange={(e) => setOvStart(e.target.value)} className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold mb-1">End Time (IST)</label>
                <input type="time" value={ovEnd} onChange={(e) => setOvEnd(e.target.value)} className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl" />
              </div>
            </div>
          )}
          <input
            type="text"
            value={ovNote}
            onChange={(e) => setOvNote(e.target.value)}
            placeholder="Optional note (e.g., Extended evening hours)"
            className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#062820] text-white font-semibold">
            Save Custom Date Hours
          </button>

          {overrides.length > 0 && (
            <div className="pt-3 border-t border-[#EAE9E4] space-y-1.5">
              <div className="font-semibold text-stone-500">Active Date Overrides</div>
              {overrides.map((o) => (
                <div key={o.id} className="flex items-center justify-between p-2 rounded-lg bg-[#FBFBFA] border border-[#EAE9E4]">
                  <span>
                    <strong>{o.slot_date}</strong> · {o.is_available ? `${o.start_time?.slice(0, 5)}–${o.end_time?.slice(0, 5)}` : 'Closed'}
                  </span>
                  <button type="button" onClick={() => removeDateOverride(o.slot_date)} className="text-rose-600 p-1">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>

        <form onSubmit={addBlock} className="bg-white border border-[#EAE9E4] rounded-2xl p-5 space-y-4 text-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-[#062820]">
            <CalendarOff className="w-4 h-4 text-rose-600" />
            Add Holiday, Break, or Blocked Date
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={blkTitle}
              onChange={(e) => setBlkTitle(e.target.value)}
              placeholder="Title (e.g., Public Holiday)"
              className="px-3 py-2 border border-[#EAE9E4] rounded-xl"
            />
            <select
              value={blkType}
              onChange={(e) => setBlkType(e.target.value as any)}
              className="px-3 py-2 border border-[#EAE9E4] rounded-xl"
            >
              <option value="HOLIDAY">Holiday</option>
              <option value="BLOCKED">Blocked Date</option>
              <option value="BREAK">Break Period</option>
              <option value="MAINTENANCE">Maintenance</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Start Date</label>
              <input type="date" required value={blkStart} onChange={(e) => setBlkStart(e.target.value)} className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold mb-1">End Date</label>
              <input type="date" required value={blkEnd} onChange={(e) => setBlkEnd(e.target.value)} className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl" />
            </div>
          </div>
          <label className="flex items-center gap-2 font-medium">
            <input type="checkbox" checked={blkAllDay} onChange={(e) => setBlkAllDay(e.target.checked)} />
            Block full day(s)
          </label>
          {!blkAllDay && (
            <div className="grid grid-cols-2 gap-3">
              <input type="time" value={blkTimeStart} onChange={(e) => setBlkTimeStart(e.target.value)} className="px-3 py-2 border border-[#EAE9E4] rounded-xl" />
              <input type="time" value={blkTimeEnd} onChange={(e) => setBlkTimeEnd(e.target.value)} className="px-3 py-2 border border-[#EAE9E4] rounded-xl" />
            </div>
          )}
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#062820] text-white font-semibold">
            <Plus className="w-3.5 h-3.5" /> Add Block
          </button>

          {blockedPeriods.length > 0 && (
            <div className="pt-3 border-t border-[#EAE9E4] space-y-1.5">
              <div className="font-semibold text-stone-500">Blocked Periods &amp; Holidays</div>
              {blockedPeriods.map((b) => (
                <div key={b.id} className="flex items-center justify-between p-2 rounded-lg bg-[#FBFBFA] border border-[#EAE9E4]">
                  <span>
                    <strong>{b.title}</strong> ({b.block_type}) · {b.start_date} to {b.end_date}
                  </span>
                  <button type="button" onClick={() => removeBlock(b.id)} className="text-rose-600 p-1">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
