"use client";
/* Teacher dashboard sign-in. Reuses the Argus Workspace admin account
   (Supabase Auth email + password, cw_profiles.role='admin'). The
   workspace login page only redirects within /workspace*, so this page
   signs in with the same credentials and refreshes in place. */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function TeacherLogin({ signedInEmail }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const configured = isSupabaseConfigured();

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setError(
          /email not confirmed/i.test(signInError.message)
            ? "Your email is not verified yet. Open the verification link we emailed you, then sign in."
            : "Sign-in failed. Check your email and password."
        );
        setBusy(false);
        return;
      }
      let isAdmin = false;
      if (data.user) {
        const { data: profile } = await supabase
          .from("cw_profiles")
          .select("role, suspended")
          .eq("id", data.user.id)
          .maybeSingle();
        isAdmin = profile?.role === "admin" && !profile?.suspended;
      }
      if (!isAdmin) {
        await supabase.auth.signOut();
        setError("This dashboard is for the instructor (workspace admin) only.");
        setBusy(false);
        return;
      }
      router.refresh();
    } catch (err) {
      setError("Sign-in failed. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="ptd-login-wrap">
      <style dangerouslySetInnerHTML={{ __html: LOGIN_CSS }} />
      <div className="ptd-login-card">
        <span className="ptd-eyebrow">Aerospace Propulsion · 24DBAR41</span>
        <h1>Teacher dashboard</h1>
        <p className="ptd-login-sub">
          Sign in with your Argus Workspace admin account to see class activity.
        </p>
        {signedInEmail && (
          <p className="ptd-login-note">
            You are signed in as {signedInEmail}, but that account is not the workspace admin.
          </p>
        )}
        {!configured && (
          <p className="ptd-login-note">The dashboard is not connected to its database yet.</p>
        )}
        <form onSubmit={onSubmit} noValidate>
          <label className="ptd-lbl">Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              autoComplete="email" placeholder="you@example.com" />
          </label>
          <label className="ptd-lbl">Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password" placeholder="Your workspace password" />
          </label>
          {error && <p className="ptd-err" role="alert">{error}</p>}
          <button type="submit" className="ptd-btn" disabled={busy || !configured}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <a className="ptd-back" href="/propulsion">← Back to Propulsion</a>
      </div>
    </div>
  );
}

const LOGIN_CSS = `
.ptd-login-wrap{min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:20px;
  background:#0d1510;color:#f4eee9;font-family:var(--font-sans),Inter,system-ui,sans-serif}
.ptd-login-card{width:100%;max-width:420px;background:#15211a;border:1px solid #38503f;border-radius:18px;
  padding:30px 28px 24px;box-shadow:0 24px 60px -30px rgba(0,0,0,.7)}
.ptd-eyebrow{font-family:var(--font-mono),ui-monospace,monospace;font-size:9.5px;letter-spacing:.16em;
  text-transform:uppercase;color:#22c55e;font-weight:700}
.ptd-login-card h1{margin:8px 0 6px;font-size:27px;letter-spacing:-.01em}
.ptd-login-sub{margin:0;font-size:13.5px;line-height:1.55;color:#c8b9af}
.ptd-login-note{margin:14px 0 0;padding:10px 12px;border-radius:10px;background:rgba(34,197,94,.1);
  border:1px solid #38503f;font-size:13px;line-height:1.5;color:#f4eee9}
.ptd-lbl{display:block;margin-top:16px;font-size:12px;font-weight:700;color:#c8b9af}
.ptd-lbl input{display:block;width:100%;margin-top:6px;padding:11px 12px;border-radius:10px;box-sizing:border-box;
  background:#1a2a1f;border:1px solid #2c4234;color:#f4eee9;font-size:15px;outline:none;font-family:inherit}
.ptd-lbl input:focus{border-color:#22c55e}
.ptd-err{margin:12px 0 0;font-size:13px;color:#f87171;font-weight:600}
.ptd-btn{width:100%;margin-top:20px;padding:13px;border:0;border-radius:11px;background:#22c55e;color:#06280f;
  font-size:15px;font-weight:800;cursor:pointer;font-family:inherit}
.ptd-btn:hover:not(:disabled){background:#4ade80}
.ptd-btn:disabled{opacity:.55;cursor:default}
.ptd-back{display:inline-block;margin-top:16px;font-size:13px;color:#8f8078;text-decoration:none;font-weight:600}
.ptd-back:hover{color:#22c55e}
`;
