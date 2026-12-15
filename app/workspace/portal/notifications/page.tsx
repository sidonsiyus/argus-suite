'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import { WorkspaceNotification } from '@/lib/workspace/types';
import { formatISTTimestamp } from '@/lib/workspace/time';

export default function WorkspaceNotificationsPage() {
  const [items, setItems] = useState<WorkspaceNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/workspace/notifications');
      const data = await res.json();
      setItems(data.notifications || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id?: string) => {
    await fetch('/api/workspace/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(id ? { id } : { markAllRead: true }),
    });
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#062820]">Notifications</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Real-time updates on bookings, rescheduling, project progress, and deliverables.
          </p>
        </div>
        <button
          type="button"
          onClick={() => markRead()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EAE9E4] bg-white text-xs font-semibold text-[#062820] hover:bg-[#F4F3EF]"
        >
          <CheckCheck className="w-4 h-4" />
          Mark all as read
        </button>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center text-xs text-stone-500 gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading notifications...
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-10 text-center text-xs text-stone-500">
          <Bell className="w-7 h-7 mx-auto mb-2 text-stone-400" />
          No notifications yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                n.is_read
                  ? 'bg-white border-[#EAE9E4]'
                  : 'bg-emerald-50/60 border-emerald-200'
              }`}
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  {!n.is_read && <span className="w-2 h-2 rounded-full bg-[#062820]" />}
                  <span className="text-xs font-bold text-[#062820]">{n.title}</span>
                  <span className="text-[10px] text-stone-400">{formatISTTimestamp(n.created_at)}</span>
                </div>
                <p className="text-xs text-stone-600">{n.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.link_url && (
                  <Link
                    href={n.link_url}
                    className="px-3 py-1.5 rounded-xl bg-[#062820] text-white text-[11px] font-semibold"
                  >
                    Open
                  </Link>
                )}
                {!n.is_read && (
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    className="px-3 py-1.5 rounded-xl border border-[#EAE9E4] bg-white text-[11px] font-semibold text-stone-600"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
