"use client";
// Guest manage page: /workspace/booking/<code>?token=<manage token>
// Token comes from the confirmation email; it authorises viewing and
// cancelling this one booking via the cw_guest_* RPCs.
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { fmtDateTimeIST } from "@/lib/workspace/format";
import { Card, PageTitle, StatusBadge, btnDanger, btnSecondary } from "@/components/workspace/ui";

interface GuestBooking {
  booking_code: string;
  status: string;
  starts_at: string;
  duration_minutes: number;
  estimated_usage: number | null;
  requirements: string | null;
  category_name: string;
  project_title: string;
  guest_name: string;
  guest_email: string;
  cancel_cutoff_hours: number;
  contact_email: string | null;
}

function ManageBooking() {
  const params = useParams<{ code: string }>();
  const searchParams = useSearchParams();
  const code = decodeURIComponent(params.code || "");
  const token = searchParams.get("token") || "";
  const [booking, setBooking] = useState<GuestBooking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!token) {
        setError("This link is missing its access token. Please use the full link from your confirmation email.");
        return;
      }
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc("cw_guest_booking", {
        p_booking_code: code,
        p_token: token,
      });
      if (cancelled) return;
      if (rpcError) setError(rpcError.message);
      else setBooking((Array.isArray(data) ? data[0] : data) as GuestBooking);
    })();
    return () => {
      cancelled = true;
    };
  }, [code, token]);

  async function cancelBooking() {
    if (!booking) return;
    if (!window.confirm(`Cancel session ${booking.booking_code} on ${fmtDateTimeIST(booking.starts_at)}?`)) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error: rpcError } = await supabase.rpc("cw_guest_cancel_booking", {
      p_booking_code: code,
      p_token: token,
      p_reason: null,
    });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setBooking({ ...booking, status: "cancelled" });
    setNotice("Booking cancelled. The slot and its reserved capacity have been released.");
  }

  const canCancel =
    booking &&
    ["confirmed", "reschedule_requested", "cancel_requested"].includes(booking.status);

  return (
    <div className="mx-auto max-w-2xl px-4 py-5">
      <PageTitle title="Your booking" subtitle={code ? `Booking code ${code}` : undefined} />
      {error ? (
        <Card>
          <p role="alert" className="text-sm text-rose-700">{error}</p>
          <p className="mt-2 text-sm text-ink-muted">
            Need help? <Link href="/workspace" className="font-medium text-aviation-800 hover:underline">Argus Workspace</Link>
          </p>
        </Card>
      ) : !booking ? (
        <p className="text-sm text-ink-muted">Loading…</p>
      ) : (
        <Card>
          {notice ? (
            <p className="mb-3 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>
          ) : null}
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">Status</dt>
              <dd><StatusBadge status={booking.status} /></dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">Name</dt>
              <dd className="font-medium text-aviation-950">{booking.guest_name}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">Work</dt>
              <dd className="font-medium text-aviation-950">{booking.project_title} ({booking.category_name})</dd>
            </div>
            {booking.requirements ? (
              <div>
                <dt className="text-ink-muted">Details</dt>
                <dd className="mt-0.5 whitespace-pre-wrap text-ink-secondary">{booking.requirements}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">When</dt>
              <dd className="font-medium text-aviation-950">{fmtDateTimeIST(booking.starts_at)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">Duration</dt>
              <dd className="font-medium text-aviation-950">{booking.duration_minutes} minutes</dd>
            </div>
          </dl>
          {canCancel ? (
            <div className="mt-4 border-t border-surface-border pt-3">
              <button type="button" disabled={busy} onClick={cancelBooking} className={btnDanger}>
                {busy ? "Cancelling…" : "Cancel this booking"}
              </button>
              <p className="mt-1 text-xs text-ink-muted">
                Free cancellation up to {booking.cancel_cutoff_hours} hours before the session.
                {booking.contact_email ? ` To reschedule, contact ${booking.contact_email}.` : ""}
              </p>
            </div>
          ) : null}
          <div className="mt-4">
            <Link href="/workspace/book" className={btnSecondary}>Book another session</Link>
          </div>
        </Card>
      )}
    </div>
  );
}

export default function GuestBookingPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-5 text-sm text-ink-muted">Loading…</div>}>
      <ManageBooking />
    </Suspense>
  );
}
