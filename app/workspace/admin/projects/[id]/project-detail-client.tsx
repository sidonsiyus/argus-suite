"use client";
// Admin project detail: status workflow, client-visible updates, private
// notes, sessions, files + deliverable/draft upload, full timeline.
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { signedDownloadUrl, uploadProjectFile, validateUploadFile } from "@/lib/workspace/files";
import { fmtDateTimeIST, fmtTimeIST, formatBytes } from "@/lib/workspace/format";
import { CW_ALLOWED_EXTENSIONS, PROJECT_STATUS_LABELS } from "@/lib/workspace/types";
import {
  Card, EmptyState, StatusBadge,
  btnPrimary, btnSecondary, btnSmall, inputCls, labelCls,
} from "@/components/workspace/ui";
import { FeedbackBanner, clientName, errMsg, logActivity, notifyClient, type Feedback } from "../../shared";

export default function ProjectDetailClient({
  project,
  bookings,
  files,
  activity,
  notes,
  adminId,
}: {
  project: any;
  bookings: any[];
  files: any[];
  activity: any[];
  notes: any[];
  adminId: string | null;
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(project.status);
  const [updateBody, setUpdateBody] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [uploadKind, setUploadKind] = useState<"deliverable" | "draft">("deliverable");
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const clientLink = `/workspace/admin/projects/${project.id}`;

  async function run(fn: (supabase: any) => Promise<{ error: any }>, okMsg: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const { error } = await fn(createClient());
      if (error) throw error;
      setFeedback({ kind: "ok", msg: okMsg });
      router.refresh();
    } catch (e: any) {
      setFeedback({ kind: "err", msg: errMsg(e) });
    } finally {
      setBusy(false);
    }
  }

  async function saveStatus() {
    if (status === project.status) {
      setFeedback({ kind: "err", msg: "Pick a different status first." });
      return;
    }
    const label = PROJECT_STATUS_LABELS[status] ?? status;
    await run(async (supabase) => {
      const patch: any = { status };
      if (status === "completed") patch.completed_at = new Date().toISOString();
      const res = await supabase.from("cw_projects").update(patch).eq("id", project.id);
      if (!res.error) {
        await logActivity(supabase, {
          projectId: project.id,
          clientId: project.client_id,
          actorId: adminId,
          type: "status_change",
          description: `Project status changed to ${label}.`,
          visibility: "client",
        });
        await notifyClient(supabase, {
          userId: project.client_id,
          type: "project_status",
          title: `Project update: ${label}`,
          body: `"${project.title}" is now ${label}.`,
          link: clientLink,
        });
      }
      return res;
    }, `Status updated to ${label}; client notified.`);
  }

  async function postUpdate() {
    const body = updateBody.trim();
    if (!body) return;
    await run(async (supabase) => {
      const res = await supabase.from("cw_activity_logs").insert({
        project_id: project.id,
        client_id: project.client_id,
        actor_id: adminId,
        type: "admin_update",
        description: body,
        visibility: "client",
      });
      if (!res.error) {
        await notifyClient(supabase, {
          userId: project.client_id,
          type: "project_update",
          title: `Update on "${project.title}"`,
          body,
          link: clientLink,
        });
      }
      return res;
    }, "Update posted and client notified.");
    setUpdateBody("");
  }

  async function addNote() {
    const body = noteBody.trim();
    if (!body) return;
    await run(
      (supabase) =>
        supabase.from("cw_admin_notes").insert({
          project_id: project.id,
          client_id: project.client_id,
          author_id: adminId,
          body,
        }),
      "Private note added."
    );
    setNoteBody("");
  }

  async function handleUpload(file: File | undefined) {
    if (!file) return;
    const invalid = validateUploadFile(file);
    if (invalid) {
      setFeedback({ kind: "err", msg: invalid });
      return;
    }
    setBusy(true);
    setFeedback(null);
    setUploadPct(0);
    const supabase = createClient();
    const { error } = await uploadProjectFile(supabase, {
      clientId: project.client_id,
      projectId: project.id,
      kind: uploadKind,
      file,
      onProgress: setUploadPct,
    });
    setUploadPct(null);
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
    if (error) {
      setFeedback({ kind: "err", msg: error });
      return;
    }
    await logActivity(supabase, {
      projectId: project.id,
      clientId: project.client_id,
      actorId: adminId,
      type: uploadKind === "deliverable" ? "deliverable_uploaded" : "draft_uploaded",
      description: `${uploadKind === "deliverable" ? "Deliverable" : "Draft"} uploaded: ${file.name}`,
      visibility: "client",
    });
    await notifyClient(supabase, {
      userId: project.client_id,
      type: uploadKind === "deliverable" ? "deliverable_ready" : "draft_ready",
      title: uploadKind === "deliverable" ? "Your deliverable is ready" : "A draft is ready for review",
      body: `${file.name} was added to "${project.title}".`,
      link: clientLink,
    });
    setFeedback({ kind: "ok", msg: `${file.name} uploaded as ${uploadKind}; client notified.` });
    router.refresh();
  }

  async function download(file: any) {
    const url = await signedDownloadUrl(createClient(), file.storage_path);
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

  const timeline = [
    ...activity.map((a) => ({
      id: `act-${a.id}`,
      at: a.created_at,
      title: a.description,
      meta: `${String(a.type).replace(/_/g, " ")} · ${a.visibility === "private" ? "private" : "visible to client"}`,
      private: a.visibility === "private",
    })),
    ...notes.map((n) => ({
      id: `note-${n.id}`,
      at: n.created_at,
      title: n.body,
      meta: "private note",
      private: true,
    })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return (
    <div>
      <FeedbackBanner feedback={feedback} />
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-3">
          <Card>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={project.status} />
              <span className="text-xs text-ink-muted">
                Created {fmtDateTimeIST(project.created_at)}
                {project.completed_at ? ` · Completed ${fmtDateTimeIST(project.completed_at)}` : ""}
              </span>
            </div>
            {project.description ? (
              <p className="mt-3 whitespace-pre-wrap text-sm text-ink">{project.description}</p>
            ) : (
              <p className="mt-3 text-sm text-ink-muted">No description provided.</p>
            )}
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div>
                <dt className={labelCls}>Client</dt>
                <dd>{clientName(project.cw_profiles)}<span className="block text-xs text-ink-muted">{project.cw_profiles?.email}{project.cw_profiles?.phone ? ` · ${project.cw_profiles.phone}` : ""}</span></dd>
              </div>
              <div>
                <dt className={labelCls}>Est. duration</dt>
                <dd>{project.estimated_duration_minutes ? `${project.estimated_duration_minutes} min` : "—"}</dd>
              </div>
              <div>
                <dt className={labelCls}>Est. usage</dt>
                <dd>{project.estimated_usage ?? "—"} units</dd>
              </div>
              <div>
                <dt className={labelCls}>Actual usage</dt>
                <dd>{project.actual_usage ?? "—"}{project.actual_duration_minutes ? ` · ${project.actual_duration_minutes} min` : ""}</dd>
              </div>
            </dl>
          </Card>

          <Card>
            <h2 className="mb-3 text-sm font-semibold text-aviation-950">Sessions</h2>
            {bookings.length === 0 ? (
              <p className="text-sm text-ink-muted">No sessions booked for this project yet.</p>
            ) : (
              <ul className="divide-y divide-surface-border/70">
                {bookings.map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <span className="text-sm">
                      <Link href="/workspace/admin/bookings" className="font-semibold text-aviation-900 hover:underline">{b.booking_code}</Link>
                      <span className="block text-xs text-ink-muted">
                        {fmtDateTimeIST(b.starts_at)} – {fmtTimeIST(b.ends_at)} · {b.duration_minutes} min · est {b.estimated_usage} units
                        {b.actual_usage != null ? ` · actual ${b.actual_usage}` : ""}
                      </span>
                    </span>
                    <StatusBadge status={b.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 text-sm font-semibold text-aviation-950">Files</h2>
            <div className="mb-4 rounded border border-surface-border bg-surface-muted/50 p-3">
              <label className={labelCls}>Upload deliverable / draft</label>
              <div className="flex flex-wrap items-center gap-2">
                <select className={`${inputCls} !w-36`} value={uploadKind} onChange={(e) => setUploadKind(e.target.value as any)}>
                  <option value="deliverable">Deliverable</option>
                  <option value="draft">Draft</option>
                </select>
                <input
                  ref={fileRef}
                  type="file"
                  className="text-sm"
                  accept={CW_ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(",")}
                  disabled={busy}
                  onChange={(e) => handleUpload(e.target.files?.[0])}
                />
                {uploadPct != null ? <span className="text-xs text-ink-muted">Uploading… {uploadPct}%</span> : null}
              </div>
              <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
                <Upload className="h-3.5 w-3.5" /> Max 25 MB. The client is notified when the file lands.
              </p>
            </div>
            {files.length === 0 ? (
              <p className="text-sm text-ink-muted">No files yet — client submissions and your deliverables will appear here.</p>
            ) : (
              <ul className="divide-y divide-surface-border/70">
                {files.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-2 py-2.5">
                    <span className="min-w-0 text-sm">
                      <span className="block truncate font-medium">{f.file_name}</span>
                      <span className="block text-xs capitalize text-ink-muted">
                        {f.kind} · {formatBytes(f.size_bytes)} · {fmtDateTimeIST(f.created_at)}
                      </span>
                    </span>
                    <button type="button" className={btnSmall} onClick={() => download(f)}>
                      <Download className="h-3.5 w-3.5" /> Download
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 text-sm font-semibold text-aviation-950">Timeline</h2>
            {timeline.length === 0 ? (
              <EmptyState title="No activity yet" hint="Status changes, updates and uploads will build the timeline." />
            ) : (
              <ul className="space-y-3">
                {timeline.map((item) => (
                  <li key={item.id} className={`rounded px-3 py-2.5 text-sm ${item.private ? "bg-amber-50" : "bg-surface-muted/60"}`}>
                    <p className="whitespace-pre-wrap">{item.title}</p>
                    <p className="mt-0.5 text-xs capitalize text-ink-muted">
                      {item.meta} · {fmtDateTimeIST(item.at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-3">
          <Card>
            <h2 className="mb-3 text-sm font-semibold text-aviation-950">Status workflow</h2>
            <label className={labelCls}>Project status</label>
            <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>
              {Object.entries(PROJECT_STATUS_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
            <button type="button" className={`${btnPrimary} mt-3 w-full`} disabled={busy || status === project.status} onClick={saveStatus}>
              Update status &amp; notify client
            </button>
          </Card>

          <Card>
            <h2 className="mb-1 text-sm font-semibold text-aviation-950">Client-visible update</h2>
            <p className="mb-3 text-xs text-ink-muted">Posted to the project timeline the client sees, with a notification.</p>
            <textarea
              className={inputCls} rows={4} value={updateBody} onChange={(e) => setUpdateBody(e.target.value)}
              placeholder="e.g. First draft is ready — please review chapter 2 and share feedback."
            />
            <button type="button" className={`${btnPrimary} mt-3 w-full`} disabled={busy || !updateBody.trim()} onClick={postUpdate}>
              Post update
            </button>
          </Card>

          <Card>
            <h2 className="mb-1 text-sm font-semibold text-aviation-950">Private notes</h2>
            <p className="mb-3 text-xs text-ink-muted">Only admins see these. They also appear (marked private) in the timeline.</p>
            <textarea
              className={inputCls} rows={3} value={noteBody} onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Internal note…"
            />
            <button type="button" className={`${btnSecondary} mt-3 w-full`} disabled={busy || !noteBody.trim()} onClick={addNote}>
              Add private note
            </button>
            {notes.length ? (
              <ul className="mt-3 space-y-2">
                {notes.map((n) => (
                  <li key={n.id} className="rounded-lg bg-amber-50 px-3 py-2 text-sm">
                    <span className="whitespace-pre-wrap">{n.body}</span>
                    <span className="block text-xs text-ink-muted">{fmtDateTimeIST(n.created_at)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </Card>
        </div>
      </div>
    </div>
  );
}
