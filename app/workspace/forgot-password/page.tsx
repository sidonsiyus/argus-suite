"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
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
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-bold tracking-tight text-aviation-950">Forgot your password?</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Enter your account email and we will send you a link to set a new password.
      </p>
      {!configured ? (
        <div className="mt-6">
          <SetupNotice />
        </div>
      ) : null}
      <Card className="mt-6">
        {sent ? (
          <div className="text-center">
            <MailCheck className="mx-auto h-10 w-10 text-aviation-600" />
            <p className="mt-3 font-semibold text-aviation-950">Check your email</p>
            <p className="mt-1 text-sm text-ink-muted">
              If an account exists for <span className="font-medium text-aviation-950">{email.trim()}</span>, a
              password-reset link is on its way. The link expires soon, so use it promptly.
            </p>
            <Link href="/workspace/login" className={`${btnPrimary} mt-5`}>
              Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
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
              <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </p>
            ) : null}
            <button type="submit" disabled={!configured || busy} className={`${btnPrimary} w-full`}>
              {busy ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}
        <p className="mt-4 text-center text-sm text-ink-muted">
          Remembered it?{" "}
          <Link href="/workspace/login" className="font-semibold text-aviation-800 hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
