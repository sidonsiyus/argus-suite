import { NextRequest, NextResponse } from 'next/server';
import { getServiceOrServerClient, requireWorkspaceUser } from '@/lib/workspace/auth';

export async function GET(request: NextRequest) {
  const auth = await requireWorkspaceUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const categoryId = searchParams.get('category_id');
    const clientId = searchParams.get('client_id');

    const db = getServiceOrServerClient();
    let query = db
      .from('projects')
      .select(`
        *,
        category:work_categories(id, slug, name, color, icon)
      `)
      .order('updated_at', { ascending: false });

    if (!auth.isAdmin) {
      query = query.eq('client_id', auth.user.id);
    } else if (clientId) {
      query = query.eq('client_id', clientId);
    }

    if (status && status !== 'ALL') query = query.eq('status', status);
    if (categoryId && categoryId !== 'ALL') query = query.eq('category_id', categoryId);

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    let projects = data || [];

    if (projects.length > 0) {
      const projectIds = projects.map((p: any) => p.id);
      const [{ data: bookings }, { data: files }] = await Promise.all([
        db
          .from('bookings')
          .select('id, booking_code, project_id, booking_date, start_time, end_time, duration_minutes, status, estimated_usage, actual_usage')
          .in('project_id', projectIds)
          .order('booking_date', { ascending: false }),
        db
          .from('project_files')
          .select('id, project_id, file_kind, file_name, created_at')
          .in('project_id', projectIds),
      ]);

      const bookingsByProj = new Map<string, any[]>();
      (bookings || []).forEach((b: any) => {
        const list = bookingsByProj.get(b.project_id) || [];
        list.push(b);
        bookingsByProj.set(b.project_id, list);
      });

      const filesByProj = new Map<string, any[]>();
      (files || []).forEach((f: any) => {
        const list = filesByProj.get(f.project_id) || [];
        list.push(f);
        filesByProj.set(f.project_id, list);
      });

      let profileMap = new Map<string, any>();
      if (auth.isAdmin) {
        const clientIds = Array.from(new Set(projects.map((p: any) => p.client_id)));
        const { data: profiles } = await db
          .from('profiles')
          .select('id, full_name, email, phone')
          .in('id', clientIds);
        profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));
      }

      projects = projects.map((p: any) => ({
        ...p,
        bookings: bookingsByProj.get(p.id) || [],
        files_count: (filesByProj.get(p.id) || []).length,
        deliverables_count: (filesByProj.get(p.id) || []).filter((f) => f.file_kind === 'DELIVERABLE').length,
        client: auth.isAdmin ? profileMap.get(p.client_id) || null : undefined,
      }));
    }

    return NextResponse.json({ projects });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to load projects.' }, { status: 500 });
  }
}
