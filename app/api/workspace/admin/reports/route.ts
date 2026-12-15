import { NextRequest, NextResponse } from 'next/server';
import PDFDocument from 'pdfkit';
import { getServiceOrServerClient, requireWorkspaceAdmin } from '@/lib/workspace/auth';
import { getCapacitySummary } from '@/lib/workspace/usage';
import { addDaysToDateStr, getNowIST } from '@/lib/workspace/time';
import { isValidDateStr } from '@/lib/utils/validation';

function escapeCsv(val: unknown): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(request: NextRequest) {
  const auth = await requireWorkspaceAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const nowIST = getNowIST();
    const from =
      searchParams.get('from') && isValidDateStr(searchParams.get('from')!)
        ? searchParams.get('from')!
        : addDaysToDateStr(nowIST.dateStr, -30);
    const to =
      searchParams.get('to') && isValidDateStr(searchParams.get('to')!)
        ? searchParams.get('to')!
        : addDaysToDateStr(nowIST.dateStr, 30);
    const format = (searchParams.get('format') || 'json').toLowerCase();

    const db = getServiceOrServerClient();

    const [{ data: bookings }, { data: projects }, { data: categories }, { data: clients }, capacity] =
      await Promise.all([
        db
          .from('bookings')
          .select('*')
          .gte('booking_date', from)
          .lte('booking_date', to)
          .order('booking_date', { ascending: false }),
        db.from('projects').select('*').order('created_at', { ascending: false }),
        db.from('work_categories').select('*').order('sort_order', { ascending: true }),
        db.from('profiles').select('id, full_name, email'),
        getCapacitySummary(),
      ]);

    const catMap = new Map((categories || []).map((c: any) => [c.id, c]));
    const clientMap = new Map((clients || []).map((c: any) => [c.id, c]));
    const projMap = new Map((projects || []).map((p: any) => [p.id, p]));

    const filteredBookings = bookings || [];
    const activeBookings = filteredBookings.filter((b: any) => b.status !== 'Cancelled');
    const cancelledBookings = filteredBookings.filter((b: any) => b.status === 'Cancelled');
    const completedBookings = filteredBookings.filter((b: any) => b.status === 'Completed');

    const totalHours =
      Math.round(
        (activeBookings.reduce((s: number, b: any) => s + Number(b.duration_minutes || 0), 0) / 60) * 10
      ) / 10;

    const categoryBreakdown = (categories || []).map((cat: any) => {
      const rows = activeBookings.filter((b: any) => b.category_id === cat.id);
      return {
        category: cat.name,
        bookings: rows.length,
        hours: Math.round((rows.reduce((s: number, b: any) => s + Number(b.duration_minutes || 0), 0) / 60) * 10) / 10,
        estimatedUsage: Math.round(rows.reduce((s: number, b: any) => s + Number(b.estimated_usage || 0), 0) * 10) / 10,
        actualUsage: Math.round(rows.reduce((s: number, b: any) => s + Number(b.actual_usage || 0), 0) * 10) / 10,
      };
    });

    const clientBreakdownMap = new Map<
      string,
      { client: string; email: string; bookings: number; hours: number; usage: number }
    >();
    activeBookings.forEach((b: any) => {
      const prof = clientMap.get(b.client_id);
      const cur = clientBreakdownMap.get(b.client_id) || {
        client: prof?.full_name || 'Client',
        email: prof?.email || '',
        bookings: 0,
        hours: 0,
        usage: 0,
      };
      cur.bookings += 1;
      cur.hours = Math.round((cur.hours + Number(b.duration_minutes || 0) / 60) * 10) / 10;
      cur.usage = Math.round((cur.usage + Number(b.actual_usage ?? b.estimated_usage ?? 0)) * 10) / 10;
      clientBreakdownMap.set(b.client_id, cur);
    });
    const clientBreakdown = Array.from(clientBreakdownMap.values()).sort((a, b) => b.bookings - a.bookings);

    const projectStats = {
      total: (projects || []).length,
      completed: (projects || []).filter((p: any) => p.status === 'Completed').length,
      pending: (projects || []).filter((p: any) =>
        ['Requested', 'Awaiting Client Information'].includes(p.status)
      ).length,
      inProgress: (projects || []).filter((p: any) =>
        ['Confirmed', 'Scheduled', 'In Progress', 'Under Review'].includes(p.status)
      ).length,
      cancelled: (projects || []).filter((p: any) => p.status === 'Cancelled').length,
    };

    const rows = filteredBookings.map((b: any) => {
      const prof = clientMap.get(b.client_id);
      const cat = catMap.get(b.category_id);
      const proj = projMap.get(b.project_id);
      return {
        booking_code: b.booking_code,
        project_code: proj?.project_code || '',
        project_title: proj?.title || '',
        client_name: prof?.full_name || 'Client',
        client_email: prof?.email || '',
        category: cat?.name || '',
        booking_date: b.booking_date,
        start_time: String(b.start_time).slice(0, 5),
        end_time: String(b.end_time).slice(0, 5),
        duration_minutes: b.duration_minutes,
        status: b.status,
        estimated_usage: b.estimated_usage,
        actual_usage: b.actual_usage ?? '',
      };
    });

    if (format === 'csv') {
      const headers = [
        'Booking ID',
        'Project ID',
        'Project Title',
        'Client Name',
        'Client Email',
        'Category',
        'Date (IST)',
        'Start (IST)',
        'End (IST)',
        'Duration (min)',
        'Status',
        'Estimated Usage',
        'Actual Usage',
      ];
      const csvLines = [
        headers.join(','),
        ...rows.map((r) =>
          [
            r.booking_code,
            r.project_code,
            r.project_title,
            r.client_name,
            r.client_email,
            r.category,
            r.booking_date,
            r.start_time,
            r.end_time,
            r.duration_minutes,
            r.status,
            r.estimated_usage,
            r.actual_usage,
          ]
            .map(escapeCsv)
            .join(',')
        ),
      ];

      return new NextResponse(csvLines.join('\n'), {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="claude-workspace-report-${from}-to-${to}.csv"`,
        },
      });
    }

    if (format === 'pdf') {
      const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
        const doc = new PDFDocument({ margin: 42, size: 'A4' });
        const chunks: Buffer[] = [];
        doc.on('data', (c) => chunks.push(c));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        doc.fontSize(18).fillColor('#062820').text('Claude Workspace — Operations & Usage Report');
        doc.fontSize(10).fillColor('#575653').text(`Date Range: ${from} to ${to} (IST / Asia/Kolkata)`);
        doc.moveDown(1);

        doc.fontSize(12).fillColor('#062820').text('Executive Summary');
        doc.fontSize(10).fillColor('#191918');
        doc.text(`Total Bookings: ${filteredBookings.length}  |  Active: ${activeBookings.length}  |  Completed: ${completedBookings.length}  |  Cancelled: ${cancelledBookings.length}`);
        doc.text(`Total Session Hours: ${totalHours} hrs  |  Cancellation Rate: ${filteredBookings.length ? Math.round((cancelledBookings.length / filteredBookings.length) * 100) : 0}%`);
        doc.text(`Claude Capacity: ${capacity.available_capacity} / ${capacity.total_capacity} ${capacity.unit_label} available (${capacity.actual_consumed} actual, ${capacity.reserved_capacity} reserved)`);
        doc.text(`Projects: ${projectStats.total} total (${projectStats.completed} completed, ${projectStats.inProgress} in progress, ${projectStats.pending} pending)`);
        doc.moveDown(1);

        doc.fontSize(12).fillColor('#062820').text('Category Breakdown');
        categoryBreakdown.forEach((c) => {
          doc.fontSize(9.5).fillColor('#191918').text(`• ${c.category}: ${c.bookings} sessions, ${c.hours} hrs, ${c.estimatedUsage} est. / ${c.actualUsage} actual units`);
        });
        doc.moveDown(1);

        doc.fontSize(12).fillColor('#062820').text('Session Ledger (Top 40)');
        rows.slice(0, 40).forEach((r) => {
          doc
            .fontSize(8.5)
            .fillColor('#191918')
            .text(
              `${r.booking_date} ${r.start_time}-${r.end_time} | ${r.booking_code} | ${r.client_name} | ${r.category} | ${r.status} | ${r.estimated_usage}u`
            );
        });

        doc.end();
      });

      return new NextResponse(new Uint8Array(pdfBuffer), {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="claude-workspace-report-${from}-to-${to}.pdf"`,
        },
      });
    }

    return NextResponse.json({
      range: { from, to },
      summary: {
        totalBookings: filteredBookings.length,
        activeBookings: activeBookings.length,
        completedBookings: completedBookings.length,
        cancelledBookings: cancelledBookings.length,
        cancellationRate: filteredBookings.length
          ? Math.round((cancelledBookings.length / filteredBookings.length) * 1000) / 10
          : 0,
        totalHours,
        capacity,
        projectStats,
      },
      categoryBreakdown,
      clientBreakdown,
      rows,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to generate report.' }, { status: 500 });
  }
}
