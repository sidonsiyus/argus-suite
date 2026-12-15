"use client";
// Filterable activity + audit log tables.
import { useMemo, useState } from "react";
import Link from "next/link";
import { fmtDateTimeIST, istDateKey } from "@/lib/workspace/format";
import { Card, EmptyState, inputCls, labelCls } from "@/components/workspace/ui";
import { clientName, rowCls, tableCls, tableWrapCls, tdCls, thCls, theadCls } from "../shared";

export default function LogsClient({
  activity,
  audit,
  profilesById,
  projectsById,
}: {
  activity: any[];
  audit: any[];
  profilesById: Record<string, any>;
  projectsById: Record<string, any>;
}) {
  const [tab, setTab] = useState<"activity" | "audit">("activity");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [visibility, setVisibility] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const types = useMemo(
    () => [...new Set((tab === "activity" ? activity : audit).map((r) => (tab === "activity" ? r.type : r.action)))].sort(),
    [tab, activity, audit]
  );

  const inRange = (iso: string) => {
    const key = istDateKey(new Date(iso));
    if (from && key < from) return false;
    if (to && key > to) return false;
    return true;
  };

  const filteredActivity = activity.filter((a) => {
    if (!inRange(a.created_at)) return false;
    if (type && a.type !== type) return false;
    if (visibility && a.visibility !== visibility) return false;
    if (search) {
      const q = search.toLowerCase();
      const hay = `${a.description} ${a.type} ${clientName(profilesById[a.client_id])} ${clientName(profilesById[a.actor_id])}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filteredAudit = audit.filter((a) => {
    if (!inRange(a.created_at)) return false;
    if (type && a.action !== type) return false;
    if (search) {
      const q = search.toLowerCase();
      const hay = `${a.action} ${a.entity ?? ""} ${JSON.stringify(a.details ?? {})} ${clientName(profilesById[a.actor_id])}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div>
      <div className="mb-4 flex overflow-hidden rounded-lg border border-white/10 text-sm font-semibold w-fit">
        {(["activity", "audit"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTab(t);
              setType("");
            }}
            className={`px-4 py-2 capitalize ${tab === t ? "bg-argus-600 text-white" : "bg-white/[0.04] text-slate-400"}`}
          >
            {t === "activity" ? `Activity logs (${activity.length})` : `Audit logs (${audit.length})`}
          </button>
        ))}
      </div>

      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className={labelCls}>Search</label>
            <input className={inputCls} placeholder="Text, person…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>{tab === "activity" ? "Type" : "Action"}</label>
            <select className={inputCls} value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">All</option>
              {types.map((t) => (
                <option key={t} value={t}>{String(t).replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>
          {tab === "activity" ? (
            <div>
              <label className={labelCls}>Visibility</label>
              <select className={inputCls} value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                <option value="">All</option>
                <option value="client">Visible to client</option>
                <option value="private">Private</option>
              </select>
            </div>
          ) : null}
          <div>
            <label className={labelCls}>From (IST)</label>
            <input type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>To (IST)</label>
            <input type="date" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
      </Card>

      {tab === "activity" ? (
        filteredActivity.length === 0 ? (
          <EmptyState title="No activity matches" hint="Booking and project activity will be logged here." />
        ) : (
          <div className={tableWrapCls}>
            <table className={tableCls}>
              <thead className={theadCls}>
                <tr>
                  <th className={thCls}>When (IST)</th>
                  <th className={thCls}>Description</th>
                  <th className={thCls}>Type</th>
                  <th className={thCls}>Visibility</th>
                  <th className={thCls}>Client</th>
                  <th className={thCls}>Actor</th>
                  <th className={thCls}>Project</th>
                </tr>
              </thead>
              <tbody>
                {filteredActivity.map((a) => (
                  <tr key={a.id} className={rowCls}>
                    <td className={tdCls}>{fmtDateTimeIST(a.created_at)}</td>
                    <td className={tdCls}>{a.description}</td>
                    <td className={`${tdCls} capitalize`}>{String(a.type).replace(/_/g, " ")}</td>
                    <td className={tdCls}>
                      {a.visibility === "private" ? (
                        <span className="inline-flex rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">Private</span>
                      ) : (
                        <span className="inline-flex rounded-full border border-argus-400/30 bg-argus-500/10 px-2 py-0.5 text-[11px] font-semibold text-argus-300">Client</span>
                      )}
                    </td>
                    <td className={tdCls}>{a.client_id ? clientName(profilesById[a.client_id]) : "—"}</td>
                    <td className={tdCls}>{a.actor_id ? clientName(profilesById[a.actor_id]) : "System"}</td>
                    <td className={tdCls}>
                      {a.project_id ? (
                        <Link href={`/workspace/admin/projects/${a.project_id}`} className="font-medium text-argus-300 hover:underline">
                          {projectsById[a.project_id]?.title ?? "Open"}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : filteredAudit.length === 0 ? (
        <EmptyState title="No audit entries match" hint="Admin actions on bookings, usage and clients are audited here." />
      ) : (
        <div className={tableWrapCls}>
          <table className={tableCls}>
            <thead className={theadCls}>
              <tr>
                <th className={thCls}>When (IST)</th>
                <th className={thCls}>Action</th>
                <th className={thCls}>Entity</th>
                <th className={thCls}>Actor</th>
                <th className={thCls}>Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredAudit.map((a) => (
                <tr key={a.id} className={rowCls}>
                  <td className={tdCls}>{fmtDateTimeIST(a.created_at)}</td>
                  <td className={`${tdCls} capitalize`}>{String(a.action).replace(/_/g, " ")}</td>
                  <td className={tdCls}>
                    {a.entity ?? "—"}
                    {a.entity_id ? <span className="block text-xs text-slate-400">{String(a.entity_id).slice(0, 8)}…</span> : null}
                  </td>
                  <td className={tdCls}>{a.actor_id ? clientName(profilesById[a.actor_id]) : "System"}</td>
                  <td className={tdCls}>
                    <span className="block max-w-[360px] truncate text-xs text-slate-400" title={JSON.stringify(a.details ?? {})}>
                      {a.details ? JSON.stringify(a.details) : "—"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
