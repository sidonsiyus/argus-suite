import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Download,
  FileUp,
  FolderKanban,
  ArrowRight,
} from 'lucide-react';
import { getServiceOrServerClient, getWorkspaceAuth } from '@/lib/workspace/auth';
import { getCapacitySummary } from '@/lib/workspace/usage';
import { formatISTDate, formatISTTimestamp, formatTime12h, getNowIST } from '@/lib/workspace/time';
import { CapacityIndicator } from '@/components/workspace/CapacityIndicator';
import { WorkspaceStatusBadge } from '@/components/workspace/StatusBadge';
import { ClientDeliverableButton } from '@/components/workspace/ClientDeliverableButton';

export const dynamic = 'force-dynamic';

export default async function ClientDashboardPage() {
  const auth = await getWorkspaceAuth();
  const user = auth.user!;
  const db = getServiceOrServerClient();
  const nowIST = getNowIST();

  const [{ data: bookings }, { data: projects }, { data: logs }, { data: deliverables }, capacity] =
    await Promise.all([
      db
        .from('bookings')
        .select('*, category:work_categories(name), project:projects(project_code, title)')
        .eq('client_id', user.id)
        .order('booking_date', { ascending: true })
        .order('start_time', { ascending: true }),
      db
        .from('projects')
        .select('*, category:work_categories(name)')
        .eq('client_id', user.id)
        .order('updated_at', { ascending: false }),
      db
        .from('project_activity_logs')
        .select('*, project:projects!inner(id, project_code, title, client_id)')
        .eq('project.client_id', user.id)
        .eq('is_client_visible', true)
        .order('created_at', { ascending: false })
        .limit(8),
      db
        .from('project_files')
        .select('*, project:projects(project_code, title)')
        .eq('client_id', user.id)
        .in('file_kind', ['DELIVERABLE', 'DRAFT', 'REVISION'])
        .order('created_at', { ascending: false })
        .limit(5),
      getCapacitySummary(),
    ]);

  const allBookings = bookings || [];
  const allProjects = projects || [];

  const upcomingBooking = allBookings.find(
    (b: any) =>
      b.booking_date >= nowIST.dateStr &&
      !['Cancelled', 'Completed'].includes(b.status)
  );

  const activeProjects = allProjects.filter((p: any) =>
    ['Confirmed', 'Scheduled', 'In Progress', 'Under Review'].includes(p.status)
  ).length;
  const completedProjects = allProjects.filter((p: any) => p.status === 'Completed').length;
  const pendingProjects = allProjects.filter((p: any) =>
    ['Requested', 'Awaiting Client Information'].includes(p.status)
  ).length;

  return (
    <div className="space-y-6">
      {/* Verification Warning if unverified */}
      {!user.email_verified && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">Email Verification Required Before Booking</div>
            <p className="mt-0.5 text-amber-800">
              Please click the verification link sent to <strong>{user.email}</strong>. You can explore the calendar and prepare files, and booking confirmation will unlock immediately once verified.
            </p>
          </div>
        </div>
      )}

      {/* Welcome & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#062820]">
            Welcome back, {user.full_name}
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Manage your Claude-assisted working sessions, projects, and deliverables.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/workspace/portal/book"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#062820] text-white text-xs font-semibold hover:bg-[#0A352C]"
          >
            <CalendarPlus className="w-4 h-4" />
            Book a Session
          </Link>
          <Link
            href="/workspace/portal/calendar"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#EAE9E4] bg-white text-[#062820] text-xs font-semibold hover:bg-[#F4F3EF]"
          >
            <Calendar className="w-4 h-4" />
            View Calendar
          </Link>
          <Link
            href="/workspace/portal/files"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#EAE9E4] bg-white text-[#062820] text-xs font-semibold hover:bg-[#F4F3EF]"
          >
            <FileUp className="w-4 h-4" />
            Upload Files
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            Total Bookings
          </div>
          <div className="text-2xl font-bold text-[#062820] mt-1">{allBookings.length}</div>
          <Link href="/workspace/portal/bookings" className="text-[11px] text-emerald-800 font-medium mt-1 inline-flex items-center gap-1">
            My Bookings <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            Active Projects
          </div>
          <div className="text-2xl font-bold text-[#062820] mt-1">{activeProjects}</div>
          <Link href="/workspace/portal/projects" className="text-[11px] text-emerald-800 font-medium mt-1 inline-flex items-center gap-1">
            My Projects <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            Pending Projects
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-1">{pendingProjects}</div>
          <div className="text-[11px] text-stone-500 mt-1">Awaiting review / info</div>
        </div>
        <div className="bg-white border border-[#EAE9E4] rounded-2xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            Completed Projects
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{completedProjects}</div>
          <div className="text-[11px] text-stone-500 mt-1">Delivered &amp; closed</div>
        </div>
      </div>

      {/* Upcoming Booking + Claude Capacity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white border border-[#EAE9E4] rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-500">
                <Clock className="w-4 h-4 text-[#062820]" />
                Upcoming Booking
              </div>
              {upcomingBooking && <WorkspaceStatusBadge status={upcomingBooking.status} />}
            </div>

            {upcomingBooking ? (
              <div className="space-y-2.5">
                <div className="text-xs font-mono text-stone-500">
                  {upcomingBooking.booking_code} · {upcomingBooking.project?.project_code}
                </div>
                <div className="text-base font-bold text-[#062820]">
                  {upcomingBooking.project?.title || 'Working Session'}
                </div>
                <div className="p-3 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4] text-xs space-y-1">
                  <div>
                    <span className="text-stone-500">Date:</span>{' '}
                    <strong className="text-[#062820]">{formatISTDate(upcomingBooking.booking_date)}</strong>
                  </div>
                  <div>
                    <span className="text-stone-500">Time:</span>{' '}
                    <strong className="text-[#062820]">
                      {formatTime12h(upcomingBooking.start_time)} – {formatTime12h(upcomingBooking.end_time)} IST
                    </strong>{' '}
                    ({upcomingBooking.duration_minutes} min)
                  </div>
                  <div>
                    <span className="text-stone-500">Category:</span>{' '}
                    <strong>{upcomingBooking.category?.name}</strong>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-stone-500">
                No upcoming session scheduled. Book a slot to get started.
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#EAE9E4] flex justify-between items-center text-xs">
            <Link href="/workspace/portal/bookings" className="font-semibold text-[#062820] hover:underline">
              Manage all bookings
            </Link>
            <Link href="/workspace/portal/book" className="font-semibold text-emerald-800 hover:underline">
              + Schedule another
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7">
          <CapacityIndicator capacity={capacity} publicSafe />
        </div>
      </div>

      {/* Recent Activity & Recent Deliverables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#EAE9E4] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#062820]">
              <FolderKanban className="w-4 h-4 text-emerald-700" />
              Recent Activity
            </div>
            <Link href="/workspace/portal/history" className="text-xs font-semibold text-emerald-800 hover:underline">
              Full history
            </Link>
          </div>

          {!logs || logs.length === 0 ? (
            <div className="py-8 text-center text-xs text-stone-500">
              Your project activity timeline will appear here after your first booking.
            </div>
          ) : (
            <div className="space-y-3">
              {logs.map((log: any) => (
                <div key={log.id} className="p-3 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4] flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#062820]">
                        {log.title} · <span className="font-mono text-stone-500">{log.project?.project_code}</span>
                      </span>
                      <span className="text-[11px] text-stone-400">{formatISTTimestamp(log.created_at)}</span>
                    </div>
                    <p className="text-xs text-stone-600 mt-0.5">{log.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#EAE9E4] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#062820]">
              <Download className="w-4 h-4 text-emerald-700" />
              Recent Deliverables
            </div>
            <Link href="/workspace/portal/files" className="text-xs font-semibold text-emerald-800 hover:underline">
              All files
            </Link>
          </div>

          {!deliverables || deliverables.length === 0 ? (
            <div className="py-8 text-center text-xs text-stone-500">
              Completed drafts, presentations, manuscripts, and deliverables will appear here.
            </div>
          ) : (
            <div className="space-y-2.5">
              {deliverables.map((f: any) => (
                <div key={f.id} className="p-3 rounded-xl bg-[#FBFBFA] border border-[#EAE9E4] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#062820] truncate">{f.file_name}</div>
                    <div className="text-[11px] text-stone-500 truncate">
                      {f.project?.project_code} · {f.file_kind}
                    </div>
                  </div>
                  <ClientDeliverableButton fileId={f.id} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
