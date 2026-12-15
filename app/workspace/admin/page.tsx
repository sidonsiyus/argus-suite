'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  FolderKanban,
  Hourglass,
  Loader2,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CapacityIndicator } from '@/components/workspace/CapacityIndicator';
import { formatISTTimestamp } from '@/lib/workspace/time';

export default function AdminOverviewPage() {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const [feedDate, setFeedDate] = useState('');
  const [feedCategory, setFeedCategory] = useState('ALL');
  const [feedClient, setFeedClient] = useState('ALL');
  const [feedStatus, setFeedStatus] = useState('ALL');

  const loadOverview = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (feedDate) params.set('date', feedDate);
      if (feedCategory !== 'ALL') params.set('category_id', feedCategory);
      if (feedClient !== 'ALL') params.set('client_id', feedClient);
      if (feedStatus !== 'ALL') params.set('status', feedStatus);

      const res = await fetch(`/api/workspace/admin/overview?${params.toString()}`);
      const json = await res.json();
      setData(json);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [feedDate, feedCategory, feedClient, feedStatus]);

  if (loading && !data) {
    return (
      <div className="py-20 flex justify-center items-center gap-2 text-xs text-stone-500">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading administrator overview...
      </div>
    );
  }

  const summary = data?.summary;
  const charts = data?.charts;

  const cards = [
    { label: "Today's Bookings", value: summary?.todaysBookings ?? 0, icon: Calendar },
    { label: 'Upcoming Bookings', value: summary?.upcomingBookings ?? 0, icon: Clock },
    { label: 'Total Clients', value: summary?.totalClients ?? 0, icon: Users },
    { label: 'Active Projects', value: summary?.activeProjects ?? 0, icon: FolderKanban },
    { label: 'Completed Projects', value: summary?.completedProjects ?? 0, icon: CheckCircle2 },
    { label: 'Pending Projects', value: summary?.pendingProjects ?? 0, icon: Hourglass },
    { label: 'Total Session Hours', value: `${summary?.totalSessionHours ?? 0}h`, icon: BarChart3 },
    {
      label: 'Claude Capacity Left',
      value: `${summary?.capacity?.available_capacity ?? 0}`,
      sub: summary?.capacity?.unit_label,
      icon: Cpu,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#062820]">Administrator Overview</h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Live operational metrics, Claude capacity health, and workspace analytics.
        </p>
      </div>

      {/* 8 Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white border border-[#EAE9E4] rounded-2xl p-4">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                <span>{c.label}</span>
                <Icon className="w-4 h-4 text-[#062820]" />
              </div>
              <div className="text-2xl font-bold text-[#062820] mt-2">
                {c.value} {c.sub && <span className="text-xs font-normal text-stone-500">{c.sub}</span>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Claude Capacity Gauge */}
      {summary?.capacity && <CapacityIndicator capacity={summary.capacity} />}

      {/* Analytics Charts Grid */}
      {charts && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Bookings & Hours by Category */}
          <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5">
            <h3 className="text-sm font-bold text-[#062820] mb-1">Bookings &amp; Hours by Category</h3>
            <p className="text-[11px] text-stone-500 mb-4">Distribution across service categories</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.byCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAE9E4" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="bookings" name="Bookings" fill="#062820" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="hours" name="Hours" fill="#059669" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Daily Booking Volume */}
          <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5">
            <h3 className="text-sm font-bold text-[#062820] mb-1">Daily Booking Volume (14 Days)</h3>
            <p className="text-[11px] text-stone-500 mb-4">Active vs cancelled bookings per IST day</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.dailyVolume}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAE9E4" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="bookings" name="Bookings" stroke="#062820" fill="#062820" fillOpacity={0.14} />
                  <Area type="monotone" dataKey="cancelled" name="Cancelled" stroke="#e11d48" fill="#e11d48" fillOpacity={0.1} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Monthly Activity & Claude Usage */}
          <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5">
            <h3 className="text-sm font-bold text-[#062820] mb-1">Monthly Activity &amp; Usage</h3>
            <p className="text-[11px] text-stone-500 mb-4">Bookings, completions, and allocated usage over 6 months</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.monthlyActivity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAE9E4" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="bookings" name="Bookings" stroke="#062820" strokeWidth={2} />
                  <Line type="monotone" dataKey="completed" name="Completed" stroke="#059669" strokeWidth={2} />
                  <Line type="monotone" dataKey="usage" name="Usage Units" stroke="#d97706" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Claude Usage Trends */}
          <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5">
            <h3 className="text-sm font-bold text-[#062820] mb-1">Claude Usage Trends (14 Days)</h3>
            <p className="text-[11px] text-stone-500 mb-4">Daily reserved vs actual consumed ledger activity</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.usageTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAE9E4" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="actual" name="Actual Consumed" fill="#062820" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="reserved" name="Reserved" fill="#d97706" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Completed vs Pending Projects */}
          <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5">
            <h3 className="text-sm font-bold text-[#062820] mb-1">Completed vs Pending Projects</h3>
            <p className="text-[11px] text-stone-500 mb-4">Current project lifecycle breakdown</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.projectStatusSplit}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {charts.projectStatusSplit.map((entry: any) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Weekly Activity & Client Leaderboard */}
          <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5">
            <h3 className="text-sm font-bold text-[#062820] mb-1">Top Client Activity</h3>
            <p className="text-[11px] text-stone-500 mb-4">Bookings &amp; projects across registered clients</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.clientActivity} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAE9E4" />
                  <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="bookings" name="Bookings" fill="#062820" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="projects" name="Projects" fill="#059669" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Filterable Activity Feed */}
      <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#062820]">
            <Activity className="w-4 h-4 text-emerald-700" />
            Workspace Activity Feed
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <input
              type="date"
              value={feedDate}
              onChange={(e) => setFeedDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-[#EAE9E4] bg-[#FBFBFA]"
            />
            <select
              value={feedCategory}
              onChange={(e) => setFeedCategory(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-[#EAE9E4] bg-[#FBFBFA]"
            >
              <option value="ALL">All Categories</option>
              {(data?.filters?.categories || []).map((c: any) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={feedClient}
              onChange={(e) => setFeedClient(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-[#EAE9E4] bg-[#FBFBFA]"
            >
              <option value="ALL">All Clients</option>
              {(data?.filters?.clients || []).map((c: any) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={feedStatus}
              onChange={(e) => setFeedStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-[#EAE9E4] bg-[#FBFBFA]"
            >
              <option value="ALL">All Statuses</option>
              {['Requested', 'Confirmed', 'Scheduled', 'In Progress', 'Awaiting Client Information', 'Under Review', 'Completed', 'Cancelled'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        {(data?.activityFeed || []).length === 0 ? (
          <div className="py-8 text-center text-xs text-stone-500">No activity matching selected filters.</div>
        ) : (
          <div className="divide-y divide-[#EAE9E4]">
            {data.activityFeed.map((item: any) => (
              <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono text-stone-500 mr-2">{item.project_code}</span>
                  <strong className="text-[#062820]">{item.title}</strong>
                  {item.category_name && (
                    <span className="ml-2 px-2 py-0.5 rounded-full bg-[#F4F3EF] text-[10px] text-stone-600">
                      {item.category_name}
                    </span>
                  )}
                  <p className="text-stone-600 mt-0.5">{item.description}</p>
                </div>
                <span className="text-[11px] text-stone-400 shrink-0">{formatISTTimestamp(item.created_at)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
