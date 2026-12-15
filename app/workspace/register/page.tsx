"use client";
import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Card, SetupNotice, btnPrimary, inputCls, labelCls } from "@/components/workspace/ui";

function safeNext(raw: string | null): string {
  if (raw && raw.startsWith("/workspace") && !raw.startsWith("//")) return raw;
  return "/workspace/dashboard";
}

function RegisterForm() {
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const configured = isSupabaseConfigured();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const name = fullName.trim();
    const mail = email.trim();
    if (name.length < 2) return setError("Please enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return setError("Please enter a valid email address.");
    if (phone.trim() && !/^[+\d][\d\s-]{6,}$/.test(phone.trim()))
      return setError("Please enter a valid phone number, or leave it blank.");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");

    setBusy(true);
    const supabase = createClient();
    // NOTE: never send a role — the database assigns 'client' by default.
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: mail,
      password,
      options: {
        data: { full_name: name, phone: phone.trim() || null },
        emailRedirectTo: `${window.location.origin}/workspace/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    setBusy(false);
    if (signUpError) {
      setError(signUpError.message);
      return;
    }
    // Supabase returns a user with no identities when the email already exists.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      setError("An account with this email already exists. Try signing in instead.");
      return;
    }
    setSentTo(mail);
  }

  if (sentTo) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <Card className="text-center">
          <MailCheck className="mx-auto h-10 w-10 text-aviation-600" />
          <h1 className="mt-3 text-xl font-bold text-aviation-950">Check your email to verify</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            We sent a verification link to <span className="font-semibold text-aviation-950">{sentTo}</span>.
            Open it to confirm your account — email verification is required before you can book a session.
          </p>
          <Link href="/workspace/login" className={`${btnPrimary} mt-5`}>
            Go to Login
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-bold tracking-tight text-aviation-950">Create your account</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Register to book Claude-assisted work sessions and track deliverables.
      </p>
      {!configured ? (
        <div className="mt-6">
          <SetupNotice />
        </div>
      ) : null}
      <Card className="mt-6">
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="fullName" className={labelCls}>Full name</label>
            <input
              id="fullName"
              type="text"
              autoComplete="name"
              required
              disabled={!configured || busy}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputCls}
              placeholder="Your full name"
            />
          </div>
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
            <label htmlFor="phone" className={labelCls}>Phone (optional)</label>
            <input
              id="phone"
              type="tel"
              autoComplete="tel"
              disabled={!configured || busy}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputCls}
              placeholder="+91 …"
            />
          </div>
          <div>
            <label htmlFor="password" className={labelCls}>Password</label>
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
            <label htmlFor="confirm" className={labelCls}>Confirm password</label>
            <input
              id="confirm"
              type="password"
              autoComplete="new-password"
              required
              disabled={!configured || busy}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={inputCls}
              placeholder="Repeat your password"
            />
          </div>
          {error ? (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </p>
          ) : null}
          <button type="submit" disabled={!configured || busy} className={`${btnPrimary} w-full`}>
            {busy ? "Creating account…" : "Register"}
          </button>
          <p className="text-center text-xs text-ink-muted">
            After registering, verify your email from the link we send — booking requires a verified email.
          </p>
        </form>
        <p className="mt-4 text-center text-sm text-ink-muted">
          Already registered?{" "}
          <Link href="/workspace/login" className="font-semibold text-aviation-800 hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}

export default function WorkspaceRegisterPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-12 text-sm text-ink-muted">Loading…</div>}>
      <RegisterForm />
    </Suspense>
  );
}
