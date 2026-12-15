import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  createWorkspaceNotification,
  getServiceOrServerClient,
  getWorkspaceAuth,
  requireWorkspaceUser,
  writeWorkspaceAuditLog,
} from '@/lib/workspace/auth';
import { checkTrackingRateLimitPersistent, getClientIp } from '@/lib/security/rate-limit';

export async function GET() {
  const ctx = await getWorkspaceAuth();
  if (!ctx.configured) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }
  if (!ctx.user) {
    return NextResponse.json({ user: null, isAdmin: false }, { status: 200 });
  }
  return NextResponse.json({ user: ctx.user, isAdmin: ctx.isAdmin });
}

const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120),
  phone: z.string().trim().max(25).optional().nullable(),
});

export async function PATCH(request: NextRequest) {
  const auth = await requireWorkspaceUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid profile input.' },
        { status: 400 }
      );
    }

    const db = getServiceOrServerClient();
    const { error } = await db
      .from('profiles')
      .update({
        full_name: parsed.data.full_name,
        phone: parsed.data.phone || null,
      })
      .eq('id', auth.user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await writeWorkspaceAuditLog({
      actorId: auth.user.id,
      actorRole: auth.user.role,
      action: 'PROFILE_UPDATED',
      entityTable: 'profiles',
      entityId: auth.user.id,
      newValues: parsed.data,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to update profile.' }, { status: 500 });
  }
}

const registerNotifySchema = z.object({
  userId: z.string().uuid().optional(),
  fullName: z.string().trim().min(1).max(120),
  email: z.string().email(),
});

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rl = await checkTrackingRateLimitPersistent(`cw-reg:${ip}`, false);
  if (!rl.success) {
    return NextResponse.json({ error: rl.error || 'Too many requests.' }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = registerNotifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
    }

    await createWorkspaceNotification({
      recipientRole: 'admin',
      type: 'NEW_CLIENT',
      title: 'New Client Registered',
      message: `${parsed.data.fullName} (${parsed.data.email}) created a Claude Workspace account.`,
      linkUrl: '/workspace/admin/clients',
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
