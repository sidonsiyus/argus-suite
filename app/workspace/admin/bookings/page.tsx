'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  Search,
  Table as TableIcon,
  XCircle,
} from 'lucide-react';
import { WorkCategory, WorkspaceBooking } from '@/lib/workspace/types';
import { formatISTDate, formatISTTimestamp, formatTime12h, getNowIST } from '@/lib/workspace/time';
import { WorkspaceStatusBadge } from '@/components/workspace/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { ClientDeliverableButton } from '@/components/workspace/ClientDeliverableButton';
import { useToast } from '@/components/ui/ToastProvider';

export default function AdminBookingsPage() {
  const toast = useToast();
  const nowIST = getNowIST();

  const [viewMode, setViewMode] = useState<'table' | 'daily' | 'calendar'>('table');
  const [bookings, setBookings] = useState<WorkspaceBooking[]>([]);
  const [categories, setCategories] = useState<WorkCategory[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [clientFilter, setClientFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Detail Drawer/Modal
  const [selectedDetail, setSelectedDetail] = useState<any | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editDuration, setEditDuration] = useState(60);
  const [editCategoryId, setEditCategoryId] = useState('');
  const [editStatus, setEditStatus] = useState('Confirmed');
  const [editEstUsage, setEditEstUsage] = useState(10);
  const [reconcileUsage, setReconcileUsage] = useState(10);
  const [privateNote, setPrivateNote] = useState('');

  // Manual Booking Modal
  const [manualOpen, setManualOpen] = useState(false);
  const [mClientId, setMClientId] = useState('');
  const [mCatId, setMCatId] = useState('');
  const [mTitle, setMTitle] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mDate, setMDate] = useState(nowIST.dateStr);
  const [mStart, setMStart] = useState('10:00');
  const [mDuration, setMDuration] = useState(60);
  const [mUsage, setMUsage] = useState(10);
  const [mOverride, setMOverride] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [bRes, cRes, clRes] = await Promise.all([
        fetch('/api/workspace/bookings'),
        fetch('/api/workspace/admin/categories'),
        fetch('/api/workspace/admin/clients'),
      ]);
      const [bData, cData, clData] = await Promise.all([bRes.json(), cRes.json(), clRes.json()]);
      setBookings(bData.bookings || []);
      const cats = cData.categories || [];
      setCategories(cats);
      if (cats.length > 0 && !mCatId) setMCatId(cats[0].id);
      const cls = clData.clients || [];
      setClients(cls);
      if (cls.length > 0 && !mClientId) setMClientId(cls[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && b.category_id !== categoryFilter) return false;
      if (clientFilter !== 'ALL' && b.client_id !== clientFilter) return false;
      if (dateFilter && b.booking_date !== dateFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${b.booking_code} ${b.project?.project_code || ''} ${b.project?.title || ''} ${b.client?.full_name || ''} ${b.client?.email || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, statusFilter, categoryFilter, clientFilter, dateFilter, searchQuery]);

  const openDetail = async (id: string) => {
    const res = await fetch(`/api/workspace/bookings/${id}`);
    const data = await res.json();
    if (res.ok && data.booking) {
      setSelectedDetail(data);
      setEditDate(data.booking.booking_date);
      setEditStart(String(data.booking.start_time).slice(0, 5));
      setEditDuration(data.booking.duration_minutes);
      setEditCategoryId(data.booking.category_id);
      setEditStatus(data.booking.status);
      setEditEstUsage(Number(data.booking.estimated_usage || 0));
      setReconcileUsage(Number(data.booking.actual_usage ?? data.booking.estimated_usage ?? 0));
      setPrivateNote('');
    }
  };

  const handleAdminAction = async (action: string, extra: Record<string, any> = {}) => {
    if (!selectedDetail?.booking) return;
    try {
      setSaving(true);
      const res = await fetch(`/api/workspace/bookings/${selectedDetail.booking.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Action failed.');
        return;
      }
      toast.success('Booking updated.');
      await openDetail(selectedDetail.booking.id);
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const addPrivateNote = async () => {
    if (!selectedDetail?.booking || !privateNote.trim()) return;
    const res = await fetch(`/api/workspace/projects/${selectedDetail.booking.project_id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ private_note: privateNote.trim() }),
    });
    if (res.ok) {
      toast.success('Private admin note saved.');
      setPrivateNote('');
      await openDetail(selectedDetail.booking.id);
    }
  };

  const createManualBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await fetch('/api/workspace/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: mClientId,
          category_id: mCatId,
          project_title: mTitle,
          project_description: mDesc || 'Manually scheduled session by administrator.',
          booking_date: mDate,
          start_time: mStart,
          duration_minutes: Number(mDuration),
          estimated_usage: Number(mUsage),
          admin_override: mOverride,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Manual booking failed.');
        return;
      }
      toast.success(`Created booking ${data.booking_code}`);
      setManualOpen(false);
      setMTitle('');
      setMDesc('');
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const dailyFocusDate = dateFilter || nowIST.dateStr;
  const dailyBookings = bookings
    .filter((b) => b.booking_date === dailyFocusDate && b.status !== 'Cancelled')
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#062820]">Booking Management</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Manage all client sessions, approve reschedules, reconcile Claude usage, and create manual bookings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#EAE9E4] bg-white p-0.5 text-xs">
            {[
              { id: 'table', label: 'Table', icon: TableIcon },
              { id: 'daily', label: 'Daily Schedule', icon: Clock },
              { id: 'calendar', label: 'Grouped Dates', icon: CalendarIcon },
            ].map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setViewMode(v.id as any)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold ${
                    viewMode === v.id ? 'bg-[#062820] text-white' : 'text-stone-600'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {v.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setManualOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#062820] text-white text-xs font-semibold hover:bg-[#0A352C]"
          >
            <Plus className="w-4 h-4" />
            Manual Booking
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ID, Project, Client..."
            className="w-full pl-8 pr-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
          />
        </div>
        <select value={clientFilter} onChange={(e) => setClientFilter(e.target.value)} className="px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl">
          <option value="ALL">All Clients</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.full_name} ({c.email})</option>
          ))}
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl">
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl">
          <option value="ALL">All Statuses</option>
          {['Pending', 'Confirmed', 'Scheduled', 'In Progress', 'Completed', 'Reschedule Requested', 'Cancellation Requested', 'Cancelled'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
        />
      </div>

      {loading ? (
        <div className="py-12 flex justify-center text-xs text-stone-500 gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading bookings...
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white border border-[#EAE9E4] rounded-2xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FBFBFA] border-b border-[#EAE9E4] text-stone-500">
              <tr>
                <th className="py-3 px-4">Booking</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Project &amp; Category</th>
                <th className="py-3 px-4">Date &amp; Time (IST)</th>
                <th className="py-3 px-4">Usage</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE9E4]">
              {filtered.map((b) => (
                <tr
                  key={b.id}
                  onClick={() => openDetail(b.id)}
                  className="hover:bg-[#FBFBFA] cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4 font-mono font-bold text-[#062820]">{b.booking_code}</td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#062820]">{b.client?.full_name || 'Client'}</div>
                    <div className="text-[10px] text-stone-500">{b.client?.email}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-stone-800">{b.project?.title}</div>
                    <div className="text-[10px] text-stone-500">{b.project?.project_code} · {b.category?.name}</div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-medium">{formatISTDate(b.booking_date)}</div>
                    <div className="text-[10px] text-stone-500">
                      {formatTime12h(b.start_time)} – {formatTime12h(b.end_time)} ({b.duration_minutes}m)
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {b.actual_usage != null ? `${b.actual_usage} actual` : `${b.estimated_usage} est.`}
                  </td>
                  <td className="py-3 px-4">
                    <WorkspaceStatusBadge status={b.status} />
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-stone-500">
                    No bookings found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : viewMode === 'daily' ? (
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#062820]">Daily Schedule · {formatISTDate(dailyFocusDate)}</h3>
            <span className="text-xs text-stone-500">{dailyBookings.length} active sessions</span>
          </div>
          {dailyBookings.length === 0 ? (
            <p className="text-xs text-stone-500 py-6 text-center">No sessions scheduled for {dailyFocusDate}.</p>
          ) : (
            <div className="space-y-2.5">
              {dailyBookings.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => openDetail(b.id)}
                  className="w-full p-4 rounded-xl border border-[#EAE9E4] bg-[#FBFBFA] hover:border-[#062820] flex flex-wrap items-center justify-between gap-3 text-left text-xs"
                >
                  <div>
                    <div className="font-bold text-[#062820]">
                      {formatTime12h(b.start_time)} – {formatTime12h(b.end_time)} IST · {b.booking_code}
                    </div>
                    <div className="text-stone-600 mt-0.5">
                      {b.client?.full_name} — {b.project?.title} ({b.category?.name})
                    </div>
                  </div>
                  <WorkspaceStatusBadge status={b.status} />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from(new Set(filtered.map((b) => b.booking_date))).map((dateStr) => {
            const list = filtered.filter((b) => b.booking_date === dateStr);
            return (
              <div key={dateStr} className="bg-white border border-[#EAE9E4] rounded-2xl p-4 space-y-2.5">
                <div className="text-xs font-bold text-[#062820] border-b border-[#EAE9E4] pb-2">
                  {formatISTDate(dateStr)} ({list.length})
                </div>
                {list.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => openDetail(b.id)}
                    className="w-full p-2.5 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4] hover:border-[#062820] text-left text-xs"
                  >
                    <div className="flex justify-between font-semibold text-[#062820]">
                      <span>{formatTime12h(b.start_time)}</span>
                      <WorkspaceStatusBadge status={b.status} />
                    </div>
                    <div className="truncate font-medium mt-1">{b.project?.title}</div>
                    <div className="text-[10px] text-stone-500">{b.client?.full_name}</div>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* Detailed Booking Panel Modal */}
      <Modal
        isOpen={Boolean(selectedDetail)}
        onClose={() => setSelectedDetail(null)}
        title={selectedDetail ? `${selectedDetail.booking.booking_code} · ${selectedDetail.booking.project?.title}` : ''}
        subtitle={
          selectedDetail
            ? `Client: ${selectedDetail.booking.client?.full_name} (${selectedDetail.booking.client?.email})`
            : ''
        }
        maxWidth="max-w-3xl"
      >
        {selectedDetail && (
          <div className="space-y-5 text-xs">
            {/* Reschedule Request Alert */}
            {selectedDetail.booking.status === 'Reschedule Requested' && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-amber-900">Client Requested Reschedule</div>
                  <div className="text-amber-800">
                    Target: {selectedDetail.booking.reschedule_requested_date} at{' '}
                    {String(selectedDetail.booking.reschedule_requested_start_time || '').slice(0, 5)} IST ·{' '}
                    {selectedDetail.booking.reschedule_reason}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleAdminAction('ADMIN_APPROVE_RESCHEDULE')}
                  className="px-3 py-1.5 rounded-xl bg-[#062820] text-white font-semibold"
                >
                  Approve Reschedule
                </button>
              </div>
            )}

            {/* Requirements & Files */}
            <div className="p-3.5 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4] space-y-2">
              <div><strong>Project:</strong> {selectedDetail.booking.project?.project_code}</div>
              <div><strong>Requirements:</strong> {selectedDetail.booking.project?.description}</div>
              {selectedDetail.booking.client_notes && (
                <div><strong>Client Notes:</strong> {selectedDetail.booking.client_notes}</div>
              )}
              {(selectedDetail.files || []).length > 0 && (
                <div className="pt-2 space-y-1">
                  <strong>Attached Files:</strong>
                  {selectedDetail.files.map((f: any) => (
                    <div key={f.id} className="flex items-center justify-between bg-white p-2 rounded-lg border border-[#EAE9E4]">
                      <span>{f.file_name} ({f.file_kind})</span>
                      <ClientDeliverableButton fileId={f.id} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Edit & Reschedule Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-[#EAE9E4] space-y-3">
                <div className="font-bold text-[#062820]">Reschedule Date / Time (IST)</div>
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} className="px-2.5 py-2 border border-[#EAE9E4] rounded-xl" />
                  <input type="time" value={editStart} onChange={(e) => setEditStart(e.target.value)} className="px-2.5 py-2 border border-[#EAE9E4] rounded-xl" />
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    handleAdminAction('ADMIN_RESCHEDULE', {
                      booking_date: editDate,
                      start_time: editStart,
                      duration_minutes: Number(editDuration),
                    })
                  }
                  className="w-full py-2 rounded-xl bg-[#062820] text-white font-semibold"
                >
                  Save New Date &amp; Time
                </button>
              </div>

              <div className="p-4 rounded-xl border border-[#EAE9E4] space-y-3">
                <div className="font-bold text-[#062820]">Edit Status, Category &amp; Allocation</div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} className="px-2.5 py-2 border border-[#EAE9E4] rounded-xl">
                    {['Pending', 'Confirmed', 'Scheduled', 'In Progress', 'Completed', 'Reschedule Requested', 'Cancellation Requested'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <select value={editCategoryId} onChange={(e) => setEditCategoryId(e.target.value)} className="px-2.5 py-2 border border-[#EAE9E4] rounded-xl">
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <input type="number" min={15} step={15} value={editDuration} onChange={(e) => setEditDuration(Number(e.target.value))} className="px-2.5 py-2 border border-[#EAE9E4] rounded-xl" title="Duration (min)" />
                  <input type="number" min={0} step={0.5} value={editEstUsage} onChange={(e) => setEditEstUsage(Number(e.target.value))} className="px-2.5 py-2 border border-[#EAE9E4] rounded-xl" title="Estimated Claude Usage" />
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    handleAdminAction('ADMIN_UPDATE', {
                      status: editStatus,
                      category_id: editCategoryId,
                      duration_minutes: Number(editDuration),
                      estimated_usage: Number(editEstUsage),
                    })
                  }
                  className="w-full py-2 rounded-xl border border-[#EAE9E4] bg-[#FBFBFA] font-semibold text-[#062820]"
                >
                  Update Booking Fields
                </button>
              </div>
            </div>

            {/* Complete & Reconcile Actual Usage + Cancel */}
            <div className="p-4 rounded-xl border border-[#EAE9E4] bg-[#FBFBFA] flex flex-wrap items-end justify-between gap-3">
              <div className="flex items-end gap-2">
                <div>
                  <label className="block font-semibold text-[#062820] mb-1">
                    Actual Claude Usage (Reconcile &amp; Complete)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={reconcileUsage}
                    onChange={(e) => setReconcileUsage(Number(e.target.value))}
                    className="w-36 px-3 py-2 bg-white border border-[#EAE9E4] rounded-xl"
                  />
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    handleAdminAction('ADMIN_RECONCILE', {
                      actual_usage: Number(reconcileUsage),
                      actual_duration_minutes: Number(editDuration),
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 text-white font-semibold"
                >
                  <CheckCircle2 className="w-4 h-4" /> Complete &amp; Reconcile
                </button>
              </div>

              {selectedDetail.booking.status !== 'Cancelled' && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    handleAdminAction('ADMIN_CANCEL', { reason: 'Cancelled by administrator' })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white font-semibold"
                >
                  <XCircle className="w-4 h-4" /> Cancel &amp; Release Capacity
                </button>
              )}
            </div>

            {/* Private Admin Notes */}
            <div className="space-y-2">
              <div className="font-bold text-[#062820]">Private Administrator Notes (Hidden from Clients)</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={privateNote}
                  onChange={(e) => setPrivateNote(e.target.value)}
                  placeholder="Add an internal note..."
                  className="flex-1 px-3 py-2 border border-[#EAE9E4] rounded-xl"
                />
                <button type="button" onClick={addPrivateNote} className="px-4 py-2 rounded-xl bg-[#062820] text-white font-semibold">
                  Save Note
                </button>
              </div>
              {(selectedDetail.adminNotes || []).map((n: any) => (
                <div key={n.id} className="p-2.5 rounded-lg bg-amber-50/50 border border-amber-200/70">
                  <div className="text-[10px] text-stone-400">{formatISTTimestamp(n.created_at)}</div>
                  <div>{n.content}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      {/* Manual Booking Modal */}
      <Modal
        isOpen={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Create Manual Booking"
        subtitle="Administrator direct booking with optional capacity/hours override"
      >
        <form onSubmit={createManualBooking} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold mb-1">Client</label>
            <select value={mClientId} onChange={(e) => setMClientId(e.target.value)} className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl">
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.full_name} ({c.email})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Category</label>
            <select value={mCatId} onChange={(e) => setMCatId(e.target.value)} className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl">
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Project Title</label>
            <input type="text" required value={mTitle} onChange={(e) => setMTitle(e.target.value)} className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Requirements</label>
            <textarea rows={2} value={mDesc} onChange={(e) => setMDesc(e.target.value)} className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Date (IST)</label>
              <input type="date" required value={mDate} onChange={(e) => setMDate(e.target.value)} className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Start Time (IST)</label>
              <input type="time" required value={mStart} onChange={(e) => setMStart(e.target.value)} className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Duration (min)</label>
              <input type="number" min={15} step={15} value={mDuration} onChange={(e) => setMDuration(Number(e.target.value))} className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Estimated Claude Units</label>
              <input type="number" min={0} step={0.5} value={mUsage} onChange={(e) => setMUsage(Number(e.target.value))} className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl" />
            </div>
          </div>
          <label className="flex items-center gap-2 font-medium">
            <input type="checkbox" checked={mOverride} onChange={(e) => setMOverride(e.target.checked)} />
            Allow admin override of working hours &amp; capacity limits
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setManualOpen(false)} className="px-4 py-2 rounded-xl border border-[#EAE9E4]">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#062820] text-white font-semibold">
              {saving ? 'Creating...' : 'Create Booking'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
