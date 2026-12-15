import { NextRequest, NextResponse } from 'next/server';
import { getServiceOrServerClient, requireWorkspaceUser } from '@/lib/workspace/auth';
import { isValidUUID } from '@/lib/utils/validation';

export async function GET() {
  const auth = await requireWorkspaceUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = getServiceOrServerClient();
  let query = db
    .from('cw_notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);

  if (auth.isAdmin) {
    query = query.eq('recipient_role', 'admin');
  } else {
    query = query.eq('recipient_role', 'client').eq('recipient_user_id', auth.user.id);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const notifications = data || [];
  const unreadCount = notifications.filter((n: any) => !n.is_read).length;

  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireWorkspaceUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const { id, markAllRead } = body;
    const db = getServiceOrServerClient();

    if (markAllRead) {
      let query = db
        .from('cw_notifications')
        .update({ is_read: true })
        .eq('is_read', false);

      if (auth.isAdmin) {
        query = query.eq('recipient_role', 'admin');
      } else {
        query = query.eq('recipient_role', 'client').eq('recipient_user_id', auth.user.id);
      }

      const { error } = await query;
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true });
    }

    if (id && isValidUUID(id)) {
      let query = db.from('cw_notifications').update({ is_read: true }).eq('id', id);
      if (auth.isAdmin) {
        query = query.eq('recipient_role', 'admin');
      } else {
        query = query.eq('recipient_role', 'client').eq('recipient_user_id', auth.user.id);
      }

      const { error } = await query;
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Provide id or markAllRead: true.' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to update notifications.' }, { status: 500 });
  }
}
