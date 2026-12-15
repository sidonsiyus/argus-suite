"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
      router.push("/workspace/admin");
      router.refresh();
    }, 1500);
  }

  return (
    <div className="aw-fade-up mx-auto max-w-md px-4 py-12">
      <h1 className="text-base font-semibold tracking-tight text-white">Set a new password</h1>
      <p className="mt-1 text-sm text-slate-400">Choose a new password for your Argus Workspace account.</p>
      {!configured ? (
        <div className="mt-4">
          <SetupNotice />
        </div>
      ) : null}
      <Card className="mt-4">
        {done ? (
          <div className="text-center">
            <p className="mt-3 font-semibold text-white">Password updated</p>
            <p className="mt-1 text-sm text-slate-400">Taking you to the admin portal…</p>
          </div>
        ) : sessionState === "checking" ? (
          <p className="text-sm text-slate-400">Checking your reset link…</p>
        ) : sessionState === "missing" ? (
          <div>
            <p className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-sm text-amber-200">
              This page needs a valid password-reset link (or an active signed-in session). The link may have
              expired — request a fresh one.
            </p>
            <Link href="/workspace/forgot-password" className={`${btnPrimary} mt-4 w-full`}>
              Request a new reset link
            </Link>
            <p className="mt-3 text-center text-sm text-slate-400">
              <Link href="/workspace/login" className="font-semibold text-argus-300 hover:underline">
                Back to Login
              </Link>
            </p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-3" noValidate>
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
              <p role="alert" className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-300">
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
