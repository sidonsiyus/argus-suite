import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { WorkspaceRole, WorkspaceUserProfile } from './types';
import { withTimeout } from './constants';

export interface WorkspaceAuthContext {
  configured: boolean;
  user: WorkspaceUserProfile | null;
  isAdmin: boolean;
  error?: string;
}

export function getServiceOrServerClient() {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return createAdminClient();
  }
  return createClient();
}

export async function getWorkspaceAuth(): Promise<WorkspaceAuthContext> {
  if (!isSupabaseConfigured()) {
    return { configured: false, user: null, isAdmin: false, error: 'Supabase is not configured.' };
  }

  try {
    const supabase = createClient();
    const authRes = await withTimeout(
      supabase.auth.getUser(),
      3000,
      { data: { user: null }, error: new Error('Auth timeout') } as any
    );
    const user = authRes?.data?.user;
    const error = authRes?.error;

    if (error || !user) {
      return { configured: true, user: null, isAdmin: false };
    }

    const db = getServiceOrServerClient();

    const [{ data: profile }, { data: roleRow }] = await Promise.all([
      db
        .from('profiles')
        .select('id, full_name, email, phone, role, is_suspended, created_at')
        .eq('id', user.id)
        .maybeSingle(),
      db
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .maybeSingle(),
    ]);

    const rawProfileRole = profile?.role || 'client';
    const isAdmin =
      !profile?.is_suspended &&
      (roleRow?.role === 'admin' || rawProfileRole === 'admin' || rawProfileRole === 'instructor');

    const resolvedRole: WorkspaceRole = isAdmin ? 'admin' : 'client';

    return {
      configured: true,
      isAdmin,
      user: {
        id: user.id,
        email: profile?.email || user.email || '',
        full_name:
          profile?.full_name ||
          (user.user_metadata?.full_name as string | undefined) ||
          user.email?.split('@')[0] ||
          'Client',
        phone: profile?.phone || (user.user_metadata?.phone as string | undefined) || null,
        role: resolvedRole,
        raw_profile_role: rawProfileRole,
        is_suspended: Boolean(profile?.is_suspended),
        email_verified: Boolean(user.email_confirmed_at),
        created_at: profile?.created_at || user.created_at,
      },
    };
  } catch (err: any) {
    return {
      configured: true,
      user: null,
      isAdmin: false,
      error: err?.message || 'Authentication check failed.',
    };
  }
}

export interface WorkspaceGateResult {
  ok: boolean;
  user?: WorkspaceUserProfile;
  isAdmin?: boolean;
  status?: number;
  error?: string;
}

export async function requireWorkspaceUser(): Promise<WorkspaceGateResult> {
  const ctx = await getWorkspaceAuth();
  if (!ctx.configured) {
    return { ok: false, status: 503, error: 'Database is not configured yet.' };
  }
  if (!ctx.user) {
    return { ok: false, status: 401, error: 'Authentication required. Please sign in.' };
  }
  if (ctx.user.is_suspended) {
    return { ok: false, status: 403, error: 'This account has been suspended by the administrator.' };
  }
  return { ok: true, user: ctx.user, isAdmin: ctx.isAdmin };
}

export async function requireWorkspaceAdmin(): Promise<WorkspaceGateResult> {
  const res = await requireWorkspaceUser();
  if (!res.ok) return res;
  if (!res.isAdmin) {
    return { ok: false, status: 403, error: 'Forbidden. Administrator access is required.' };
  }
  return { ok: true, user: res.user, isAdmin: true };
}

export async function writeWorkspaceAuditLog(params: {
  actorId?: string | null;
  actorRole: string;
  action: string;
  entityTable: string;
  entityId?: string | null;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  ipAddress?: string | null;
}) {
  try {
    const db = getServiceOrServerClient();
    await db.from('cw_audit_logs').insert({
      actor_id: params.actorId || null,
      actor_role: params.actorRole,
      action: params.action,
      entity_table: params.entityTable,
      entity_id: params.entityId || null,
      old_values: params.oldValues || null,
      new_values: params.newValues || null,
      ip_address: params.ipAddress || null,
    });
  } catch (err) {
    console.error('[CW AUDIT LOG ERROR]', err);
  }
}

export async function createWorkspaceNotification(params: {
  recipientUserId?: string | null;
  recipientRole: 'client' | 'admin';
  type: string;
  title: string;
  message: string;
  linkUrl?: string | null;
  projectId?: string | null;
  bookingId?: string | null;
}) {
  try {
    const db = getServiceOrServerClient();
    await db.from('cw_notifications').insert({
      recipient_user_id: params.recipientUserId || null,
      recipient_role: params.recipientRole,
      type: params.type,
      title: params.title,
      message: params.message,
      link_url: params.linkUrl || null,
      project_id: params.projectId || null,
      booking_id: params.bookingId || null,
    });
  } catch (err) {
    console.error('[CW NOTIFICATION ERROR]', err);
  }
}
