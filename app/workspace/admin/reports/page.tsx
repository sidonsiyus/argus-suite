'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { addDaysToDateStr, getNowIST } from '@/lib/workspace/time';

export default function AdminReportsPage() {
  const nowIST = getNowIST();
  const [fromDate, setFromDate] = useState(addDaysToDateStr(nowIST.dateStr, -30));
  const [toDate, setToDate] = useState(addDaysToDateStr(nowIST.dateStr, 30));
  const [report, setReport] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/workspace/admin/reports?from=${fromDate}&to=${toDate}&format=json`);
      const data = await res.json();
      setReport(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [fromDate, toDate]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#062820]">Reports &amp; Exports</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Filter operational, client, category, and Claude usage metrics by IST date range and export CSV or PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="px-3 py-2 bg-white border border-[#EAE9E4] rounded-xl"
          />
          <span className="text-stone-400">to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="px-3 py-2 bg-white border border-[#EAE9E4] rounded-xl"
          />

          <a
            href={`/api/workspace/admin/reports?from=${fromDate}&to=${toDate}&format=csv`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EAE9E4] bg-white hover:bg-[#F4F3EF] font-semibold text-[#062820]"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            Export CSV
          </a>
          <a
            href={`/api/workspace/admin/reports?from=${fromDate}&to=${toDate}&format=pdf`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#062820] hover:bg-[#0A352C] text-white font-semibold"
          >
            <FileText className="w-4 h-4" />
            Export PDF
          </a>
        </div>
      </div>

      {loading || !report ? (
        <div className="py-16 flex justify-center text-xs text-stone-500 gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Generating report...
        </div>
      ) : (
        <>
          {/* Summary */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4">
              <div className="text-[11px] font-semibold uppercase text-stone-500">Total Bookings</div>
              <div className="text-2xl font-bold text-[#062820] mt-1">{report.summary.totalBookings}</div>
            </div>
            <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4">
              <div className="text-[11px] font-semibold uppercase text-stone-500">Session Hours</div>
              <div className="text-2xl font-bold text-[#062820] mt-1">{report.summary.totalHours}h</div>
            </div>
            <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4">
              <div className="text-[11px] font-semibold uppercase text-stone-500">Completed Projects</div>
              <div className="text-2xl font-bold text-emerald-700 mt-1">{report.summary.projectStats.completed}</div>
            </div>
            <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4">
              <div className="text-[11px] font-semibold uppercase text-stone-500">Pending Projects</div>
              <div className="text-2xl font-bold text-amber-700 mt-1">{report.summary.projectStats.pending}</div>
            </div>
            <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4">
              <div className="text-[11px] font-semibold uppercase text-stone-500">Cancellation Rate</div>
              <div className="text-2xl font-bold text-rose-700 mt-1">{report.summary.cancellationRate}%</div>
            </div>
          </div>

          {/* Category Activity Chart */}
          <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#062820] mb-3">
              <BarChart3 className="w-4 h-4 text-emerald-700" />
              Category-Wise Activity &amp; Usage
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.categoryBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAE9E4" />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="bookings" name="Bookings" fill="#062820" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="hours" name="Hours" fill="#059669" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="estimatedUsage" name="Est. Usage" fill="#d97706" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Client-wise & Category-wise tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5">
              <h3 className="text-sm font-bold text-[#062820] mb-3">Client-Wise Activity</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-[#EAE9E4] text-stone-500">
                    <tr>
                      <th className="py-2 pr-3">Client</th>
                      <th className="py-2 pr-3">Bookings</th>
                      <th className="py-2 pr-3">Hours</th>
                      <th className="py-2">Usage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE9E4]">
                    {report.clientBreakdown.map((c: any) => (
                      <tr key={c.email || c.client}>
                        <td className="py-2 pr-3 font-semibold text-[#062820]">{c.client}</td>
                        <td className="py-2 pr-3">{c.bookings}</td>
                        <td className="py-2 pr-3">{c.hours}h</td>
                        <td className="py-2">{c.usage}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5">
              <h3 className="text-sm font-bold text-[#062820] mb-3">Category Summary</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-[#EAE9E4] text-stone-500">
                    <tr>
                      <th className="py-2 pr-3">Category</th>
                      <th className="py-2 pr-3">Bookings</th>
                      <th className="py-2 pr-3">Hours</th>
                      <th className="py-2">Est / Actual</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE9E4]">
                    {report.categoryBreakdown.map((c: any) => (
                      <tr key={c.category}>
                        <td className="py-2 pr-3 font-semibold text-[#062820]">{c.category}</td>
                        <td className="py-2 pr-3">{c.bookings}</td>
                        <td className="py-2 pr-3">{c.hours}h</td>
                        <td className="py-2">{c.estimatedUsage} / {c.actualUsage}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Session Rows Preview */}
          <div className="bg-white border border-[#EAE9E4] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[#062820]">Filtered Session Rows ({report.rows.length})</h3>
              <a
                href={`/api/workspace/admin/reports?from=${fromDate}&to=${toDate}&format=csv`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline"
              >
                <Download className="w-3.5 h-3.5" /> Download CSV
              </a>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#EAE9E4] text-stone-500">
                  <tr>
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Booking</th>
                    <th className="py-2 pr-3">Client</th>
                    <th className="py-2 pr-3">Category</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Usage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE9E4]">
                  {report.rows.slice(0, 50).map((r: any) => (
                    <tr key={r.booking_code}>
                      <td className="py-2 pr-3">{r.booking_date} {r.start_time}</td>
                      <td className="py-2 pr-3 font-mono font-bold text-[#062820]">{r.booking_code}</td>
                      <td className="py-2 pr-3">{r.client_name}</td>
                      <td className="py-2 pr-3">{r.category}</td>
                      <td className="py-2 pr-3">{r.status}</td>
                      <td className="py-2">{r.actual_usage !== '' ? `${r.actual_usage} (act)` : `${r.estimated_usage} (est)`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
