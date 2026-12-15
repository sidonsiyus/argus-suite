import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  createWorkspaceNotification,
  getServiceOrServerClient,
  requireWorkspaceAdmin,
  requireWorkspaceUser,
  writeWorkspaceAuditLog,
} from '@/lib/workspace/auth';
import { isValidUUID } from '@/lib/utils/validation';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireWorkspaceUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  if (!isValidUUID(id)) {
    return NextResponse.json({ error: 'Invalid project ID.' }, { status: 400 });
  }

  const db = getServiceOrServerClient();
  const { data: project, error } = await db
    .from('projects')
    .select(`
      *,
      category:work_categories(id, slug, name, color, icon)
    `)
    .eq('id', id)
    .maybeSingle();

  if (error || !project) {
    return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  }

  if (!auth.isAdmin && project.client_id !== auth.user.id) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  const [{ data: bookings }, { data: files }, { data: logs }, { data: adminNotes }, { data: clientProfile }] =
    await Promise.all([
      db
        .from('bookings')
        .select('*')
        .eq('project_id', id)
        .order('booking_date', { ascending: false }),
      db
        .from('project_files')
        .select('*')
        .eq('project_id', id)
        .order('created_at', { ascending: false }),
      db
        .from('project_activity_logs')
        .select('*')
        .eq('project_id', id)
        .order('created_at', { ascending: false }),
      auth.isAdmin
        ? db.from('admin_notes').select('*').eq('project_id', id).order('created_at', { ascending: false })
        : Promise.resolve({ data: [] }),
      auth.isAdmin
        ? db.from('profiles').select('id, full_name, email, phone').eq('id', project.client_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  // Clients NEVER receive private admin notes or internal non-visible logs
  const visibleLogs = auth.isAdmin ? logs || [] : (logs || []).filter((l: any) => l.is_client_visible);

  return NextResponse.json({
    project: {
      ...project,
      client: auth.isAdmin ? clientProfile : undefined,
    },
    bookings: bookings || [],
    files: files || [],
    activityLogs: visibleLogs,
    adminNotes: auth.isAdmin ? adminNotes || [] : [],
  });
}

const adminProjectPatchSchema = z.object({
  status: z
    .enum([
      'Requested',
      'Confirmed',
      'Scheduled',
      'In Progress',
      'Awaiting Client Information',
      'Under Review',
      'Completed',
      'Cancelled',
    ])
    .optional(),
  client_visible_summary: z.string().trim().max(3000).optional().nullable(),
  actual_duration_minutes: z.number().int().min(0).max(50000).optional(),
  actual_usage: z.number().min(0).max(100000).optional(),
  private_note: z.string().trim().max(3000).optional(),
  activity_entry: z
    .object({
      activity_type: z.string().trim().min(2).max(60),
      title: z.string().trim().min(2).max(140),
      description: z.string().trim().min(2).max(2000),
      is_client_visible: z.boolean().default(true),
    })
    .optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireWorkspaceAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  if (!isValidUUID(id)) {
    return NextResponse.json({ error: 'Invalid project ID.' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = adminProjectPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid project update.' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const db = getServiceOrServerClient();

    const { data: project, error: fetchErr } = await db
      .from('projects')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr || !project) {
      return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
    }

    const updates: Record<string, any> = {};
    if (input.status) updates.status = input.status;
    if (input.client_visible_summary !== undefined) {
      updates.client_visible_summary = input.client_visible_summary;
    }
    if (input.actual_duration_minutes !== undefined) {
      updates.actual_duration_minutes = input.actual_duration_minutes;
    }
    if (input.actual_usage !== undefined) {
      updates.actual_usage = input.actual_usage;
    }

    if (Object.keys(updates).length > 0) {
      const { error: uErr } = await db.from('projects').update(updates).eq('id', id);
      if (uErr) return NextResponse.json({ error: uErr.message }, { status: 500 });
    }

    if (input.status && input.status !== project.status) {
      await db.from('project_activity_logs').insert({
        project_id: id,
        activity_type: input.status === 'Completed' ? 'PROJECT_COMPLETED' : 'STATUS_UPDATED',
        title: `Project Status: ${input.status}`,
        description:
          input.status === 'Awaiting Client Information'
            ? 'Additional information or reference material requested from client.'
            : `Project ${project.project_code} transitioned from ${project.status} to ${input.status}.`,
        actor_id: auth.user.id,
        actor_name: auth.user.full_name,
        actor_role: 'admin',
        is_client_visible: true,
      });

      await createWorkspaceNotification({
        recipientUserId: project.client_id,
        recipientRole: 'client',
        type:
          input.status === 'Awaiting Client Information'
            ? 'INFO_REQUESTED'
            : 'PROJECT_STATUS_CHANGED',
        title: `${project.project_code}: ${input.status}`,
        message:
          input.status === 'Awaiting Client Information'
            ? `Additional information was requested for "${project.title}".`
            : `Your project "${project.title}" status is now ${input.status}.`,
        linkUrl: '/workspace/portal/projects',
        projectId: id,
      });
    }

    if (input.private_note && input.private_note.trim()) {
      await db.from('admin_notes').insert({
        project_id: id,
        author_id: auth.user.id,
        content: input.private_note.trim(),
      });
    }

    if (input.activity_entry) {
      await db.from('project_activity_logs').insert({
        project_id: id,
        activity_type: input.activity_entry.activity_type,
        title: input.activity_entry.title,
        description: input.activity_entry.description,
        actor_id: auth.user.id,
        actor_name: auth.user.full_name,
        actor_role: 'admin',
        is_client_visible: input.activity_entry.is_client_visible,
      });
    }

    await writeWorkspaceAuditLog({
      actorId: auth.user.id,
      actorRole: 'admin',
      action: 'PROJECT_UPDATED',
      entityTable: 'projects',
      entityId: id,
      oldValues: { status: project.status },
      newValues: updates,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to update project.' }, { status: 500 });
  }
}
