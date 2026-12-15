"use client";
// Admin clients: search, suspend/unsuspend and role changes via RPCs.
// The signed-in admin cannot suspend or demote themselves.
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { fmtDateIST } from "@/lib/workspace/format";
import { Card, EmptyState, btnDanger, btnSmall, inputCls, labelCls } from "@/components/workspace/ui";
import {
  FeedbackBanner, clientName, errMsg, rowCls, tableCls, tableWrapCls, tdCls, thCls, theadCls,
  type Feedback,
} from "../shared";

export default function ClientsClient({
  profiles,
  bookingCounts,
  projectCounts,
  currentUserId,
}: {
  profiles: any[];
  bookingCounts: Record<string, number>;
  projectCounts: Record<string, number>;
  currentUserId: string | null;
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  const filtered = useMemo(
    () =>
      profiles.filter((p) => {
        if (roleFilter === "guest" && !p.is_guest) return false;
        if (roleFilter && roleFilter !== "guest" && p.role !== roleFilter) return false;
        if (search) {
          const q = search.toLowerCase();
          const hay = `${p.full_name ?? ""} ${p.email} ${p.phone ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }),
    [profiles, search, roleFilter]
  );

  async function run(userId: string, fn: (supabase: any) => Promise<{ error: any }>, okMsg: string) {
    setBusyId(userId);
    setFeedback(null);
    try {
      const { error } = await fn(createClient());
      if (error) throw error;
      setFeedback({ kind: "ok", msg: okMsg });
      router.refresh();
    } catch (e: any) {
      setFeedback({ kind: "err", msg: errMsg(e) });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <FeedbackBanner feedback={feedback} />
      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className={labelCls}>Search</label>
            <input className={inputCls} placeholder="Name, email or phone…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Role</label>
            <select className={inputCls} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="">All roles</option>
              <option value="client">Clients</option>
              <option value="guest">Guests</option>
              <option value="admin">Admins</option>
            </select>
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState title="No users match" hint="Guests who book will appear here." />
      ) : (
        <div className={tableWrapCls}>
          <table className={tableCls}>
            <thead className={theadCls}>
              <tr>
                <th className={thCls}>Name</th>
                <th className={thCls}>Email</th>
                <th className={thCls}>Phone</th>
                <th className={thCls}>Role</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Joined (IST)</th>
                <th className={thCls}>Bookings</th>
                <th className={thCls}>Projects</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const isSelf = p.id === currentUserId;
                const busy = busyId === p.id;
                return (
                  <tr key={p.id} className={rowCls}>
                    <td className={tdCls}>
                      <span className="font-semibold text-white">{clientName(p)}</span>
                      {isSelf ? <span className="block text-xs text-slate-400">You</span> : null}
                      {p.is_guest ? <span className="block text-xs text-slate-400">Guest (no login)</span> : null}
                    </td>
                    <td className={tdCls}>{p.email}</td>
                    <td className={tdCls}>{p.phone ?? "—"}</td>
                    <td className={tdCls}>
                      {p.is_guest ? (
                        <span className="text-xs text-slate-400">Guest</span>
                      ) : (
                      <select
                        className={`${inputCls} !w-28 !py-1.5`}
                        value={p.role}
                        disabled={isSelf || busy}
                        aria-label={`Role for ${clientName(p)}`}
                        onChange={(e) => {
                          const role = e.target.value;
                          if (!window.confirm(`Change ${clientName(p)}'s role to ${role}?`)) {
                            router.refresh();
                            return;
                          }
                          run(p.id, (s) => s.rpc("cw_set_client_role", { p_user_id: p.id, p_role: role }), `${clientName(p)} is now ${role === "admin" ? "an admin" : "a client"}.`);
                        }}
                      >
                        <option value="client">Client</option>
                        <option value="admin">Admin</option>
                      </select>
                      )}
                    </td>
                    <td className={tdCls}>
                      {p.suspended ? (
                        <span className="inline-flex rounded-full border border-rose-400/30 bg-rose-400/10 px-2 py-0.5 text-[11px] font-semibold text-rose-300">Suspended</span>
                      ) : (
                        <span className="inline-flex rounded-full border border-argus-400/30 bg-argus-500/10 px-2 py-0.5 text-[11px] font-semibold text-argus-300">Active</span>
                      )}
                    </td>
                    <td className={tdCls}>{fmtDateIST(p.created_at)}</td>
                    <td className={tdCls}>{bookingCounts[p.id] ?? 0}</td>
                    <td className={tdCls}>{projectCounts[p.id] ?? 0}</td>
                    <td className={tdCls}>
                      {isSelf ? (
                        <span className="text-xs text-slate-400">—</span>
                      ) : p.suspended ? (
                        <button
                          type="button" className={btnSmall} disabled={busy}
                          onClick={() => run(p.id, (s) => s.rpc("cw_set_client_suspended", { p_user_id: p.id, p_suspended: false }), `${clientName(p)} unsuspended.`)}
                        >
                          Unsuspend
                        </button>
                      ) : (
                        <button
                          type="button" className={btnDanger} disabled={busy}
                          onClick={() => {
                            if (!window.confirm(`Suspend ${clientName(p)}? They will not be able to book until unsuspended.`)) return;
                            run(p.id, (s) => s.rpc("cw_set_client_suspended", { p_user_id: p.id, p_suspended: true }), `${clientName(p)} suspended.`);
                          }}
                        >
                          Suspend
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-xs text-slate-400">
        {filtered.length} of {profiles.length} users shown. You cannot suspend or change your own role.
      </p>
    </div>
  );
}
