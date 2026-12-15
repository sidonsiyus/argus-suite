'use client';

import React, { useEffect, useState } from 'react';
import { ClipboardList, Loader2 } from 'lucide-react';
import { formatISTTimestamp } from '@/lib/workspace/time';

export default function AdminWorkLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = typeFilter !== 'ALL' ? `?activity_type=${typeFilter}` : '';
    fetch(`/api/workspace/history${params}`)
      .then((r) => r.json())
      .then((d) => setLogs(d.logs || []))
      .finally(() => setLoading(false));
  }, [typeFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#062820]">Work Logs &amp; Activity Timeline</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Immutable chronological work logs across all client projects.
          </p>
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-white border border-[#EAE9E4] rounded-xl"
        >
          <option value="ALL">All Activity Types</option>
          {[
            'PROJECT_CREATED',
            'BOOKING_CONFIRMED',
            'BOOKING_RESCHEDULED',
            'BOOKING_CANCELLED',
            'SESSION_STARTED',
            'SESSION_COMPLETED',
            'WORK_STARTED',
            'RESEARCH_COMPLETED',
            'DRAFT_CREATED',
            'REVISIONS_MADE',
            'FILES_UPLOADED',
            'DELIVERABLE_UPLOADED',
            'STATUS_UPDATED',
            'PROJECT_COMPLETED',
          ].map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center text-xs text-stone-500 gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading work logs...
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-10 text-center text-xs text-stone-500">
          <ClipboardList className="w-7 h-7 mx-auto mb-2 text-stone-400" />
          No work logs recorded yet.
        </div>
      ) : (
        <div className="bg-white border border-[#EAE9E4] rounded-2xl divide-y divide-[#EAE9E4]">
          {logs.map((l) => (
            <div key={l.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-[#062820]">{l.project?.project_code}</span>
                  <span className="font-bold text-[#062820]">{l.title}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#F4F3EF] text-[10px] font-medium text-stone-600">
                    {l.activity_type}
                  </span>
                  {!l.is_client_visible && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-semibold">
                      Internal
                    </span>
                  )}
                </div>
                <p className="text-stone-600">{l.description}</p>
              </div>
              <div className="text-[11px] text-stone-400 shrink-0 text-right">
                <div>{l.actor_name || l.actor_role}</div>
                <div>{formatISTTimestamp(l.created_at)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
