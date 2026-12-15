"use client";
// All project files: filter, signed download, delete (storage + row).
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { signedDownloadUrl } from "@/lib/workspace/files";
import { fmtDateTimeIST, formatBytes } from "@/lib/workspace/format";
import { CW_BUCKET } from "@/lib/workspace/types";
import { Card, EmptyState, btnDanger, btnSmall, inputCls, labelCls } from "@/components/workspace/ui";
import {
  FeedbackBanner, clientName, errMsg, rowCls, tableCls, tableWrapCls, tdCls, thCls, theadCls,
  type Feedback,
} from "../shared";

const KIND_STYLES: Record<string, string> = {
  submission: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  deliverable: "border-argus-400/30 bg-argus-500/10 text-argus-300",
  draft: "border-violet-400/30 bg-violet-400/10 text-violet-300",
};

export default function FilesClient({
  files,
  projectsById,
  profilesById,
}: {
  files: any[];
  projectsById: Record<string, any>;
  profilesById: Record<string, any>;
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("");
  const [client, setClient] = useState("");

  const clients = useMemo(() => {
    const seen = new Map<string, any>();
    for (const f of files) {
      if (profilesById[f.client_id]) seen.set(f.client_id, profilesById[f.client_id]);
    }
    return [...seen.values()];
  }, [files, profilesById]);

  const filtered = files.filter((f) => {
    if (kind && f.kind !== kind) return false;
    if (client && f.client_id !== client) return false;
    if (search) {
      const q = search.toLowerCase();
      const hay = `${f.file_name} ${projectsById[f.project_id]?.title ?? ""} ${clientName(profilesById[f.client_id])}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const totalBytes = filtered.reduce((sum, f) => sum + (f.size_bytes ?? 0), 0);

  async function download(file: any) {
    setBusyId(file.id);
    const url = await signedDownloadUrl(createClient(), file.storage_path);
    setBusyId(null);
    if (!url) {
      setFeedback({ kind: "err", msg: "Could not create a download link." });
      return;
    }
    const a = document.createElement("a");
    a.href = url;
    a.download = file.file_name;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function remove(file: any) {
    if (!window.confirm(`Delete "${file.file_name}" permanently? The client will lose access to it.`)) return;
    setBusyId(file.id);
    setFeedback(null);
    try {
      const supabase = createClient();
      const { error: storageError } = await supabase.storage.from(CW_BUCKET).remove([file.storage_path]);
      if (storageError) throw storageError;
      const { error } = await supabase.from("cw_project_files").delete().eq("id", file.id);
      if (error) throw error;
      setFeedback({ kind: "ok", msg: `${file.file_name} deleted.` });
      router.refresh();
    } catch (e: any) {
      setFeedback({ kind: "err", msg: errMsg(e) });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <FeedbackBanner feedback={feedback} />
      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className={labelCls}>Search</label>
            <input className={inputCls} placeholder="File, project or client…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Kind</label>
            <select className={inputCls} value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="">All kinds</option>
              <option value="submission">Client submissions</option>
              <option value="draft">Drafts</option>
              <option value="deliverable">Deliverables</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Client</label>
            <select className={inputCls} value={client} onChange={(e) => setClient(e.target.value)}>
              <option value="">All clients</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{clientName(c)}</option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState title="No files match" hint="Submissions, drafts and deliverables will appear here." />
      ) : (
        <div className={tableWrapCls}>
          <table className={tableCls}>
            <thead className={theadCls}>
              <tr>
                <th className={thCls}>File</th>
                <th className={thCls}>Kind</th>
                <th className={thCls}>Client</th>
                <th className={thCls}>Project</th>
                <th className={thCls}>Size</th>
                <th className={thCls}>Uploaded (IST)</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((f) => (
                <tr key={f.id} className={rowCls}>
                  <td className={tdCls}>
                    <span className="font-semibold text-white">{f.file_name}</span>
                    {f.mime_type ? <span className="block text-xs text-slate-400">{f.mime_type}</span> : null}
                  </td>
                  <td className={tdCls}>
                    <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${KIND_STYLES[f.kind] ?? "border-white/10 bg-white/[0.03] text-slate-300"}`}>
                      {f.kind}
                    </span>
                  </td>
                  <td className={tdCls}>{clientName(profilesById[f.client_id])}</td>
                  <td className={tdCls}>
                    <Link href={`/workspace/admin/projects/${f.project_id}`} className="font-medium text-argus-300 hover:underline">
                      {projectsById[f.project_id]?.title ?? "Open project"}
                    </Link>
                  </td>
                  <td className={tdCls}>{formatBytes(f.size_bytes)}</td>
                  <td className={tdCls}>{fmtDateTimeIST(f.created_at)}</td>
                  <td className={tdCls}>
                    <div className="flex gap-2">
                      <button type="button" className={btnSmall} disabled={busyId === f.id} onClick={() => download(f)}>
                        <Download className="h-3.5 w-3.5" /> Download
                      </button>
                      <button type="button" className={btnDanger} disabled={busyId === f.id} onClick={() => remove(f)}>
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-xs text-slate-400">
        {filtered.length} of {files.length} files · {formatBytes(totalBytes)} total. Downloads use short-lived signed links.
      </p>
    </div>
  );
}
