"use client";
import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Card, SetupNotice, btnPrimary, inputCls, labelCls } from "@/components/workspace/ui";

function safeNext(raw: string | null): string | null {
  if (!raw) return null;
  if (raw.startsWith("/workspace") && !raw.startsWith("//")) return raw;
  return null;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const linkError = searchParams.get("error");
  const configured = isSupabaseConfigured();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (signInError) {
      setBusy(false);
      setError(
        /email not confirmed/i.test(signInError.message)
          ? "Your email is not verified yet. Open the verification link we emailed you, then sign in."
          : signInError.message
      );
      return;
    }
    let destination = next;
    if (!destination) {
      destination = "/workspace/dashboard";
      if (data.user) {
        const { data: profile } = await supabase
          .from("cw_profiles")
          .select("role, suspended")
          .eq("id", data.user.id)
          .maybeSingle();
        if (profile?.role === "admin" && !profile?.suspended) destination = "/workspace/admin";
      }
    }
    router.push(destination);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <h1 className="text-base font-semibold tracking-tight text-aviation-950">Client Login</h1>
      <p className="mt-1 text-sm text-ink-muted">Sign in to book sessions and track your work.</p>
      {!configured ? (
        <div className="mt-4">
          <SetupNotice />
        </div>
      ) : null}
      <Card className="mt-4">
        {linkError ? (
          <p role="alert" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {linkError}
          </p>
        ) : null}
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
          <div>
            <label htmlFor="password" className={labelCls}>Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              disabled={!configured || busy}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputCls}
              placeholder="Your password"
            />
          </div>
          {error ? (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </p>
          ) : null}
          <button type="submit" disabled={!configured || busy} className={`${btnPrimary} w-full`}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <div className="mt-4 flex items-center justify-between text-sm">
          <Link href="/workspace/forgot-password" className="font-medium text-aviation-800 hover:underline">
            Forgot password?
          </Link>
          <Link
            href={next ? `/workspace/register?next=${encodeURIComponent(next)}` : "/workspace/register"}
            className="font-medium text-aviation-800 hover:underline"
          >
            Create an account
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default function WorkspaceLoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-6 text-sm text-ink-muted">Loading…</div>}>
      <LoginForm />
    </Suspense>
  );
}
