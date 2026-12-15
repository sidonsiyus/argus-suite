'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarPlus, Eye, FolderKanban, Loader2 } from 'lucide-react';
import { WorkspaceStatusBadge } from '@/components/workspace/StatusBadge';
import { ClientDeliverableButton } from '@/components/workspace/ClientDeliverableButton';
import { Modal } from '@/components/ui/Modal';
import { formatISTDate, formatISTTimestamp, formatTime12h } from '@/lib/workspace/time';

export default function ClientProjectsPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'PENDING' | 'COMPLETED'>('ALL');
  const [detail, setDetail] = useState<any | null>(null);

  useEffect(() => {
    fetch('/api/workspace/projects')
      .then((r) => r.json())
      .then((d) => setProjects(d.projects || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return projects;
    if (filter === 'ACTIVE') {
      return projects.filter((p) =>
        ['Confirmed', 'Scheduled', 'In Progress', 'Under Review'].includes(p.status)
      );
    }
    if (filter === 'PENDING') {
      return projects.filter((p) => ['Requested', 'Awaiting Client Information'].includes(p.status));
    }
    return projects.filter((p) => p.status === 'Completed');
  }, [projects, filter]);

  const openProjectDetail = async (id: string) => {
    const res = await fetch(`/api/workspace/projects/${id}`);
    const data = await res.json();
    if (res.ok) setDetail(data);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#062820]">My Projects</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Track ongoing work, inspect permitted updates, download deliverables, or book follow-up sessions.
          </p>
        </div>
        <Link
          href="/workspace/portal/book"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#062820] text-white text-xs font-semibold"
        >
          <CalendarPlus className="w-4 h-4" />
          New Project Session
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['ALL', 'ACTIVE', 'PENDING', 'COMPLETED'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              filter === f
                ? 'bg-[#062820] text-white border-[#062820]'
                : 'bg-white text-stone-600 border-[#EAE9E4]'
            }`}
          >
            {f === 'ALL' ? 'All Projects' : f.charAt(0) + f.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 flex justify-center text-xs text-stone-500 gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading projects...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-10 text-center text-xs text-stone-500">
          <FolderKanban className="w-7 h-7 mx-auto mb-2 text-stone-400" />
          No projects found in this view.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="bg-white border border-[#EAE9E4] rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-stone-500">{p.project_code}</span>
                  <WorkspaceStatusBadge status={p.status} kind="project" />
                </div>
                <h3 className="text-base font-bold text-[#062820]">{p.title}</h3>
                <p className="text-xs text-stone-600 line-clamp-2">{p.description}</p>
                <div className="flex flex-wrap gap-3 text-[11px] text-stone-500 pt-1">
                  <span>Category: <strong className="text-stone-700">{p.category?.name}</strong></span>
                  <span>Sessions: <strong className="text-stone-700">{p.bookings?.length || 0}</strong></span>
                  <span>Deliverables: <strong className="text-emerald-700">{p.deliverables_count || 0}</strong></span>
                  <span>Est. Usage: <strong className="text-stone-700">{p.estimated_usage} u</strong></span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#EAE9E4]">
                <button
                  type="button"
                  onClick={() => openProjectDetail(p.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#EAE9E4] bg-[#FBFBFA] hover:bg-[#F4F3EF] text-xs font-semibold text-[#062820]"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Timeline &amp; Deliverables
                </button>
                <Link
                  href={`/workspace/portal/book?project=${p.id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#062820] text-white text-xs font-semibold hover:bg-[#0A352C]"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  Continue Existing Project
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? `${detail.project.project_code} · ${detail.project.title}` : ''}
        subtitle={detail ? detail.project.category?.name : ''}
        maxWidth="max-w-2xl"
      >
        {detail && (
          <div className="space-y-5 text-xs">
            <div className="p-3.5 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#062820]">Status</span>
                <WorkspaceStatusBadge status={detail.project.status} kind="project" />
              </div>
              {detail.project.client_visible_summary && (
                <div>
                  <span className="font-semibold text-[#062820]">Latest Update:</span>{' '}
                  <span className="text-stone-700">{detail.project.client_visible_summary}</span>
                </div>
              )}
              <div>
                <span className="font-semibold text-[#062820]">Requirements:</span>{' '}
                <span className="text-stone-600">{detail.project.description}</span>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-[#062820] mb-2">Linked Sessions</h4>
              <div className="space-y-1.5">
                {(detail.bookings || []).map((b: any) => (
                  <div key={b.id} className="p-2.5 rounded-xl border border-[#EAE9E4] flex items-center justify-between">
                    <div>
                      <strong className="font-mono">{b.booking_code}</strong> · {formatISTDate(b.booking_date)} ({formatTime12h(b.start_time)} IST)
                    </div>
                    <WorkspaceStatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-bold text-[#062820] mb-2">Files &amp; Deliverables</h4>
              {(detail.files || []).length === 0 ? (
                <p className="text-stone-500">No files uploaded yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {detail.files.map((f: any) => (
                    <div key={f.id} className="p-2.5 rounded-xl border border-[#EAE9E4] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#062820] truncate">{f.file_name}</div>
                        <div className="text-[10px] text-stone-500">{f.file_kind} · {(f.file_size / 1024).toFixed(1)} KB</div>
                      </div>
                      <ClientDeliverableButton fileId={f.id} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="font-bold text-[#062820] mb-2">Activity History</h4>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {(detail.activityLogs || []).map((l: any) => (
                  <div key={l.id} className="p-2.5 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4]">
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
    </div>
  );
}
