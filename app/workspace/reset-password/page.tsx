"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Card, SetupNotice, btnPrimary, inputCls, labelCls } from "@/components/workspace/ui";

type SessionState = "checking" | "ready" | "missing";

export default function WorkspaceResetPasswordPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const [sessionState, setSessionState] = useState<SessionState>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!configured) {
      setSessionState("missing");
      return;
    }
    let cancelled = false;
    (async () => {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!cancelled) setSessionState(session ? "ready" : "missing");
    })();
    return () => {
      cancelled = true;
    };
  }, [configured]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");
    setBusy(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setDone(true);
    setTimeout(() => {
      router.push("/workspace/dashboard");
      router.refresh();
    }, 1500);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-bold tracking-tight text-aviation-950">Set a new password</h1>
      <p className="mt-1 text-sm text-ink-muted">Choose a new password for your Argus Workspace account.</p>
      {!configured ? (
        <div className="mt-6">
          <SetupNotice />
        </div>
      ) : null}
      <Card className="mt-6">
        {done ? (
          <div className="text-center">
            <KeyRound className="mx-auto h-10 w-10 text-aviation-600" />
            <p className="mt-3 font-semibold text-aviation-950">Password updated</p>
            <p className="mt-1 text-sm text-ink-muted">Taking you to your dashboard…</p>
          </div>
        ) : sessionState === "checking" ? (
          <p className="text-sm text-ink-muted">Checking your reset link…</p>
        ) : sessionState === "missing" ? (
          <div>
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              This page needs a valid password-reset link (or an active signed-in session). The link may have
              expired — request a fresh one.
            </p>
            <Link href="/workspace/forgot-password" className={`${btnPrimary} mt-4 w-full`}>
              Request a new reset link
            </Link>
            <p className="mt-3 text-center text-sm text-ink-muted">
              <Link href="/workspace/login" className="font-semibold text-aviation-800 hover:underline">
                Back to Login
              </Link>
            </p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="password" className={labelCls}>New password</label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                disabled={!configured || busy}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputCls}
                placeholder="At least 8 characters"
              />
            </div>
            <div>
              <label htmlFor="confirm" className={labelCls}>Confirm new password</label>
              <input
                id="confirm"
                type="password"
                autoComplete="new-password"
                required
                disabled={!configured || busy}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={inputCls}
                placeholder="Repeat your new password"
              />
            </div>
            {error ? (
              <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </p>
            ) : null}
            <button type="submit" disabled={!configured || busy} className={`${btnPrimary} w-full`}>
              {busy ? "Updating…" : "Update password"}
            </button>
          </form>
        )}
      </Card>
    </div>
  );
}
