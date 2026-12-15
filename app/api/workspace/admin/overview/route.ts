import { NextRequest, NextResponse } from 'next/server';
import { getServiceOrServerClient, requireWorkspaceAdmin } from '@/lib/workspace/auth';
import { getCapacitySummary } from '@/lib/workspace/usage';
import { addDaysToDateStr, getNowIST } from '@/lib/workspace/time';

export async function GET(request: NextRequest) {
  const auth = await requireWorkspaceAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const feedDate = searchParams.get('date');
    const feedCategory = searchParams.get('category_id');
    const feedClient = searchParams.get('client_id');
    const feedStatus = searchParams.get('status');

    const db = getServiceOrServerClient();
    const nowIST = getNowIST();

    const [
      { data: bookings },
      { data: projects },
      { data: clients },
      { data: categories },
      { data: activityLogs },
      { data: usageTx },
      capacity,
    ] = await Promise.all([
      db.from('bookings').select('*').order('booking_date', { ascending: false }),
      db.from('projects').select('*').order('created_at', { ascending: false }),
      db.from('profiles').select('id, full_name, email, role, created_at, is_suspended').order('created_at', { ascending: false }),
      db.from('work_categories').select('*').order('sort_order', { ascending: true }),
      db
        .from('project_activity_logs')
        .select('*, project:projects(id, project_code, title, client_id, category_id, status)')
        .order('created_at', { ascending: false })
        .limit(60),
      db
        .from('claude_usage_transactions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(120),
      getCapacitySummary(),
    ]);

    const allBookings = bookings || [];
    const allProjects = projects || [];
    const allClients = (clients || []).filter((c: any) => !['instructor', 'admin'].includes(c.role));
    const allCats = categories || [];
    const catMap = new Map(allCats.map((c: any) => [c.id, c]));

    const todaysBookings = allBookings.filter(
      (b: any) => b.booking_date === nowIST.dateStr && b.status !== 'Cancelled'
    ).length;

    const upcomingBookings = allBookings.filter(
      (b: any) =>
        b.booking_date >= nowIST.dateStr &&
        ['Pending', 'Confirmed', 'Scheduled', 'Reschedule Requested'].includes(b.status)
    ).length;

    const activeProjects = allProjects.filter((p: any) =>
      ['Confirmed', 'Scheduled', 'In Progress', 'Under Review'].includes(p.status)
    ).length;
    const completedProjects = allProjects.filter((p: any) => p.status === 'Completed').length;
    const pendingProjects = allProjects.filter((p: any) =>
      ['Requested', 'Awaiting Client Information'].includes(p.status)
    ).length;

    const totalSessionHours =
      Math.round(
        (allBookings
          .filter((b: any) => b.status !== 'Cancelled')
          .reduce((sum: number, b: any) => sum + Number(b.duration_minutes || 0), 0) /
          60) *
          10
      ) / 10;

    // 1. Bookings & Hours by category
    const byCategory = allCats.map((cat: any) => {
      const catBookings = allBookings.filter((b: any) => b.category_id === cat.id && b.status !== 'Cancelled');
      return {
        name: cat.name,
        bookings: catBookings.length,
        hours: Math.round((catBookings.reduce((s: number, b: any) => s + Number(b.duration_minutes || 0), 0) / 60) * 10) / 10,
        color: cat.color || '#062820',
      };
    });

    // 2. Daily booking volume (last 14 days in IST)
    const dailyVolume = Array.from({ length: 14 }, (_, idx) => {
      const d = addDaysToDateStr(nowIST.dateStr, idx - 13);
      const dayB = allBookings.filter((b: any) => b.booking_date === d && b.status !== 'Cancelled');
      const dayCancelled = allBookings.filter((b: any) => b.booking_date === d && b.status === 'Cancelled');
      return {
        date: d.slice(5),
        fullDate: d,
        bookings: dayB.length,
        cancelled: dayCancelled.length,
        hours: Math.round((dayB.reduce((s: number, b: any) => s + Number(b.duration_minutes || 0), 0) / 60) * 10) / 10,
      };
    });

    // 3. Weekly activity (last 6 weeks)
    const weeklyActivity = Array.from({ length: 6 }, (_, idx) => {
      const endD = addDaysToDateStr(nowIST.dateStr, -(5 - idx) * 7);
      const startD = addDaysToDateStr(endD, -6);
      const weekB = allBookings.filter(
        (b: any) => b.booking_date >= startD && b.booking_date <= endD && b.status !== 'Cancelled'
      );
      return {
        week: `${startD.slice(5)}`,
        bookings: weekB.length,
        hours: Math.round((weekB.reduce((s: number, b: any) => s + Number(b.duration_minutes || 0), 0) / 60) * 10) / 10,
      };
    });

    // 4. Monthly activity (last 6 months)
    const monthBuckets = new Map<string, { bookings: number; completed: number; usage: number }>();
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(`${nowIST.dateStr}T00:00:00+05:30`);
      dt.setUTCMonth(dt.getUTCMonth() - i);
      const ym = dt.toISOString().slice(0, 7);
      monthBuckets.set(ym, { bookings: 0, completed: 0, usage: 0 });
    }
    allBookings.forEach((b: any) => {
      const ym = (b.booking_date || '').slice(0, 7);
      const bucket = monthBuckets.get(ym);
      if (bucket && b.status !== 'Cancelled') {
        bucket.bookings += 1;
        if (b.status === 'Completed') bucket.completed += 1;
        bucket.usage += Number(b.actual_usage ?? b.estimated_usage ?? 0);
      }
    });
    const monthlyActivity = Array.from(monthBuckets.entries()).map(([month, v]) => ({
      month,
      bookings: v.bookings,
      completed: v.completed,
      usage: Math.round(v.usage * 10) / 10,
    }));

    // 5. Claude usage trend (last 14 days actual + reserved transactions)
    const usageTrends = Array.from({ length: 14 }, (_, idx) => {
      const d = addDaysToDateStr(nowIST.dateStr, idx - 13);
      const dayTx = (usageTx || []).filter((t: any) => (t.created_at || '').slice(0, 10) === d);
      const added = dayTx
        .filter((t: any) => t.metric_affected === 'ACTUAL' && Number(t.amount_changed) > 0)
        .reduce((s: number, t: any) => s + Number(t.amount_changed), 0);
      const reserved = dayTx
        .filter((t: any) => t.metric_affected === 'RESERVED' && Number(t.amount_changed) > 0)
        .reduce((s: number, t: any) => s + Number(t.amount_changed), 0);
      return {
        date: d.slice(5),
        actual: Math.round(added * 10) / 10,
        reserved: Math.round(reserved * 10) / 10,
      };
    });

    // 6. Client activity leaderboard (top 8 active clients)
    const clientMap = new Map(allClients.map((c: any) => [c.id, c]));
    const clientCounts = new Map<string, { name: string; bookings: number; projects: number }>();
    allBookings.forEach((b: any) => {
      if (b.status === 'Cancelled') return;
      const prof = clientMap.get(b.client_id);
      const label = prof?.full_name || prof?.email || 'Client';
      const cur = clientCounts.get(b.client_id) || { name: label, bookings: 0, projects: 0 };
      cur.bookings += 1;
      clientCounts.set(b.client_id, cur);
    });
    allProjects.forEach((p: any) => {
      const prof = clientMap.get(p.client_id);
      const label = prof?.full_name || prof?.email || 'Client';
      const cur = clientCounts.get(p.client_id) || { name: label, bookings: 0, projects: 0 };
      cur.projects += 1;
      clientCounts.set(p.client_id, cur);
    });
    const clientActivity = Array.from(clientCounts.values())
      .sort((a, b) => b.bookings - a.bookings)
      .slice(0, 8);

    // Filtered Activity Feed
    let feed = (activityLogs || []).map((l: any) => ({
      id: l.id,
      type: l.activity_type,
      title: l.title,
      description: l.description,
      actor_name: l.actor_name,
      created_at: l.created_at,
      project_code: l.project?.project_code,
      category_id: l.project?.category_id,
      category_name: catMap.get(l.project?.category_id)?.name || null,
      client_id: l.project?.client_id,
      status: l.project?.status,
    }));

    if (feedDate) {
      feed = feed.filter((item: any) => (item.created_at || '').slice(0, 10) === feedDate);
    }
    if (feedCategory && feedCategory !== 'ALL') {
      feed = feed.filter((item: any) => item.category_id === feedCategory);
    }
    if (feedClient && feedClient !== 'ALL') {
      feed = feed.filter((item: any) => item.client_id === feedClient);
    }
    if (feedStatus && feedStatus !== 'ALL') {
      feed = feed.filter((item: any) => item.status === feedStatus);
    }

    return NextResponse.json({
      summary: {
        todaysBookings,
        upcomingBookings,
        totalClients: allClients.length,
        activeProjects,
        completedProjects,
        pendingProjects,
        totalSessionHours,
        capacity,
      },
      charts: {
        byCategory,
        dailyVolume,
        weeklyActivity,
        monthlyActivity,
        usageTrends,
        projectStatusSplit: [
          { name: 'Active', value: activeProjects, color: '#062820' },
          { name: 'Pending', value: pendingProjects, color: '#d97706' },
          { name: 'Completed', value: completedProjects, color: '#059669' },
          {
            name: 'Cancelled',
            value: allProjects.filter((p: any) => p.status === 'Cancelled').length,
            color: '#e11d48',
          },
        ],
        clientActivity,
      },
      activityFeed: feed,
      filters: {
        categories: allCats,
        clients: allClients.map((c: any) => ({ id: c.id, name: c.full_name || c.email })),
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to compute admin overview.' },
      { status: 500 }
    );
  }
}
