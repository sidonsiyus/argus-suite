"use client";
// Overview charts (Recharts) — all series are computed server-side from real
// cw_ rows; empty series render an empty state instead of fabricated data.
import { useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Card } from "@/components/workspace/ui";
import { CHART_COLORS } from "./shared";

export interface OverviewChartData {
  byCategory: Array<{ name: string; bookings: number }>;
  dailyVolume: Array<{ label: string; bookings: number }>;
  weeklyActivity: Array<{ label: string; bookings: number; completed: number }>;
  monthlyActivity: Array<{ label: string; bookings: number; completed: number }>;
  usageTrend: Array<{ label: string; actual: number }>;
  outcomeSplit: Array<{ name: string; value: number }>;
  hoursByCategory: Array<{ name: string; hours: number }>;
}

function ChartCard({
  title,
  empty,
  children,
  action,
}: {
  title: string;
  empty: boolean;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-aviation-950">{title}</h2>
        {action}
      </div>
      {empty ? (
        <p className="py-10 text-center text-sm text-ink-muted">No data yet for this view.</p>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {children as any}
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

const axisProps = { tick: { fontSize: 11, fill: "#8a877f" }, axisLine: false, tickLine: false } as const;

export default function OverviewCharts({ data }: { data: OverviewChartData }) {
  const [period, setPeriod] = useState<"weekly" | "monthly">("weekly");
  const activity = period === "weekly" ? data.weeklyActivity : data.monthlyActivity;
  const has = (rows: Array<Record<string, any>>, key: string) => rows.some((r) => Number(r[key]) > 0);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard title="Bookings by category" empty={!has(data.byCategory, "bookings")}>
        <BarChart data={data.byCategory} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eae9e4" vertical={false} />
          <XAxis dataKey="name" {...axisProps} interval={0} angle={-18} textAnchor="end" height={44} />
          <YAxis {...axisProps} allowDecimals={false} />
          <Tooltip />
          <Bar dataKey="bookings" name="Bookings" radius={[6, 6, 0, 0]}>
            {data.byCategory.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ChartCard>

      <ChartCard title="Daily booking volume (last 14 days)" empty={!has(data.dailyVolume, "bookings")}>
        <BarChart data={data.dailyVolume} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eae9e4" vertical={false} />
          <XAxis dataKey="label" {...axisProps} interval={1} />
          <YAxis {...axisProps} allowDecimals={false} />
          <Tooltip />
          <Bar dataKey="bookings" name="Bookings" fill="#0b6e4f" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ChartCard>

      <ChartCard
        title={period === "weekly" ? "Weekly activity (last 8 weeks)" : "Monthly activity (last 6 months)"}
        empty={!has(activity, "bookings")}
        action={
          <div className="flex overflow-hidden rounded-lg border border-surface-border text-xs font-semibold">
            {(["weekly", "monthly"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 capitalize ${period === p ? "bg-aviation text-white" : "bg-white text-ink-muted"}`}
              >
                {p}
              </button>
            ))}
          </div>
        }
      >
        <BarChart data={activity} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eae9e4" vertical={false} />
          <XAxis dataKey="label" {...axisProps} />
          <YAxis {...axisProps} allowDecimals={false} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="bookings" name="Bookings" fill="#2d5a50" radius={[6, 6, 0, 0]} />
          <Bar dataKey="completed" name="Completed" fill="#b7791f" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ChartCard>

      <ChartCard title="Usage trend (recorded actual usage)" empty={data.usageTrend.length === 0}>
        <LineChart data={data.usageTrend} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eae9e4" vertical={false} />
          <XAxis dataKey="label" {...axisProps} />
          <YAxis {...axisProps} />
          <Tooltip />
          <Line type="monotone" dataKey="actual" name="Actual usage" stroke="#0b6e4f" strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ChartCard>

      <ChartCard title="Completed vs pending bookings" empty={!has(data.outcomeSplit, "value")}>
        <PieChart>
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Pie data={data.outcomeSplit} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={2}>
            {data.outcomeSplit.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Pie>
        </PieChart>
      </ChartCard>

      <ChartCard title="Session hours by category" empty={!has(data.hoursByCategory, "hours")}>
        <BarChart data={data.hoursByCategory} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eae9e4" vertical={false} />
          <XAxis dataKey="name" {...axisProps} interval={0} angle={-18} textAnchor="end" height={44} />
          <YAxis {...axisProps} />
          <Tooltip />
          <Bar dataKey="hours" name="Hours" radius={[6, 6, 0, 0]}>
            {data.hoursByCategory.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[(i + 2) % CHART_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ChartCard>
    </div>
  );
}
