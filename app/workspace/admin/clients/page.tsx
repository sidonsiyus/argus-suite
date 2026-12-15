'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Search, ShieldAlert, ShieldCheck, UserCheck } from 'lucide-react';
import { formatISTTimestamp } from '@/lib/workspace/time';
import { useToast } from '@/components/ui/ToastProvider';

export default function AdminClientsPage() {
  const toast = useToast();
  const [clients, setClients] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/workspace/admin/clients');
      const data = await res.json();
      setClients(data.clients || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateClient = async (userId: string, payload: Record<string, any>) => {
    const res = await fetch('/api/workspace/admin/clients', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, ...payload }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || 'Update failed.');
      return;
    }
    toast.success('Account updated.');
    await load();
  };

  const filtered = clients.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${c.full_name} ${c.email} ${c.phone || ''}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#062820]">Clients &amp; User Accounts</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Inspect client activity, manage account suspension, and control workspace role access.
          </p>
        </div>
        <div className="relative w-full sm:w-64 text-xs">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clients..."
            className="w-full pl-8 pr-3 py-2 bg-white border border-[#EAE9E4] rounded-xl"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center text-xs text-stone-500 gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading clients...
        </div>
      ) : (
        <div className="bg-white border border-[#EAE9E4] rounded-2xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FBFBFA] border-b border-[#EAE9E4] text-stone-500">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Bookings / Projects</th>
                <th className="py-3 px-4">Total Hours</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-4">Status &amp; Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE9E4]">
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4">
                    <div className="font-bold text-[#062820]">{c.full_name}</div>
                    <div className="text-[11px] text-stone-500">{c.email} {c.phone ? `· ${c.phone}` : ''}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        c.workspace_role === 'admin'
                          ? 'bg-[#062820] text-white border-[#062820]'
                          : 'bg-[#F4F3EF] text-stone-700 border-[#EAE9E4]'
                      }`}
                    >
                      {c.workspace_role === 'admin' ? <ShieldCheck className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                      {c.workspace_role}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {c.total_bookings} bookings · {c.total_projects} projects
                  </td>
                  <td className="py-3 px-4">{c.total_hours} hrs</td>
                  <td className="py-3 px-4 text-stone-500">{formatISTTimestamp(c.created_at)}</td>
                  <td className="py-3 px-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => updateClient(c.id, { is_suspended: !c.is_suspended })}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                          c.is_suspended
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        <ShieldAlert className="w-3 h-3" />
                        {c.is_suspended ? 'Reactivate' : 'Suspend'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateClient(c.id, {
                            workspace_role: c.workspace_role === 'admin' ? 'client' : 'admin',
                          })
                        }
                        className="px-2.5 py-1 rounded-lg border border-[#EAE9E4] bg-[#FBFBFA] text-[11px] font-semibold text-[#062820]"
                      >
                        Make {c.workspace_role === 'admin' ? 'Client' : 'Admin'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
