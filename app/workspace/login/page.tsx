'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  Sparkles,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { SetupRequired } from '@/components/ui/SetupRequired';
import { PublicHeader } from '@/components/workspace/PublicHeader';

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirectTo');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!isSupabaseConfigured()) {
    return <SetupRequired title="Claude Workspace — Supabase Setup Required" />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      setLoading(true);
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      // Check resolved workspace role via server endpoint
      const meRes = await fetch('/api/workspace/auth/me');
      const meData = await meRes.json();

      if (meData.user?.is_suspended) {
        await supabase.auth.signOut();
        setErrorMsg('Your account has been suspended. Please contact the administrator.');
        setLoading(false);
        return;
      }

      const defaultDest = meData.isAdmin ? '/workspace/admin' : '/workspace/portal';
      const target =
        redirectTo &&
        (meData.isAdmin || !redirectTo.startsWith('/workspace/admin'))
          ? redirectTo
          : defaultDest;

      router.push(target);
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Sign in failed.');
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim()) {
      setErrorMsg('Enter your registered email address.');
      return;
    }

    try {
      setLoading(true);
      const supabase = createClient();
      const origin = window.location.origin;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${origin}/workspace/auth/callback?next=/workspace/reset-password`,
      });
      if (error) {
        setErrorMsg(error.message);
      } else {
        setInfoMsg('Password reset instructions have been sent to your email address.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to send password reset email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBFA]">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white border border-[#EAE9E4] rounded-2xl shadow-xs p-7 sm:p-8">
          <div className="text-center mb-6">
            <div className="w-11 h-11 rounded-xl bg-[#062820] text-white flex items-center justify-center mx-auto mb-3">
              <Sparkles className="w-5 h-5 text-emerald-200" />
            </div>
            <h1 className="text-xl font-bold text-[#062820]">
              {mode === 'login' ? 'Sign in to Claude Workspace' : 'Reset your password'}
            </h1>
            <p className="text-xs text-stone-500 mt-1">
              {mode === 'login'
                ? 'Access your sessions, projects, and deliverables'
                : 'Receive a secure recovery link via email'}
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
              <span>{infoMsg}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#062820] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2.5 text-xs bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl focus:outline-none focus:border-[#062820]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#062820]">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className="text-[11px] font-medium text-emerald-800 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2.5 text-xs bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl focus:outline-none focus:border-[#062820]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#062820] hover:bg-[#0A352C] text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Sign In
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#062820] mb-1.5">
                  Registered Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3 py-2.5 text-xs bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl focus:outline-none focus:border-[#062820]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#062820] hover:bg-[#0A352C] text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Send Password Reset Link
              </button>

              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-xs font-medium text-stone-600 hover:text-[#062820]"
              >
                Back to Sign In
              </button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-[#EAE9E4] text-center text-xs text-stone-500">
            New to Claude Workspace?{' '}
            <Link href="/workspace/register" className="font-semibold text-[#062820] underline">
              Create a client account
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function WorkspaceLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FBFBFA] flex items-center justify-center text-xs text-stone-500">
          Loading...
        </div>
      }
    >
      <LoginInner />
    </Suspense>
  );
}
