"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Card, SetupNotice, btnPrimary, inputCls, labelCls } from "@/components/workspace/ui";

export default function WorkspaceForgotPasswordPage() {
  const configured = isSupabaseConfigured();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const mail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      setError("Please enter a valid email address.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(mail, {
      redirectTo: `${window.location.origin}/workspace/auth/callback?next=${encodeURIComponent(
        "/workspace/reset-password"
      )}`,
    });
    setBusy(false);
    if (resetError) {
      setError(resetError.message);
      return;
    }
    setSent(true);
  }

  return (
    <div className="aw-fade-up mx-auto max-w-md px-4 py-12">
      <h1 className="text-base font-semibold tracking-tight text-white">Forgot your password?</h1>
      <p className="mt-1 text-sm text-slate-400">
        Enter your account email and we will send you a link to set a new password.
      </p>
      {!configured ? (
        <div className="mt-4">
          <SetupNotice />
        </div>
      ) : null}
      <Card className="mt-4">
        {sent ? (
          <div className="text-center">
            <p className="mt-3 font-semibold text-white">Check your email</p>
            <p className="mt-1 text-sm text-slate-400">
              If an account exists for <span className="font-medium text-white">{email.trim()}</span>, a
              password-reset link is on its way. The link expires soon, so use it promptly.
            </p>
            <Link href="/workspace/login" className={`${btnPrimary} mt-5`}>
              Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-3" noValidate>
            <div>
              <label htmlFor="email" className={labelCls}>Email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                disabled={!configured || busy}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
                placeholder="you@example.com"
              />
            </div>
            {error ? (
              <p role="alert" className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-300">
                {error}
              </p>
            ) : null}
            <button type="submit" disabled={!configured || busy} className={`${btnPrimary} w-full`}>
              {busy ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}
        <p className="mt-4 text-center text-sm text-slate-400">
          Remembered it?{" "}
          <Link href="/workspace/login" className="font-semibold text-argus-300 hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
