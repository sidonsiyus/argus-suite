// Argus Workspace — browser-side file helpers (private bucket + signed URLs).
import { CW_ALLOWED_EXTENSIONS, CW_BUCKET, CW_MAX_FILE_BYTES } from "./types";

export function validateUploadFile(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!CW_ALLOWED_EXTENSIONS.includes(ext)) {
    return `File type .${ext} is not allowed. Allowed: ${CW_ALLOWED_EXTENSIONS.join(", ")}.`;
  }
  if (file.size > CW_MAX_FILE_BYTES) return "File is larger than 25 MB.";
  if (file.size === 0) return "File is empty.";
  return null;
}

function safeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
}

/**
 * Upload to cw-files at {client_id}/{project_id}/{kind}/{ts}-{name} and record
 * the cw_project_files row. Storage policies enforce the client_id prefix.
 */
export async function uploadProjectFile(
  supabase: any,
  args: {
    clientId: string;
    projectId: string;
    bookingId?: string | null;
    kind: "submission" | "deliverable" | "draft";
    file: File;
    onProgress?: (pct: number) => void;
  }
): Promise<{ error: string | null }> {
  const invalid = validateUploadFile(args.file);
  if (invalid) return { error: invalid };
  args.onProgress?.(10);
  const path = `${args.clientId}/${args.projectId}/${args.kind}/${Date.now()}-${safeName(args.file.name)}`;
  const { error: upErr } = await supabase.storage
    .from(CW_BUCKET)
    .upload(path, args.file, { contentType: args.file.type || undefined, upsert: false });
  if (upErr) return { error: upErr.message };
  args.onProgress?.(80);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { error: rowErr } = await supabase.from("cw_project_files").insert({
    project_id: args.projectId,
    booking_id: args.bookingId ?? null,
    client_id: args.clientId,
    uploaded_by: user?.id,
    kind: args.kind,
    file_name: args.file.name,
    storage_path: path,
    mime_type: args.file.type || null,
    size_bytes: args.file.size,
  });
  if (rowErr) {
    await supabase.storage.from(CW_BUCKET).remove([path]);
    return { error: rowErr.message };
  }
  args.onProgress?.(100);
  return { error: null };
}

export async function signedDownloadUrl(supabase: any, storagePath: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(CW_BUCKET)
    .createSignedUrl(storagePath, 60 * 10);
  if (error) return null;
  return data?.signedUrl ?? null;
}
