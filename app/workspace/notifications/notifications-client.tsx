"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { fmtDateTimeIST } from "@/lib/workspace/format";
import type { CwNotification } from "@/lib/workspace/types";
import { Card, EmptyState, btnPrimary, btnSecondary, btnSmall } from "@/components/workspace/ui";

export default function NotificationsClient({
  initial,
  userId,
}: {
  initial: CwNotification[];
  userId: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState<CwNotification[]>(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const unread = items.filter((n) => !n.is_read).length;

  async function markRead(id: string) {
    setBusy(id);
    setError(null);
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("cw_notifications")
      .update({ is_read: true })
      .eq("id", id)
      .eq("user_id", userId);
    setBusy(null);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    router.refresh();
  }

  async function markAllRead() {
    setBusy("all");
    setError(null);
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("cw_notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);
    setBusy(null);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    router.refresh();
  }

  if (!items.length) {
    return (
      <EmptyState
        title="No notifications"
        hint="Booking confirmations, reschedule decisions and deliverable updates will appear here."
        action={
          <Link href="/workspace/book" className={btnPrimary}>
            Book a Session
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-muted">
          {unread ? (
            <>
              <span className="font-semibold text-aviation-950">{unread}</span> unread notification
              {unread === 1 ? "" : "s"}
            </>
          ) : (
            "You are all caught up."
          )}
        </p>
        <button
          type="button"
          disabled={!unread || busy === "all"}
          onClick={markAllRead}
          className={btnSecondary}
        >
          <CheckCheck className="h-4 w-4" /> {busy === "all" ? "Marking…" : "Mark all as read"}
        </button>
      </div>
      {error ? (
        <p role="alert" className="mb-4 rounded border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}
      <div className="space-y-2.5">
        {items.map((n) => {
          const safeLink =
            n.link && n.link.startsWith("/workspace") && !n.link.startsWith("//") ? n.link : null;
          return (
            <Card
              key={n.id}
              className={`!p-4 ${n.is_read ? "" : "border-aviation-300 bg-aviation-50/60"}`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    n.is_read ? "bg-surface-muted text-ink-muted" : "bg-aviation text-white"
                  }`}
                >
                  <Bell className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm ${n.is_read ? "font-medium" : "font-semibold"} text-aviation-950`}>
                    {n.title}
                    {!n.is_read ? (
                      <span className="ml-2 rounded-full bg-aviation px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                        New
                      </span>
                    ) : null}
                  </p>
                  {n.body ? <p className="mt-0.5 text-sm text-ink-secondary">{n.body}</p> : null}
                  <p className="mt-1 text-xs text-ink-muted">{fmtDateTimeIST(n.created_at)}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {safeLink ? (
                      <Link href={safeLink} className={btnSmall} onClick={() => !n.is_read && markRead(n.id)}>
                        View
                      </Link>
                    ) : null}
                    {!n.is_read ? (
                      <button
                        type="button"
                        disabled={busy === n.id}
                        onClick={() => markRead(n.id)}
                        className={btnSmall}
                      >
                        {busy === n.id ? "Marking…" : "Mark as read"}
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
