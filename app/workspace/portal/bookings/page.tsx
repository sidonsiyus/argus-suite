'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  CalendarPlus,
  Clock,
  Loader2,
  RefreshCw,
  XCircle,
  Eye,
} from 'lucide-react';
import { WorkspaceBooking } from '@/lib/workspace/types';
import { formatISTDate, formatISTTimestamp, formatTime12h } from '@/lib/workspace/time';
import { WorkspaceStatusBadge } from '@/components/workspace/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/ToastProvider';

const TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'UPCOMING', label: 'Upcoming' },
  { id: 'Confirmed', label: 'Confirmed' },
  { id: 'Completed', label: 'Completed' },
  { id: 'Reschedule Requested', label: 'Rescheduling Requested' },
  { id: 'Cancelled', label: 'Cancelled' },
];

export default function ClientBookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState<WorkspaceBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('ALL');

  const [detailModal, setDetailModal] = useState<any | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<WorkspaceBooking | null>(null);
  const [cancelTarget, setCancelTarget] = useState<WorkspaceBooking | null>(null);

  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('10:00');
  const [reason, setReason] = useState('');
  const [acting, setActing] = useState(false);

  const loadBookings = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/workspace/bookings');
      const data = await res.json();
      setBookings(data.bookings || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const filtered = useMemo(() => {
    if (tab === 'ALL') return bookings;
    if (tab === 'UPCOMING') {
      return bookings.filter((b) =>
        ['Pending', 'Confirmed', 'Scheduled', 'In Progress', 'Reschedule Requested'].includes(b.status)
      );
    }
    return bookings.filter((b) => b.status === tab);
  }, [bookings, tab]);

  const openDetails = async (bookingId: string) => {
    const res = await fetch(`/api/workspace/bookings/${bookingId}`);
    const data = await res.json();
    if (res.ok) setDetailModal(data);
  };

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    try {
      setActing(true);
      const res = await fetch(`/api/workspace/bookings/${rescheduleTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'CLIENT_REQUEST_RESCHEDULE',
          booking_date: newDate,
          start_time: newTime,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to request reschedule.');
        return;
      }
      toast.success('Reschedule request submitted.');
      setRescheduleTarget(null);
      setReason('');
      await loadBookings();
    } finally {
      setActing(false);
    }
  };

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;
    try {
      setActing(true);
      const res = await fetch(`/api/workspace/bookings/${cancelTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'CLIENT_REQUEST_CANCELLATION',
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to cancel booking.');
        return;
      }
      toast.success(data.message || 'Booking cancelled and capacity released.');
      setCancelTarget(null);
      setReason('');
      await loadBookings();
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#062820]">My Bookings</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Track upcoming, confirmed, completed, and cancelled working sessions.
          </p>
        </div>
        <Link
          href="/workspace/portal/book"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#062820] text-white text-xs font-semibold hover:bg-[#0A352C]"
        >
          <CalendarPlus className="w-4 h-4" />
          New Booking
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
              tab === t.id
                ? 'bg-[#062820] text-white border-[#062820]'
                : 'bg-white text-stone-600 border-[#EAE9E4] hover:border-[#062820]/40'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 flex justify-center text-xs text-stone-500 items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading bookings...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-10 text-center text-xs text-stone-500">
          No bookings match this filter yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => {
            const canModify = !['Completed', 'Cancelled'].includes(b.status);
            return (
              <div
                key={b.id}
                className="bg-white border border-[#EAE9E4] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-[#062820]">{b.booking_code}</span>
                    <span className="text-xs font-mono text-stone-400">·</span>
                    <span className="text-xs font-mono text-stone-500">{b.project?.project_code}</span>
                    <WorkspaceStatusBadge status={b.status} />
                  </div>
                  <h3 className="text-sm font-bold text-[#062820] truncate">
                    {b.project?.title || 'Working Session'}
                  </h3>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-stone-600">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-stone-400" />
                      {formatISTDate(b.booking_date)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-stone-400" />
                      {formatTime12h(b.start_time)} – {formatTime12h(b.end_time)} IST ({b.duration_minutes}m)
                    </span>
                    <span>Category: <strong>{b.category?.name}</strong></span>
                    <span>Usage: <strong>{b.actual_usage ?? b.estimated_usage} units</strong></span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openDetails(b.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#EAE9E4] bg-[#FBFBFA] hover:bg-[#F4F3EF] text-xs font-semibold text-[#062820]"
                  >
                    <Eye className="w-3.5 h-3.5" /> Details
                  </button>
                  {canModify && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleTarget(b);
                          setNewDate(b.booking_date);
                          setNewTime(b.start_time.slice(0, 5));
                          setReason('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#EAE9E4] bg-white hover:bg-amber-50 text-xs font-semibold text-amber-800"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCancelTarget(b);
                          setReason('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(detailModal)}
        onClose={() => setDetailModal(null)}
        title={detailModal ? `${detailModal.booking.booking_code} · ${detailModal.booking.project?.title}` : ''}
        subtitle={detailModal ? `Project ${detailModal.booking.project?.project_code}` : ''}
        maxWidth="max-w-2xl"
      >
        {detailModal && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4] space-y-1.5">
              <div><strong>Date:</strong> {formatISTDate(detailModal.booking.booking_date)}</div>
              <div><strong>Time:</strong> {formatTime12h(detailModal.booking.start_time)} – {formatTime12h(detailModal.booking.end_time)} IST</div>
              <div><strong>Requirements:</strong> {detailModal.booking.project?.description}</div>
            </div>

            <div>
              <h4 className="font-bold text-[#062820] mb-2">Permitted Project Timeline</h4>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {(detailModal.activityLogs || []).map((l: any) => (
                  <div key={l.id} className="p-2.5 rounded-lg border border-[#EAE9E4]">
                    <div className="flex justify-between font-semibold text-[#062820]">
                      <span>{l.title}</span>
                      <span className="text-[10px] text-stone-400">{formatISTTimestamp(l.created_at)}</span>
                    </div>
                    <p className="text-stone-600 mt-0.5">{l.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title={`Request Reschedule · ${rescheduleTarget?.booking_code || ''}`}
      >
        <form onSubmit={handleRescheduleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-[#062820] mb-1">Preferred Date (IST)</label>
            <input
              type="date"
              required
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#062820] mb-1">Preferred Start Time (IST)</label>
            <input
              type="time"
              required
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#062820] mb-1">Reason</label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why you need to reschedule..."
              className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRescheduleTarget(null)} className="px-4 py-2 rounded-xl border border-[#EAE9E4]">
              Close
            </button>
            <button type="submit" disabled={acting} className="px-4 py-2 rounded-xl bg-[#062820] text-white font-semibold">
              {acting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Cancel Modal */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Cancel Booking · ${cancelTarget?.booking_code || ''}`}
      >
        <form onSubmit={handleCancelSubmit} className="space-y-4 text-xs">
          <p className="text-stone-600">
            Cancelling outside the deadline window releases your reserved slot and Claude capacity immediately. Inside the deadline window, a cancellation request is sent to the administrator.
          </p>
          <div>
            <label className="block font-semibold text-[#062820] mb-1">Cancellation Reason</label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Please share a short reason..."
              className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCancelTarget(null)} className="px-4 py-2 rounded-xl border border-[#EAE9E4]">
              Keep Booking
            </button>
            <button type="submit" disabled={acting} className="px-4 py-2 rounded-xl bg-rose-600 text-white font-semibold">
              {acting ? 'Processing...' : 'Confirm Cancellation'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
