'use client';

import React from 'react';
import { Cpu, Clock } from 'lucide-react';
import { CapacitySummary } from '@/lib/workspace/types';
import { CapacityAlertBadge } from './StatusBadge';
import { formatISTTimestamp } from '@/lib/workspace/time';

export function CapacityIndicator({
  capacity,
  compact = false,
  publicSafe = false,
}: {
  capacity: CapacitySummary;
  compact?: boolean;
  publicSafe?: boolean;
}) {
  const total = Math.max(1, capacity.total_capacity);
  const actualPct = Math.min(100, Math.round((capacity.actual_consumed / total) * 100));
  const reservedPct = Math.min(100 - actualPct, Math.round((capacity.reserved_capacity / total) * 100));

  return (
    <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#062820] text-white flex items-center justify-center shrink-0">
            <Cpu className="w-4 h-4 text-emerald-200" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#062820]">Claude Capacity Availability</h3>
            <p className="text-[11px] text-stone-500">
              {publicSafe
                ? 'Live aggregate allocation pool across scheduled sessions'
                : `Available = Total (${capacity.total_capacity}) − Actual (${capacity.actual_consumed}) − Reserved (${capacity.reserved_capacity})`}
            </p>
          </div>
        </div>
        <CapacityAlertBadge level={capacity.status_level} />
      </div>

      {/* Stacked Progress Bar */}
      <div className="h-3 w-full rounded-full bg-[#F4F3EF] overflow-hidden border border-[#EAE9E4] flex">
        <div
          className="h-full bg-[#062820] transition-all duration-300"
          style={{ width: `${actualPct}%` }}
          title={`Actual consumed: ${capacity.actual_consumed} ${capacity.unit_label}`}
        />
        <div
          className="h-full bg-amber-400 transition-all duration-300"
          style={{ width: `${reservedPct}%` }}
          title={`Reserved: ${capacity.reserved_capacity} ${capacity.unit_label}`}
        />
      </div>

      {!compact && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <div className="p-2.5 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4]">
            <div className="text-[10px] font-medium uppercase tracking-wider text-stone-500">
              Available
            </div>
            <div className="text-lg font-bold text-[#062820] mt-0.5">
              {capacity.available_capacity}{' '}
              <span className="text-[11px] font-normal text-stone-500">{capacity.unit_label}</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4]">
            <div className="text-[10px] font-medium uppercase tracking-wider text-stone-500">
              Reserved
            </div>
            <div className="text-lg font-bold text-amber-700 mt-0.5">
              {capacity.reserved_capacity}{' '}
              <span className="text-[11px] font-normal text-stone-500">{capacity.unit_label}</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4]">
            <div className="text-[10px] font-medium uppercase tracking-wider text-stone-500">
              Actual Used
            </div>
            <div className="text-lg font-bold text-stone-800 mt-0.5">
              {capacity.actual_consumed}{' '}
              <span className="text-[11px] font-normal text-stone-500">{capacity.unit_label}</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4]">
            <div className="text-[10px] font-medium uppercase tracking-wider text-stone-500">
              Total Pool
            </div>
            <div className="text-lg font-bold text-stone-800 mt-0.5">
              {capacity.total_capacity}{' '}
              <span className="text-[11px] font-normal text-stone-500">{capacity.unit_label}</span>
            </div>
          </div>
        </div>
      )}

      <div className="mt-3 pt-3 border-t border-[#EAE9E4] flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#062820]" /> Consumed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400" /> Reserved
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#E5E4DE]" /> Available ({Math.max(0, 100 - capacity.used_percentage).toFixed(0)}%)
          </span>
        </div>
        <div className="inline-flex items-center gap-1">
          <Clock className="w-3 h-3" />
          <span>Cycle resets: {formatISTTimestamp(capacity.reset_at)}</span>
        </div>
      </div>
    </div>
  );
}
