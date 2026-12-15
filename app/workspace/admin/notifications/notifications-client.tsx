"use client";
// Admin notifications: mark read individually or all at once.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { fmtDateTimeIST } from "@/lib/workspace/format";
import { Card, EmptyState, btnSecondary, btnSmall } from "@/components/workspace/ui";
import { FeedbackBanner, errMsg, type Feedback } from "../shared";

export default function NotificationsClient({
  notifications,
  adminId,
}: {
  notifications: any[];
  adminId: string | null;
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [busy, setBusy] = useState(false);
  const unread = notifications.filter((n) => !n.is_read).length;

  async function markRead(id: string) {
    setBusy(true);
    const { error } = await createClient()
      .from("cw_notifications")
      .update({ is_read: true })
      .eq("id", id);
    setBusy(false);
    if (error) setFeedback({ kind: "err", msg: errMsg(error) });
    else router.refresh();
  }

  async function markAllRead() {
    if (!adminId) return;
    setBusy(true);
    setFeedback(null);
    const { error } = await createClient()
      .from("cw_notifications")
      .update({ is_read: true })
      .eq("user_id", adminId)
      .eq("is_read", false);
    setBusy(false);
    if (error) setFeedback({ kind: "err", msg: errMsg(error) });
    else {
      setFeedback({ kind: "ok", msg: "All notifications marked as read." });
      router.refresh();
    }
  }

  return (
    <div>
      <FeedbackBanner feedback={feedback} />
      {notifications.length === 0 ? (
        <EmptyState title="No notifications" hint="New bookings, requests and client uploads will notify you here." />
      ) : (
        <>
          <div className="mb-3 flex justify-end">
            <button type="button" className={btnSecondary} disabled={busy || unread === 0} onClick={markAllRead}>
              <CheckCheck className="h-4 w-4" /> Mark all read{unread ? ` (${unread})` : ""}
            </button>
          </div>
          <Card className="!p-0">
            <ul className="divide-y divide-surface-border/70">
              {notifications.map((n) => (
                <li key={n.id} className={`flex items-start gap-3 px-5 py-4 ${n.is_read ? "" : "bg-aviation-50/60"}`}>
                  <Bell className={`mt-0.5 h-5 w-5 shrink-0 ${n.is_read ? "text-ink-muted" : "text-aviation-700"}`} />
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm ${n.is_read ? "text-ink" : "font-semibold text-aviation-950"}`}>{n.title}</p>
                    {n.body ? <p className="mt-0.5 text-sm text-ink-muted">{n.body}</p> : null}
                    <p className="mt-1 text-xs capitalize text-ink-muted">
                      {String(n.type).replace(/_/g, " ")} · {fmtDateTimeIST(n.created_at)}
                    </p>
                    <div className="mt-2 flex gap-2">
                      {n.link ? (
                        <Link href={n.link} className={btnSmall}>Open</Link>
                      ) : null}
                      {!n.is_read ? (
                        <button type="button" className={btnSmall} disabled={busy} onClick={() => markRead(n.id)}>
                          Mark read
                        </button>
                      ) : null}
                    </div>
                  </div>
                  {!n.is_read ? <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-aviation-600" /> : null}
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
