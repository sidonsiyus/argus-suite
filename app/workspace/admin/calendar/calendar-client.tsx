"use client";
// Admin booking calendar: month / week / day views over all bookings (client
// names visible to admin), blocked/holiday shading, click -> detail drawer.
import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  addDaysKey, fmtDateIST, fmtDateTimeIST, fmtTimeIST, istDateKey, istWallToUtc, weekdayOfKey,
} from "@/lib/workspace/format";
import { Card, EmptyState, StatusBadge, btnSecondary, btnSmall } from "@/components/workspace/ui";
import { clientName } from "../shared";

type View = "month" | "week" | "day";

const STATUS_DOT: Record<string, string> = {
  confirmed: "bg-emerald-500",
  completed: "bg-aviation-600",
  cancelled: "bg-rose-400",
  reschedule_requested: "bg-amber-500",
  cancel_requested: "bg-rose-500",
  no_show: "bg-gray-400",
};

function monthTitle(dateKey: string): string {
  const [y, m] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, 1))
  );
}

export default function CalendarClient({
  bookings,
  blockedPeriods,
  overrides,
}: {
  bookings: any[];
  blockedPeriods: any[];
  overrides: any[];
}) {
  const todayKey = istDateKey();
  const [view, setView] = useState<View>("month");
  const [anchor, setAnchor] = useState(todayKey);
  const [selected, setSelected] = useState<any | null>(null);

  const byDay = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const b of bookings) {
      const key = istDateKey(new Date(b.starts_at));
      map.set(key, [...(map.get(key) ?? []), b]);
    }
    for (const rows of map.values()) {
      rows.sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
    }
    return map;
  }, [bookings]);

  const blockedOn = (dateKey: string) => {
    const dayStart = istWallToUtc(dateKey, "00:00").getTime();
    const dayEnd = dayStart + 24 * 3600_000;
    return blockedPeriods.filter(
      (p) => new Date(p.starts_at).getTime() < dayEnd && new Date(p.ends_at).getTime() > dayStart
    );
  };
  const overrideOn = (dateKey: string) => overrides.find((o) => o.date === dateKey);

  function move(dir: 1 | -1) {
    if (view === "day") setAnchor(addDaysKey(anchor, dir));
    else if (view === "week") setAnchor(addDaysKey(anchor, dir * 7));
    else {
      const [y, m] = anchor.split("-").map(Number);
      const dt = new Date(Date.UTC(y, m - 1 + dir, 1));
      setAnchor(dt.toISOString().slice(0, 10));
    }
  }

  const weekStart = addDaysKey(anchor, -((weekdayOfKey(anchor) + 6) % 7));
  const monthStart = `${anchor.slice(0, 7)}-01`;
  const gridStart = addDaysKey(monthStart, -((weekdayOfKey(monthStart) + 6) % 7));
  const monthDays = Array.from({ length: 42 }, (_, i) => addDaysKey(gridStart, i));
  const weekDays = Array.from({ length: 7 }, (_, i) => addDaysKey(weekStart, i));

  const title =
    view === "month"
      ? monthTitle(anchor)
      : view === "week"
        ? `${fmtDateIST(istWallToUtc(weekStart, "12:00"))} – ${fmtDateIST(istWallToUtc(addDaysKey(weekStart, 6), "12:00"))}`
        : fmtDateIST(istWallToUtc(anchor, "12:00"));

  function BookingChip({ b, compact = false }: { b: any; compact?: boolean }) {
    return (
      <button
        type="button"
        onClick={() => setSelected(b)}
        className={`flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[11px] leading-tight transition hover:bg-aviation-50 ${
          b.status === "cancelled" ? "opacity-55" : ""
        }`}
      >
        <span className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[b.status] ?? "bg-gray-400"}`} />
        <span className="min-w-0">
          <span className="block truncate font-semibold text-aviation-950">
            {fmtTimeIST(b.starts_at)} · {clientName(b.cw_profiles)}
          </span>
          {!compact ? (
            <span className="block truncate text-ink-muted">
              {b.cw_projects?.title ?? b.booking_code} · {b.cw_categories?.name ?? ""}
            </span>
          ) : null}
        </span>
      </button>
    );
  }

  function DayCell({ dateKey, tall = false }: { dateKey: string; tall?: boolean }) {
    const rows = byDay.get(dateKey) ?? [];
    const blocked = blockedOn(dateKey);
    const override = overrideOn(dateKey);
    const closed = override && !override.is_open;
    const inMonth = dateKey.slice(0, 7) === anchor.slice(0, 7);
    return (
      <div
        className={`rounded border p-2 ${
          tall ? "min-h-[220px]" : "min-h-[104px]"
        } ${
          blocked.length || closed
            ? "border-rose-200 bg-rose-50/70"
            : "border-surface-border bg-white"
        } ${view === "month" && !inMonth ? "opacity-45" : ""} ${
          dateKey === todayKey ? "ring-2 ring-aviation-300" : ""
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setAnchor(dateKey);
            setView("day");
          }}
          className="mb-1 text-xs font-semibold text-aviation-950 hover:underline"
        >
          {Number(dateKey.slice(8, 10))}
          {dateKey === todayKey ? <span className="ml-1 font-semibold text-aviation-600">Today</span> : null}
        </button>
        {blocked.map((p) => (
          <div key={p.id} className="mb-1 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-rose-700">
            {p.kind}{p.reason ? `: ${p.reason}` : ""}
          </div>
        ))}
        {closed ? (
          <div className="mb-1 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
            Closed{override.note ? `: ${override.note}` : ""}
          </div>
        ) : override?.is_open ? (
          <div className="mb-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
            Open{override.work_start ? ` ${override.work_start.slice(0, 5)}–${override.work_end?.slice(0, 5) ?? ""}` : ""}
          </div>
        ) : null}
        <div className="space-y-0.5">
          {(tall ? rows : rows.slice(0, 3)).map((b) => (
            <BookingChip key={b.id} b={b} compact={!tall} />
          ))}
          {!tall && rows.length > 3 ? (
            <button
              type="button"
              className="px-1.5 text-[11px] font-semibold text-aviation-700 hover:underline"
              onClick={() => {
                setAnchor(dateKey);
                setView("day");
              }}
            >
              +{rows.length - 3} more
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  const dayRows = byDay.get(anchor) ?? [];
  const dayBlocked = blockedOn(anchor);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" className={btnSmall} onClick={() => move(-1)} aria-label="Previous">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" className={btnSmall} onClick={() => setAnchor(todayKey)}>
            Today
          </button>
          <button type="button" className={btnSmall} onClick={() => move(1)} aria-label="Next">
            <ChevronRight className="h-4 w-4" />
          </button>
          <h2 className="ml-1 text-base font-semibold text-aviation-950">{title}</h2>
        </div>
        <div className="flex overflow-hidden rounded-lg border border-surface-border text-xs font-semibold">
          {(["month", "week", "day"] as View[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`px-3 py-1.5 capitalize ${view === v ? "bg-aviation text-white" : "bg-white text-ink-muted"}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === "month" ? (
        <div>
          <div className="mb-1 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {monthDays.map((key) => (
              <DayCell key={key} dateKey={key} />
            ))}
          </div>
        </div>
      ) : view === "week" ? (
        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-7">
          {weekDays.map((key) => (
            <div key={key}>
              <div className="mb-1 text-center text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                {fmtDateIST(istWallToUtc(key, "12:00")).split(",")[0]}
              </div>
              <DayCell dateKey={key} tall />
            </div>
          ))}
        </div>
      ) : (
        <Card>
          {dayBlocked.map((p) => (
            <div key={p.id} className="mb-2 rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold capitalize text-rose-700">
              {p.kind}: {fmtDateTimeIST(p.starts_at)} – {fmtDateTimeIST(p.ends_at)}
              {p.reason ? ` · ${p.reason}` : ""}
            </div>
          ))}
          {dayRows.length === 0 ? (
            <EmptyState title="No bookings this day" hint="Sessions booked for this date will appear here." />
          ) : (
            <ul className="divide-y divide-surface-border/70">
              {dayRows.map((b) => (
                <li key={b.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(b)}
                    className="flex w-full flex-wrap items-center justify-between gap-2 py-3 text-left hover:bg-surface-muted/40"
                  >
                    <span>
                      <span className="block text-sm font-semibold text-aviation-950">
                        {fmtTimeIST(b.starts_at)} – {fmtTimeIST(b.ends_at)} · {clientName(b.cw_profiles)}
                      </span>
                      <span className="block text-xs text-ink-muted">
                        {b.booking_code} · {b.cw_projects?.title ?? ""} · {b.cw_categories?.name ?? ""} · {b.duration_minutes} min
                      </span>
                    </span>
                    <StatusBadge status={b.status} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <p className="mt-3 text-xs text-ink-muted">
        Pink shading = blocked period / holiday / closed day. Click a booking for details.
      </p>

      {selected ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setSelected(null)}>
          <div
            className="h-full w-full max-w-sm overflow-y-auto bg-white p-3 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-aviation-950">{selected.booking_code}</h3>
                <p className="text-xs text-ink-muted">{selected.cw_projects?.title ?? "Project"}</p>
              </div>
              <button type="button" className={btnSmall} onClick={() => setSelected(null)} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Client</dt>
                <dd>{clientName(selected.cw_profiles)}<span className="block text-xs text-ink-muted">{selected.cw_profiles?.email}</span></dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">When (IST)</dt>
                <dd>{fmtDateTimeIST(selected.starts_at)} – {fmtTimeIST(selected.ends_at)} ({selected.duration_minutes} min)</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Category</dt>
                <dd>{selected.cw_categories?.name ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Status</dt>
                <dd><StatusBadge status={selected.status} /></dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Usage</dt>
                <dd>Estimated {selected.estimated_usage} units{selected.actual_usage != null ? ` · Actual ${selected.actual_usage}` : ""}</dd>
              </div>
              {selected.requirements ? (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Requirements</dt>
                  <dd className="whitespace-pre-wrap">{selected.requirements}</dd>
                </div>
              ) : null}
              {selected.reschedule_requested_start ? (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Requested new start</dt>
                  <dd>{fmtDateTimeIST(selected.reschedule_requested_start)}</dd>
                </div>
              ) : null}
              {selected.cancel_reason ? (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Cancel reason</dt>
                  <dd>{selected.cancel_reason}</dd>
                </div>
              ) : null}
            </dl>
            <div className="mt-5 flex flex-col gap-2">
              <Link href="/workspace/admin/bookings" className={btnSecondary}>Manage in All Bookings</Link>
              {selected.project_id ? (
                <Link href={`/workspace/admin/projects/${selected.project_id}`} className={btnSecondary}>
                  Open project
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
