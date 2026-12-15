"use client";
// Small shared client bits for Argus Workspace portal pages.
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, LogOut, MailWarning, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { signedDownloadUrl, uploadProjectFile, validateUploadFile } from "@/lib/workspace/files";
import { formatBytes } from "@/lib/workspace/format";
import { CW_ALLOWED_EXTENSIONS } from "@/lib/workspace/types";
import { btnSecondary, btnSmall } from "@/components/workspace/ui";

export function VerifyBanner({ email }: { email?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function resend() {
    if (!email) return;
    setState("sending");
    setError(null);
    const { error: resendError } = await createClient().auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/workspace/auth/callback?next=${encodeURIComponent(
          "/workspace/dashboard"
        )}`,
      },
    });
    if (resendError) {
      setState("error");
      setError(resendError.message);
    } else {
      setState("sent");
    }
  }

  return (
    <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <MailWarning className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
      <div>
        <p>
          <span className="font-semibold">Please verify your email before booking.</span>{" "}
          We sent a verification link{email ? <> to <span className="font-medium">{email}</span></> : null}. Open
          it, then sign in again — booking unlocks once your email is confirmed.
        </p>
        {email ? (
          <p className="mt-2">
            {state === "sent" ? (
              <span className="font-medium text-emerald-700">A fresh verification link is on its way.</span>
            ) : (
              <button
                type="button"
                disabled={state === "sending"}
                onClick={resend}
                className="font-semibold text-aviation-800 underline underline-offset-2 disabled:opacity-50"
              >
                {state === "sending" ? "Resending…" : "Resend verification email"}
              </button>
            )}
            {error ? <span className="ml-2 font-medium text-rose-700">{error}</span> : null}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function SignOutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    try {
      await createClient().auth.signOut();
    } catch {
      /* still navigate away */
    }
    router.push("/workspace");
    router.refresh();
  }
  return (
    <button type="button" onClick={signOut} disabled={busy} className={className ?? btnSecondary}>
      <LogOut className="h-4 w-4" /> {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}

export function DownloadButton({ storagePath, fileName }: { storagePath: string; fileName: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function download() {
    setBusy(true);
    setError(null);
    const url = await signedDownloadUrl(createClient(), storagePath);
    setBusy(false);
    if (!url) {
      setError("Could not create a download link. Please try again.");
      return;
    }
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button type="button" onClick={download} disabled={busy} className={btnSmall}>
        <Download className="h-3.5 w-3.5" /> {busy ? "Preparing…" : "Download"}
      </button>
      {error ? <span className="text-xs text-rose-600">{error}</span> : null}
    </span>
  );
}

export function UploadBox({
  clientId,
  projectId,
  bookingId,
  label = "Upload a file",
}: {
  clientId: string;
  projectId: string;
  bookingId?: string | null;
  label?: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function onPick(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    setDone(null);
    setBusy(true);
    const supabase = createClient();
    for (const file of Array.from(files)) {
      const invalid = validateUploadFile(file);
      if (invalid) {
        setError(`${file.name}: ${invalid}`);
        continue;
      }
      const { error: upErr } = await uploadProjectFile(supabase, {
        clientId,
        projectId,
        bookingId: bookingId ?? null,
        kind: "submission",
        file,
        onProgress: setProgress,
      });
      if (upErr) setError(`${file.name}: ${upErr}`);
      else setDone(`${file.name} (${formatBytes(file.size)}) uploaded.`);
    }
    setBusy(false);
    setProgress(null);
    if (inputRef.current) inputRef.current.value = "";
    router.refresh();
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={CW_ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(",")}
        className="hidden"
        onChange={(e) => onPick(e.target.files)}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className={btnSecondary}
      >
        <Upload className="h-4 w-4" />
        {busy ? `Uploading${progress !== null ? ` ${progress}%` : "…"}` : label}
      </button>
      <p className="mt-1.5 text-xs text-ink-muted">
        PDF, Word, PowerPoint, Excel, CSV, text or images · max 25 MB each.
      </p>
      {done ? <p className="mt-1 text-xs font-medium text-emerald-700">{done}</p> : null}
      {error ? <p className="mt-1 text-xs font-medium text-rose-600">{error}</p> : null}
    </div>
  );
}
