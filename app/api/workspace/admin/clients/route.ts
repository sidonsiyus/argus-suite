import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getServiceOrServerClient,
  requireWorkspaceAdmin,
  writeWorkspaceAuditLog,
} from '@/lib/workspace/auth';

export async function GET() {
  const auth = await requireWorkspaceAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const db = getServiceOrServerClient();
    const [{ data: profiles }, { data: roles }, { data: bookings }, { data: projects }] =
      await Promise.all([
        db.from('profiles').select('*').order('created_at', { ascending: false }),
        db.from('user_roles').select('*'),
        db.from('bookings').select('id, client_id, status, duration_minutes, estimated_usage'),
        db.from('projects').select('id, client_id, status'),
      ]);

    const roleMap = new Map((roles || []).map((r: any) => [r.user_id, r.role]));
    const bookingMap = new Map<string, any[]>();
    (bookings || []).forEach((b: any) => {
      const list = bookingMap.get(b.client_id) || [];
      list.push(b);
      bookingMap.set(b.client_id, list);
    });
    const projectMap = new Map<string, any[]>();
    (projects || []).forEach((p: any) => {
      const list = projectMap.get(p.client_id) || [];
      list.push(p);
      projectMap.set(p.client_id, list);
    });

    const clients = (profiles || []).map((p: any) => {
      const pBookings = bookingMap.get(p.id) || [];
      const pProjects = projectMap.get(p.id) || [];
      const workspaceRole =
        roleMap.get(p.id) === 'admin' || ['admin', 'instructor'].includes(p.role)
          ? 'admin'
          : 'client';
      return {
        id: p.id,
        full_name: p.full_name || 'Unnamed User',
        email: p.email || '',
        phone: p.phone || null,
        workspace_role: workspaceRole,
        profile_role: p.role,
        is_suspended: Boolean(p.is_suspended),
        created_at: p.created_at,
        total_bookings: pBookings.length,
        active_bookings: pBookings.filter((b) => b.status !== 'Cancelled' && b.status !== 'Completed').length,
        total_projects: pProjects.length,
        total_hours:
          Math.round(
            (pBookings
              .filter((b) => b.status !== 'Cancelled')
              .reduce((s, b) => s + Number(b.duration_minutes || 0), 0) /
              60) *
              10
          ) / 10,
      };
    });

    return NextResponse.json({ clients });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to load clients.' }, { status: 500 });
  }
}

const patchClientSchema = z.object({
  user_id: z.string().uuid(),
  is_suspended: z.boolean().optional(),
  workspace_role: z.enum(['client', 'admin']).optional(),
});

export async function PATCH(request: NextRequest) {
  const auth = await requireWorkspaceAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const parsed = patchClientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid client update.' }, { status: 400 });
    }

    const { user_id, is_suspended, workspace_role } = parsed.data;
    if (user_id === auth.user.id && (is_suspended === true || workspace_role === 'client')) {
      return NextResponse.json(
        { error: 'Administrators cannot suspend or demote their own active account.' },
        { status: 400 }
      );
    }

    const db = getServiceOrServerClient();

    if (is_suspended !== undefined) {
      const { error } = await db
        .from('profiles')
        .update({ is_suspended })
        .eq('id', user_id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (workspace_role !== undefined) {
      await db
        .from('user_roles')
        .upsert(
          { user_id, role: workspace_role, assigned_by: auth.user.id },
          { onConflict: 'user_id' }
        );
      await db
        .from('profiles')
        .update({ role: workspace_role })
        .eq('id', user_id);
    }

    await writeWorkspaceAuditLog({
      actorId: auth.user.id,
      actorRole: 'admin',
      action: 'CLIENT_ACCOUNT_UPDATED',
      entityTable: 'profiles',
      entityId: user_id,
      newValues: { is_suspended, workspace_role },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to update user.' }, { status: 500 });
  }
}
