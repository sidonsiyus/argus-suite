import { NextRequest, NextResponse } from 'next/server';
import { getServiceOrServerClient, requireWorkspaceUser } from '@/lib/workspace/auth';

export async function GET(request: NextRequest) {
  const auth = await requireWorkspaceUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('project_id');
    const activityType = searchParams.get('activity_type');
    const limit = Math.min(200, Math.max(10, parseInt(searchParams.get('limit') || '80', 10)));

    const db = getServiceOrServerClient();

    // For clients, restrict to projects owned by the client and is_client_visible = true
    let allowedProjectIds: string[] | null = null;
    if (!auth.isAdmin) {
      const { data: myProjects } = await db
        .from('projects')
        .select('id')
        .eq('client_id', auth.user.id);
      allowedProjectIds = (myProjects || []).map((p: any) => p.id);
      if (allowedProjectIds.length === 0) {
        return NextResponse.json({ logs: [] });
      }
    }

    let query = db
      .from('project_activity_logs')
      .select(`
        *,
        project:projects(id, project_code, title, client_id, category_id)
      `)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (allowedProjectIds) {
      query = query.in('project_id', allowedProjectIds).eq('is_client_visible', true);
    }
    if (projectId) query = query.eq('project_id', projectId);
    if (activityType && activityType !== 'ALL') query = query.eq('activity_type', activityType);

    const { data, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ logs: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to fetch history.' }, { status: 500 });
  }
}
