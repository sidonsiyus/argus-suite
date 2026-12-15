"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, btnPrimary, btnSecondary, inputCls, labelCls } from "@/components/workspace/ui";
import { SignOutButton } from "../book/client-shared";

export default function ProfileClient({
  userId,
  email,
  emailConfirmed,
  initialName,
  initialPhone,
  role,
  suspended,
}: {
  userId: string;
  email: string;
  emailConfirmed: boolean;
  initialName: string;
  initialPhone: string;
  role: string | null;
  suspended: boolean;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (phone.trim() && !/^[+\d][\d\s-]{6,}$/.test(phone.trim())) {
      setError("Please enter a valid phone number, or leave it blank.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    // Only name/phone are editable here — role is never sent from the client.
    const { error: updateError } = await supabase
      .from("cw_profiles")
      .update({ full_name: fullName.trim(), phone: phone.trim() || null })
      .eq("id", userId);
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setSaved(true);
    router.refresh();
  }

  return (
    <div className="grid gap-3 lg:grid-cols-5">
      <Card className="lg:col-span-3">
        <h2 className="text-sm font-semibold text-aviation-950">Your details</h2>
        <form onSubmit={onSubmit} className="mt-4 space-y-3" noValidate>
          <div>
            <label htmlFor="fullName" className={labelCls}>Full name</label>
            <input
              id="fullName"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={busy}
              className={inputCls}
              placeholder="Your full name"
            />
          </div>
          <div>
            <span className={labelCls}>Email</span>
            <p className="rounded-lg bg-surface-muted px-3 py-2 text-sm text-aviation-950">
              {email}{" "}
              <span
                className={`ml-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                  emailConfirmed
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                {emailConfirmed ? "Verified" : "Not verified"}
              </span>
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Email cannot be changed here — contact the workspace admin if you need a different address.
            </p>
          </div>
          <div>
            <label htmlFor="phone" className={labelCls}>Phone (optional)</label>
            <input
              id="phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={busy}
              className={inputCls}
              placeholder="+91 …"
            />
          </div>
          {error ? (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </p>
          ) : null}
          {saved ? (
            <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              Profile saved.
            </p>
          ) : null}
          <button type="submit" disabled={busy} className={btnPrimary}>
            {busy ? "Saving…" : "Save Changes"}
          </button>
        </form>
      </Card>

      <div className="space-y-3 lg:col-span-2">
        <Card>
          <h2 className="text-sm font-semibold text-aviation-950">Account</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">Account type</dt>
              <dd className="font-medium capitalize text-aviation-950">{role ?? "client"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">Status</dt>
              <dd className={`font-medium ${suspended ? "text-rose-700" : "text-emerald-700"}`}>
                {suspended ? "Suspended" : "Active"}
              </dd>
            </div>
          </dl>
          {suspended ? (
            <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              Your account is suspended, so new bookings are disabled. Please contact the workspace admin.
            </p>
          ) : null}
          <div className="mt-4 flex flex-col gap-2">
            <Link href="/workspace/reset-password" className={btnSecondary}>
              <KeyRound className="h-4 w-4" /> Change Password
            </Link>
            <SignOutButton />
          </div>
        </Card>
        <Card>
          <h2 className="text-sm font-semibold text-aviation-950">Quick links</h2>
          <div className="mt-3 flex flex-col gap-2">
            <Link href="/workspace/book" className={btnSecondary}>Book a Session</Link>
            <Link href="/workspace/bookings" className={btnSecondary}>My Bookings</Link>
            <Link href="/workspace/notifications" className={btnSecondary}>Notifications</Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
