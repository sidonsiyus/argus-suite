'use client';

import React, { useEffect, useState } from 'react';
import { FileUp, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { ClientDeliverableButton } from '@/components/workspace/ClientDeliverableButton';
import { formatISTTimestamp } from '@/lib/workspace/time';
import { useToast } from '@/components/ui/ToastProvider';

export default function AdminFilesPage() {
  const toast = useToast();
  const [files, setFiles] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [projectId, setProjectId] = useState('');
  const [fileKind, setFileKind] = useState<'DELIVERABLE' | 'DRAFT' | 'REVISION' | 'SUBMISSION'>('DELIVERABLE');
  const [description, setDescription] = useState('');
  const [kindFilter, setKindFilter] = useState('ALL');
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [fRes, pRes] = await Promise.all([
        fetch('/api/workspace/files'),
        fetch('/api/workspace/projects'),
      ]);
      const [fData, pData] = await Promise.all([fRes.json(), pRes.json()]);
      setFiles(fData.files || []);
      const projs = pData.projects || [];
      setProjects(projs);
      if (projs.length > 0 && !projectId) setProjectId(projs[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !projectId) return;
    try {
      setUploading(true);
      const fd = new FormData();
      fd.append('file', file);
      fd.append('project_id', projectId);
      fd.append('file_kind', fileKind);
      fd.append('description', description);

      const res = await fetch('/api/workspace/files', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Upload failed.');
        return;
      }
      toast.success(`Uploaded ${file.name} (${fileKind})`);
      setDescription('');
      await loadAll();
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this file permanently from private storage?')) return;
    const res = await fetch(`/api/workspace/files/${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('File deleted.');
      await loadAll();
    } else {
      toast.error('Failed to delete file.');
    }
  };

  const filtered = kindFilter === 'ALL' ? files : files.filter((f) => f.file_kind === kindFilter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#062820]">File &amp; Deliverable Management</h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Upload drafts, revisions, completed books, presentations, and final deliverables to client projects.
        </p>
      </div>

      {/* Upload Panel */}
      <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5 space-y-3 text-xs">
        <div className="flex items-center gap-2 text-sm font-bold text-[#062820]">
          <UploadCloud className="w-4 h-4 text-emerald-700" />
          Upload Deliverable / Draft
        </div>

        {projects.length === 0 ? (
          <p className="text-stone-500">No projects exist yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.project_code} — {p.title}
                </option>
              ))}
            </select>
            <select
              value={fileKind}
              onChange={(e) => setFileKind(e.target.value as any)}
              className="px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
            >
              <option value="DELIVERABLE">Final Deliverable</option>
              <option value="DRAFT">Draft</option>
              <option value="REVISION">Revised File</option>
              <option value="SUBMISSION">Client Reference</option>
            </select>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description..."
              className="px-3 py-2 bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl"
            />
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#062820] text-white font-semibold cursor-pointer hover:bg-[#0A352C]">
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileUp className="w-4 h-4" />}
              {uploading ? 'Uploading...' : 'Choose & Upload'}
              <input
                type="file"
                disabled={uploading}
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp,.gif"
                onChange={handleUpload}
                className="hidden"
              />
            </label>
          </div>
        )}
      </div>

      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        {['ALL', 'SUBMISSION', 'DRAFT', 'REVISION', 'DELIVERABLE'].map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKindFilter(k)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              kindFilter === k
                ? 'bg-[#062820] text-white border-[#062820]'
                : 'bg-white text-stone-600 border-[#EAE9E4]'
            }`}
          >
            {k === 'ALL' ? `All (${files.length})` : k}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 flex justify-center text-xs text-stone-500 gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading files...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-10 text-center text-xs text-stone-500">
          No files found.
        </div>
      ) : (
        <div className="bg-white border border-[#EAE9E4] rounded-2xl divide-y divide-[#EAE9E4]">
          {filtered.map((f) => (
            <div key={f.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#062820] truncate">{f.file_name}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F4F3EF] text-stone-700">
                    {f.file_kind}
                  </span>
                </div>
                <div className="text-[11px] text-stone-500 mt-0.5">
                  {f.project?.project_code} · {f.project?.title} · {(f.file_size / 1024).toFixed(1)} KB · {formatISTTimestamp(f.created_at)}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <ClientDeliverableButton fileId={f.id} />
                <button
                  type="button"
                  onClick={() => handleDelete(f.id)}
                  className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                  title="Delete file"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
