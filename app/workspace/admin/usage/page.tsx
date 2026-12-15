'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Cpu,
  History,
  Loader2,
  MinusCircle,
  PlusCircle,
  RefreshCw,
  Settings2,
} from 'lucide-react';
import { CapacitySummary, UsageTransaction } from '@/lib/workspace/types';
import { CapacityIndicator } from '@/components/workspace/CapacityIndicator';
import { formatISTTimestamp } from '@/lib/workspace/time';
import { useToast } from '@/components/ui/ToastProvider';

export default function AdminClaudeUsagePage() {
  const toast = useToast();
  const [capacity, setCapacity] = useState<CapacitySummary | null>(null);
  const [periods, setPeriods] = useState({ dailyUsage: 0, weeklyUsage: 0, monthlyUsage: 0 });
  const [reservations, setReservations] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<UsageTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const [adjustAction, setAdjustAction] = useState<'MANUAL_ADD' | 'MANUAL_DEDUCT' | 'SET_CAPACITY' | 'SET_ACTUAL'>('MANUAL_ADD');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [unitLabel, setUnitLabel] = useState('Claude Units');
  const [defaultPerHour, setDefaultPerHour] = useState(10);
  const [approachingPct, setApproachingPct] = useState(70);
  const [lowPct, setLowPct] = useState(90);
  const [resetPeriod, setResetPeriod] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM'>('MONTHLY');

  const loadUsage = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/workspace/admin/usage');
      const data = await res.json();
      if (data.capacity) {
        setCapacity(data.capacity);
        setUnitLabel(data.capacity.unit_label || 'Claude Units');
        setDefaultPerHour(data.capacity.default_allocation_per_hour || 10);
        setApproachingPct(data.capacity.approaching_threshold_pct || 70);
        setLowPct(data.capacity.low_threshold_pct || 90);
        setResetPeriod(data.capacity.reset_period || 'MONTHLY');
      }
      if (data.periods) setPeriods(data.periods);
      setReservations(data.activeReservations || []);
      setTransactions(data.transactions || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsage();
  }, []);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (isNaN(num) || num < 0) {
      toast.error('Enter a valid non-negative number.');
      return;
    }
    try {
      setSubmitting(true);
      const res = await fetch('/api/workspace/admin/usage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: adjustAction,
          amount: num,
          reason: reason.trim() || `Administrator ${adjustAction.toLowerCase()}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to adjust usage.');
        return;
      }
      toast.success('Claude usage ledger updated.');
      setAmount('');
      setReason('');
      await loadUsage();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await fetch('/api/workspace/admin/usage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'UPDATE_CONFIG',
          unit_label: unitLabel,
          default_allocation_per_hour: Number(defaultPerHour),
          approaching_threshold_pct: Number(approachingPct),
          low_threshold_pct: Number(lowPct),
          reset_period: resetPeriod,
        }),
      });
      if (!res.ok) {
        toast.error('Failed to save configuration.');
        return;
      }
      toast.success('Usage configuration saved.');
      await loadUsage();
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetCycle = async () => {
    if (!confirm('Reset actual consumption to 0 and log a period reset transaction?')) return;
    const res = await fetch('/api/workspace/admin/usage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'PERIOD_RESET',
        reason: 'Manual cycle reset by administrator',
      }),
    });
    if (res.ok) {
      toast.success('Usage cycle reset recorded.');
      await loadUsage();
    }
  };

  if (loading || !capacity) {
    return (
      <div className="py-20 flex justify-center items-center gap-2 text-xs text-stone-500">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Claude Usage Monitor...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#062820]">Claude Usage Monitor</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Administrator-controlled usage tracker with modular capacity formula, active reservations, and immutable ledger.
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetCycle}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#EAE9E4] bg-white hover:bg-[#F4F3EF] text-xs font-semibold text-[#062820]"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Reset Usage Cycle
        </button>
      </div>

      {/* Warning banner */}
      {(capacity.status_level === 'LOW' || capacity.status_level === 'EXHAUSTED') && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <div>
            <strong>Capacity Alert ({capacity.status_level}):</strong> Only {capacity.available_capacity} {capacity.unit_label} remain available. New client bookings exceeding this limit are blocked automatically.
          </div>
        </div>
      )}

      <CapacityIndicator capacity={capacity} />

      {/* Daily / Weekly / Monthly */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Daily Usage (Today IST)</div>
          <div className="text-xl font-bold text-[#062820] mt-1">{periods.dailyUsage} {capacity.unit_label}</div>
        </div>
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Weekly Usage (7 Days)</div>
          <div className="text-xl font-bold text-[#062820] mt-1">{periods.weeklyUsage} {capacity.unit_label}</div>
        </div>
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Monthly Usage</div>
          <div className="text-xl font-bold text-[#062820] mt-1">{periods.monthlyUsage} {capacity.unit_label}</div>
        </div>
      </div>

      {/* Controls: Adjust Usage + Threshold Configuration */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleAdjust} className="bg-white border border-[#EAE9E4] rounded-2xl p-5 space-y-4 text-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-[#062820]">
            <Cpu className="w-4 h-4 text-emerald-700" />
            Adjust Capacity &amp; Consumption
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'MANUAL_ADD', label: 'Add Usage', icon: PlusCircle },
              { id: 'MANUAL_DEDUCT', label: 'Deduct Usage', icon: MinusCircle },
              { id: 'SET_CAPACITY', label: 'Set Total Capacity', icon: Settings2 },
              { id: 'SET_ACTUAL', label: 'Override Actual', icon: RefreshCw },
            ].map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAdjustAction(opt.id as any)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border font-semibold ${
                    adjustAction === opt.id
                      ? 'bg-[#062820] text-white border-[#062820]'
                      : 'bg-[#FBFBFA] text-stone-700 border-[#EAE9E4]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div>
            <label className="block font-semibold text-[#062820] mb-1">
              Amount ({capacity.unit_label})
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g., 15"
              className="w-full px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#062820] mb-1">
              Audit Note / Reason <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why this capacity or usage adjustment was made..."
              className="w-full px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[#062820] text-white font-semibold hover:bg-[#0A352C] disabled:opacity-50"
          >
            Record Usage Adjustment
          </button>
        </form>

        <form onSubmit={handleSaveConfig} className="bg-white border border-[#EAE9E4] rounded-2xl p-5 space-y-4 text-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-[#062820]">
            <Settings2 className="w-4 h-4 text-emerald-700" />
            Threshold &amp; Unit Configuration
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#062820] mb-1">Unit Label</label>
              <input
                type="text"
                value={unitLabel}
                onChange={(e) => setUnitLabel(e.target.value)}
                className="w-full px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#062820] mb-1">Default Allocation / Hr</label>
              <input
                type="number"
                step="0.5"
                value={defaultPerHour}
                onChange={(e) => setDefaultPerHour(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#062820] mb-1">Approaching Alert (%)</label>
              <input
                type="number"
                min={1}
                max={99}
                value={approachingPct}
                onChange={(e) => setApproachingPct(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#062820] mb-1">Low Capacity Alert (%)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={lowPct}
                onChange={(e) => setLowPct(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#062820] mb-1">Reset Schedule</label>
            <select
              value={resetPeriod}
              onChange={(e) => setResetPeriod(e.target.value as any)}
              className="w-full px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
            >
              <option value="DAILY">Daily</option>
              <option value="WEEKLY">Weekly</option>
              <option value="MONTHLY">Monthly</option>
              <option value="CUSTOM">Custom</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl border border-[#EAE9E4] bg-[#FBFBFA] hover:bg-[#F4F3EF] text-[#062820] font-semibold"
          >
            Save Threshold Configuration
          </button>
        </form>
      </div>

      {/* Active Reservations */}
      <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5">
        <h3 className="text-sm font-bold text-[#062820] mb-3">
          Active Booking Reservations ({reservations.length})
        </h3>
        {reservations.length === 0 ? (
          <p className="text-xs text-stone-500">No active reservations currently held.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-[#EAE9E4] text-stone-500">
                <tr>
                  <th className="py-2 pr-4">Booking</th>
                  <th className="py-2 pr-4">Project</th>
                  <th className="py-2 pr-4">Date (IST)</th>
                  <th className="py-2 pr-4">Reserved</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE9E4]">
                {reservations.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-4 font-mono font-bold text-[#062820]">{r.booking?.booking_code}</td>
                    <td className="py-2.5 pr-4">{r.project?.project_code} · {r.project?.title}</td>
                    <td className="py-2.5 pr-4">{r.booking?.booking_date}</td>
                    <td className="py-2.5 pr-4 font-semibold">{r.reserved_units} {capacity.unit_label}</td>
                    <td className="py-2.5">{r.booking?.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Immutable Usage Ledger */}
      <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#062820]">
          <History className="w-4 h-4 text-emerald-700" />
          Immutable Usage Transaction History
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-[#EAE9E4] text-stone-500">
              <tr>
                <th className="py-2 pr-3">Tx ID</th>
                <th className="py-2 pr-3">Timestamp</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Metric</th>
                <th className="py-2 pr-3">Prev → New</th>
                <th className="py-2 pr-3">Delta</th>
                <th className="py-2 pr-3">Reason</th>
                <th className="py-2">Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE9E4]">
              {transactions.map((t) => (
                <tr key={t.id}>
                  <td className="py-2.5 pr-3 font-mono font-semibold text-[#062820]">{t.transaction_code}</td>
                  <td className="py-2.5 pr-3 text-stone-500 whitespace-nowrap">{formatISTTimestamp(t.created_at)}</td>
                  <td className="py-2.5 pr-3 font-medium">{t.transaction_type}</td>
                  <td className="py-2.5 pr-3 text-stone-500">{t.metric_affected}</td>
                  <td className="py-2.5 pr-3">{t.previous_value} → <strong>{t.new_value}</strong></td>
                  <td className={`py-2.5 pr-3 font-semibold ${Number(t.amount_changed) >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {Number(t.amount_changed) >= 0 ? `+${t.amount_changed}` : t.amount_changed}
                  </td>
                  <td className="py-2.5 pr-3 text-stone-600">{t.reason}</td>
                  <td className="py-2.5 text-stone-500">{t.admin_name || 'System'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
