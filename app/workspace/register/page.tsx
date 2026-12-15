'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  Phone,
  Sparkles,
  User,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { SetupRequired } from '@/components/ui/SetupRequired';
import { PublicHeader } from '@/components/workspace/PublicHeader';

export default function WorkspaceRegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);

  if (!isSupabaseConfigured()) {
    return <SetupRequired title="Claude Workspace — Supabase Setup Required" />;
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      const supabase = createClient();
      const origin = window.location.origin;

      // Public registration NEVER sends admin role; database trigger enforces 'client'
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: `${origin}/workspace/auth/callback?next=/workspace/portal`,
          data: {
            full_name: fullName.trim(),
            phone: phone.trim() || null,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      // Supabase returns empty identities when email already exists
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setErrorMsg('An account with this email address already exists. Please sign in instead.');
        setLoading(false);
        return;
      }

      // Notify administrator of new client registration (non-blocking)
      fetch('/api/workspace/auth/me', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: data.user?.id,
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
        }),
      }).catch(() => {});

      if (data.session) {
        router.push('/workspace/portal');
        router.refresh();
      } else {
        setVerificationSent(true);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Registration failed.');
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
            <h1 className="text-xl font-bold text-[#062820]">Create your Client Account</h1>
            <p className="text-xs text-stone-500 mt-1">
              Open registration · Email verification is required before booking
            </p>
          </div>

          {verificationSent ? (
            <div className="space-y-4 text-center py-4">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-[#062820]">Verify your email address</h2>
              <p className="text-xs text-stone-600 leading-relaxed">
                We sent a verification link to <strong>{email}</strong>. Click the link in your inbox to
                activate your account and access your Client Dashboard to confirm bookings.
              </p>
              <Link
                href="/workspace/login"
                className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-[#062820] text-white text-xs font-semibold"
              >
                Continue to Sign In
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <>
              {errorMsg && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#062820] mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full pl-9 pr-3 py-2.5 text-xs bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl focus:outline-none focus:border-[#062820]"
                    />
                  </div>
                </div>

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
                  <label className="block text-xs font-semibold text-[#062820] mb-1.5">
                    Phone Number <span className="font-normal text-stone-400">(optional)</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full pl-9 pr-3 py-2.5 text-xs bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl focus:outline-none focus:border-[#062820]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#062820] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full pl-9 pr-3 py-2.5 text-xs bg-[#FBFBFA] border border-[#EAE9E4] rounded-xl focus:outline-none focus:border-[#062820]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#062820] mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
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
                  Create Account
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          )}

          <div className="mt-6 pt-5 border-t border-[#EAE9E4] text-center text-xs text-stone-500">
            Already registered?{' '}
            <Link href="/workspace/login" className="font-semibold text-[#062820] underline">
              Sign in here
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
