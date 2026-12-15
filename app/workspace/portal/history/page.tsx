'use client';

import React, { useEffect, useState } from 'react';
import { History, Loader2 } from 'lucide-react';
import { formatISTTimestamp } from '@/lib/workspace/time';

export default function ClientHistoryPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/workspace/history')
      .then((r) => r.json())
      .then((d) => setLogs(d.logs || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#062820]">Work History</h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Chronological activity log across your Claude Workspace sessions and deliverables.
        </p>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center text-xs text-stone-500 gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading history...
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-10 text-center text-xs text-stone-500">
          <History className="w-7 h-7 mx-auto mb-2 text-stone-400" />
          No work activity recorded yet.
        </div>
      ) : (
        <div className="bg-white border border-[#EAE9E4] rounded-2xl divide-y divide-[#EAE9E4]">
          {logs.map((log) => (
            <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-semibold text-stone-500">{log.project?.project_code}</span>
                  <span className="font-bold text-[#062820]">{log.title}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#F4F3EF] text-[10px] font-medium text-stone-600">
                    {log.activity_type}
                  </span>
                </div>
                <p className="text-xs text-stone-600">{log.description}</p>
              </div>
              <div className="text-[11px] text-stone-400 shrink-0">
                {formatISTTimestamp(log.created_at)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
