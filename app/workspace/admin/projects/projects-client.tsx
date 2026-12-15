"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { fmtDateIST } from "@/lib/workspace/format";
import { PROJECT_STATUS_LABELS } from "@/lib/workspace/types";
import { Card, EmptyState, StatusBadge, inputCls, labelCls } from "@/components/workspace/ui";
import { clientName, rowCls, tableCls, tableWrapCls, tdCls, thCls, theadCls } from "../shared";

export default function ProjectsClient({ projects, categories }: { projects: any[]; categories: any[] }) {
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");

  const filtered = useMemo(
    () =>
      projects.filter((p) => {
        if (status && p.status !== status) return false;
        if (category && p.category_id !== category) return false;
        if (search) {
          const q = search.toLowerCase();
          const hay = `${p.title} ${clientName(p.cw_profiles)} ${p.cw_profiles?.email ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }),
    [projects, status, category, search]
  );

  return (
    <div>
      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className={labelCls}>Search</label>
            <input className={inputCls} placeholder="Title or client…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Status</label>
            <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {Object.entries(PROJECT_STATUS_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Category</label>
            <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState title="No projects match" hint="Client projects appear here when they book a session." />
      ) : (
        <div className={tableWrapCls}>
          <table className={tableCls}>
            <thead className={theadCls}>
              <tr>
                <th className={thCls}>Project</th>
                <th className={thCls}>Client</th>
                <th className={thCls}>Category</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Est. usage</th>
                <th className={thCls}>Created (IST)</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} className={rowCls}>
                  <td className={tdCls}>
                    <Link href={`/workspace/admin/projects/${p.id}`} className="font-semibold text-aviation-900 hover:underline">
                      {p.title}
                    </Link>
                    {p.description ? (
                      <span className="block max-w-[320px] truncate text-xs text-ink-muted">{p.description}</span>
                    ) : null}
                  </td>
                  <td className={tdCls}>
                    {clientName(p.cw_profiles)}
                    <span className="block text-xs text-ink-muted">{p.cw_profiles?.email}</span>
                  </td>
                  <td className={tdCls}>{p.cw_categories?.name ?? "—"}</td>
                  <td className={tdCls}><StatusBadge status={p.status} /></td>
                  <td className={tdCls}>
                    {p.estimated_usage ?? "—"}
                    {p.actual_usage != null ? <span className="block text-xs text-ink-muted">actual {p.actual_usage}</span> : null}
                  </td>
                  <td className={tdCls}>{fmtDateIST(p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-xs text-ink-muted">{filtered.length} of {projects.length} projects shown.</p>
    </div>
  );
}
