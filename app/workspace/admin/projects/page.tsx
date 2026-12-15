'use client';

import React, { useEffect, useState } from 'react';
import { Eye, FolderKanban, Loader2, Lock, MessageSquarePlus } from 'lucide-react';
import { ProjectStatus } from '@/lib/workspace/types';
import { WorkspaceStatusBadge } from '@/components/workspace/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { ClientDeliverableButton } from '@/components/workspace/ClientDeliverableButton';
import { formatISTDate, formatISTTimestamp } from '@/lib/workspace/time';
import { useToast } from '@/components/ui/ToastProvider';

const PROJECT_STATUSES: ProjectStatus[] = [
  'Requested',
  'Confirmed',
  'Scheduled',
  'In Progress',
  'Awaiting Client Information',
  'Under Review',
  'Completed',
  'Cancelled',
];

export default function AdminProjectsPage() {
  const toast = useToast();
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [detail, setDetail] = useState<any | null>(null);

  const [nextStatus, setNextStatus] = useState<ProjectStatus>('In Progress');
  const [clientSummary, setClientSummary] = useState('');
  const [privateNote, setPrivateNote] = useState('');
  const [logTitle, setLogTitle] = useState('');
  const [logDesc, setLogDesc] = useState('');
  const [logType, setLogType] = useState('WORK_STARTED');
  const [logVisible, setLogVisible] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/workspace/projects');
      const data = await res.json();
      setProjects(data.projects || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openProject = async (id: string) => {
    const res = await fetch(`/api/workspace/projects/${id}`);
    const data = await res.json();
    if (res.ok) {
      setDetail(data);
      setNextStatus(data.project.status);
      setClientSummary(data.project.client_visible_summary || '');
      setPrivateNote('');
    }
  };

  const saveProjectUpdate = async () => {
    if (!detail?.project) return;
    try {
      setSaving(true);
      const res = await fetch(`/api/workspace/projects/${detail.project.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          client_visible_summary: clientSummary,
          private_note: privateNote.trim() || undefined,
        }),
      });
      if (!res.ok) {
        toast.error('Failed to update project.');
        return;
      }
      toast.success('Project updated.');
      setPrivateNote('');
      await openProject(detail.project.id);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const addWorkLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail?.project || !logTitle.trim() || !logDesc.trim()) return;
    try {
      setSaving(true);
      const res = await fetch(`/api/workspace/projects/${detail.project.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activity_entry: {
            activity_type: logType,
            title: logTitle.trim(),
            description: logDesc.trim(),
            is_client_visible: logVisible,
          },
        }),
      });
      if (!res.ok) {
        toast.error('Failed to add log entry.');
        return;
      }
      toast.success('Work log recorded.');
      setLogTitle('');
      setLogDesc('');
      await openProject(detail.project.id);
    } finally {
      setSaving(false);
    }
  };

  const filtered =
    statusFilter === 'ALL' ? projects : projects.filter((p) => p.status === statusFilter);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#062820]">Project Management</h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Manage project statuses, post client-visible updates, record immutable work logs, and keep private admin notes.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
            statusFilter === 'ALL' ? 'bg-[#062820] text-white border-[#062820]' : 'bg-white text-stone-600 border-[#EAE9E4]'
          }`}
        >
          All ({projects.length})
        </button>
        {PROJECT_STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              statusFilter === s ? 'bg-[#062820] text-white border-[#062820]' : 'bg-white text-stone-600 border-[#EAE9E4]'
            }`}
          >
            {s}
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
          No projects match this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((p) => (
            <div key={p.id} className="bg-white border border-[#EAE9E4] rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-stone-500">{p.project_code}</span>
                  <WorkspaceStatusBadge status={p.status} kind="project" />
                </div>
                <h3 className="text-base font-bold text-[#062820]">{p.title}</h3>
                <div className="text-xs text-stone-500">
                  Client: <strong className="text-stone-700">{p.client?.full_name || 'Client'}</strong> · {p.category?.name}
                </div>
                <p className="text-xs text-stone-600 line-clamp-2">{p.description}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[#EAE9E4] text-xs">
                <span className="text-stone-500">
                  {p.bookings?.length || 0} sessions · {p.files_count || 0} files
                </span>
                <button
                  type="button"
                  onClick={() => openProject(p.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#062820] text-white font-semibold"
                >
                  <Eye className="w-3.5 h-3.5" /> Manage Project
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? `${detail.project.project_code} · ${detail.project.title}` : ''}
        subtitle={detail ? `Client: ${detail.project.client?.full_name} (${detail.project.client?.email})` : ''}
        maxWidth="max-w-3xl"
      >
        {detail && (
          <div className="space-y-5 text-xs">
            {/* Status, Client Update & Private Note */}
            <div className="p-4 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#062820] mb-1">Project Status</label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as ProjectStatus)}
                    className="w-full px-3 py-2 bg-white border border-[#EAE9E4] rounded-xl"
                  >
                    {PROJECT_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#062820] mb-1">Usage Summary</label>
                  <div className="px-3 py-2 bg-white border border-[#EAE9E4] rounded-xl">
                    Est: {detail.project.estimated_usage} · Actual: {detail.project.actual_usage}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#062820] mb-1">
                  Client-Visible Progress Summary
                </label>
                <textarea
                  rows={2}
                  value={clientSummary}
                  onChange={(e) => setClientSummary(e.target.value)}
                  placeholder="Status update visible to the client in their portal..."
                  className="w-full px-3 py-2 bg-white border border-[#EAE9E4] rounded-xl"
                />
              </div>

              <div>
                <label className="flex items-center gap-1 font-semibold text-amber-900 mb-1">
                  <Lock className="w-3 h-3" /> Private Administrator Note (Never visible to client)
                </label>
                <input
                  type="text"
                  value={privateNote}
                  onChange={(e) => setPrivateNote(e.target.value)}
                  placeholder="Internal note..."
                  className="w-full px-3 py-2 bg-white border border-[#EAE9E4] rounded-xl"
                />
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={saveProjectUpdate}
                className="px-4 py-2 rounded-xl bg-[#062820] text-white font-semibold"
              >
                Save Project Update
              </button>
            </div>

            {/* Add Work Log */}
            <form onSubmit={addWorkLog} className="p-4 rounded-xl border border-[#EAE9E4] space-y-3">
              <div className="flex items-center gap-2 font-bold text-[#062820]">
                <MessageSquarePlus className="w-4 h-4 text-emerald-700" />
                Record Immutable Work Activity Log
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select value={logType} onChange={(e) => setLogType(e.target.value)} className="px-3 py-2 border border-[#EAE9E4] rounded-xl">
                  <option value="SESSION_STARTED">Session Started</option>
                  <option value="WORK_STARTED">Work Started</option>
                  <option value="RESEARCH_COMPLETED">Research Completed</option>
                  <option value="DRAFT_CREATED">Draft Created</option>
                  <option value="REVISIONS_MADE">Revisions Made</option>
                  <option value="PROJECT_COMPLETED">Project Completed</option>
                </select>
                <input
                  type="text"
                  required
                  value={logTitle}
                  onChange={(e) => setLogTitle(e.target.value)}
                  placeholder="Log title (e.g., First draft completed)"
                  className="px-3 py-2 border border-[#EAE9E4] rounded-xl"
                />
              </div>
              <textarea
                rows={2}
                required
                value={logDesc}
                onChange={(e) => setLogDesc(e.target.value)}
                placeholder="Describe work completed or milestone reached..."
                className="w-full px-3 py-2 border border-[#EAE9E4] rounded-xl"
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={logVisible} onChange={(e) => setLogVisible(e.target.checked)} />
                  Visible to client
                </label>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#062820] text-white font-semibold">
                  Append Work Log
                </button>
              </div>
            </form>

            {/* Files & Sessions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-bold text-[#062820] mb-2">Bookings ({(detail.bookings || []).length})</h4>
                <div className="space-y-1.5">
                  {(detail.bookings || []).map((b: any) => (
                    <div key={b.id} className="p-2 rounded-lg border border-[#EAE9E4] flex justify-between">
                      <span>{b.booking_code} · {formatISTDate(b.booking_date)}</span>
                      <WorkspaceStatusBadge status={b.status} />
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="font-bold text-[#062820] mb-2">Files ({(detail.files || []).length})</h4>
                <div className="space-y-1.5">
                  {(detail.files || []).map((f: any) => (
                    <div key={f.id} className="p-2 rounded-lg border border-[#EAE9E4] flex items-center justify-between gap-2">
                      <span className="truncate">{f.file_name} ({f.file_kind})</span>
                      <ClientDeliverableButton fileId={f.id} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Private Admin Notes + Activity Timeline */}
            {(detail.adminNotes || []).length > 0 && (
              <div>
                <h4 className="font-bold text-amber-900 mb-2">Private Admin Notes</h4>
                <div className="space-y-1.5">
                  {detail.adminNotes.map((n: any) => (
                    <div key={n.id} className="p-2.5 rounded-lg bg-amber-50 border border-amber-200">
                      <div className="text-[10px] text-stone-500">{formatISTTimestamp(n.created_at)}</div>
                      <div>{n.content}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h4 className="font-bold text-[#062820] mb-2">Chronological Activity Log</h4>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {(detail.activityLogs || []).map((l: any) => (
                  <div key={l.id} className="p-2.5 rounded-lg bg-[#FBFBFA] border border-[#EAE9E4]">
                    <div className="flex justify-between font-semibold text-[#062820]">
                      <span>{l.title} {!l.is_client_visible && <span className="text-amber-700">(Internal)</span>}</span>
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
