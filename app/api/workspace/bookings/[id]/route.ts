import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  createWorkspaceNotification,
  getServiceOrServerClient,
  requireWorkspaceUser,
  writeWorkspaceAuditLog,
} from '@/lib/workspace/auth';
import { getAvailabilitySettings } from '@/lib/workspace/availability';
import { istDateTimeToUtc, minutesToTime, timeToMinutes } from '@/lib/workspace/time';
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
    return NextResponse.json({ error: 'Invalid booking ID.' }, { status: 400 });
  }

  const db = getServiceOrServerClient();
  const { data: booking, error } = await db
    .from('bookings')
    .select(`
      *,
      category:work_categories(id, slug, name, color, icon),
      project:projects(id, project_code, title, status, description, client_visible_summary)
    `)
    .eq('id', id)
    .maybeSingle();

  if (error || !booking) {
    return NextResponse.json({ error: 'Booking not found.' }, { status: 404 });
  }

  if (!auth.isAdmin && booking.client_id !== auth.user.id) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  const [{ data: files }, { data: logs }, { data: notes }, { data: clientProfile }] = await Promise.all([
    db.from('project_files').select('*').eq('project_id', booking.project_id).order('created_at', { ascending: false }),
    db
      .from('project_activity_logs')
      .select('*')
      .eq('project_id', booking.project_id)
      .order('created_at', { ascending: false }),
    auth.isAdmin
      ? db.from('admin_notes').select('*').eq('project_id', booking.project_id).order('created_at', { ascending: false })
      : Promise.resolve({ data: [] }),
    auth.isAdmin
      ? db.from('profiles').select('id, full_name, email, phone').eq('id', booking.client_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const permittedLogs = auth.isAdmin ? logs || [] : (logs || []).filter((l: any) => l.is_client_visible);

  return NextResponse.json({
    booking: {
      ...booking,
      client: auth.isAdmin ? clientProfile : undefined,
    },
    files: files || [],
    activityLogs: permittedLogs,
    adminNotes: auth.isAdmin ? notes || [] : [],
  });
}

const patchBookingSchema = z.object({
  action: z.enum([
    'CLIENT_REQUEST_RESCHEDULE',
    'CLIENT_REQUEST_CANCELLATION',
    'ADMIN_RESCHEDULE',
    'ADMIN_UPDATE',
    'ADMIN_CANCEL',
    'ADMIN_RECONCILE',
    'ADMIN_APPROVE_RESCHEDULE',
  ]),
  booking_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  start_time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  duration_minutes: z.number().int().min(15).max(480).optional(),
  category_id: z.string().uuid().optional(),
  status: z
    .enum([
      'Pending',
      'Confirmed',
      'Scheduled',
      'In Progress',
      'Completed',
      'Cancelled',
      'Reschedule Requested',
      'Cancellation Requested',
    ])
    .optional(),
  estimated_usage: z.number().min(0).max(10000).optional(),
  actual_usage: z.number().min(0).max(10000).optional(),
  actual_duration_minutes: z.number().int().min(0).max(1440).optional(),
  reason: z.string().trim().max(1000).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireWorkspaceUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  if (!isValidUUID(id)) {
    return NextResponse.json({ error: 'Invalid booking ID.' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = patchBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid update payload.' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const db = getServiceOrServerClient();

    const { data: booking, error: fetchErr } = await db
      .from('bookings')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr || !booking) {
      return NextResponse.json({ error: 'Booking not found.' }, { status: 404 });
    }

    if (!auth.isAdmin && booking.client_id !== auth.user.id) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    // ── Client actions ──
    if (input.action === 'CLIENT_REQUEST_RESCHEDULE') {
      const settings = await getAvailabilitySettings();
      if (!settings.allow_client_reschedule) {
        return NextResponse.json({ error: 'Client rescheduling is currently disabled.' }, { status: 403 });
      }
      const hoursUntil = (new Date(booking.start_at).getTime() - Date.now()) / 3600000;
      if (hoursUntil < settings.reschedule_deadline_hours) {
        return NextResponse.json(
          { error: `Rescheduling requests must be submitted at least ${settings.reschedule_deadline_hours} hours before the session.` },
          { status: 400 }
        );
      }
      if (!input.booking_date || !input.start_time) {
        return NextResponse.json({ error: 'Requested date and start time are required.' }, { status: 400 });
      }
      const dur = booking.duration_minutes;
      const endT = minutesToTime(timeToMinutes(input.start_time) + dur);

      const { error: updErr } = await db
        .from('bookings')
        .update({
          status: 'Reschedule Requested',
          reschedule_requested_date: input.booking_date,
          reschedule_requested_start_time: input.start_time,
          reschedule_requested_end_time: endT,
          reschedule_reason: input.reason || 'Client requested reschedule',
        })
        .eq('id', id);

      if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

      await db.from('project_activity_logs').insert({
        project_id: booking.project_id,
        booking_id: booking.id,
        activity_type: 'RESCHEDULE_REQUESTED',
        title: 'Reschedule Requested',
        description: `Client requested to move ${booking.booking_code} to ${input.booking_date} at ${input.start_time} IST. Reason: ${input.reason || 'Not specified'}.`,
        actor_id: auth.user.id,
        actor_name: auth.user.full_name,
        actor_role: 'client',
        is_client_visible: true,
      });

      await createWorkspaceNotification({
        recipientRole: 'admin',
        type: 'RESCHEDULE_REQUESTED',
        title: `Reschedule Request: ${booking.booking_code}`,
        message: `${auth.user.full_name} requested to move ${booking.booking_code} to ${input.booking_date} at ${input.start_time} IST.`,
        linkUrl: '/workspace/admin/bookings',
        projectId: booking.project_id,
        bookingId: booking.id,
      });

      return NextResponse.json({ success: true });
    }

    if (input.action === 'CLIENT_REQUEST_CANCELLATION') {
      const settings = await getAvailabilitySettings();
      const hoursUntil = (new Date(booking.start_at).getTime() - Date.now()) / 3600000;
      if (hoursUntil < settings.cancellation_deadline_hours) {
        // Submit cancellation request for admin review instead of blocking silently
        await db
          .from('bookings')
          .update({
            status: 'Cancellation Requested',
            cancellation_reason: input.reason || 'Client requested cancellation inside deadline window',
          })
          .eq('id', id);

        await createWorkspaceNotification({
          recipientRole: 'admin',
          type: 'CANCELLATION_REQUESTED',
          title: `Cancellation Request: ${booking.booking_code}`,
          message: `${auth.user.full_name} requested cancellation for ${booking.booking_code} (inside ${settings.cancellation_deadline_hours}h window).`,
          linkUrl: '/workspace/admin/bookings',
          projectId: booking.project_id,
          bookingId: booking.id,
        });

        return NextResponse.json({
          success: true,
          mode: 'REQUESTED',
          message: 'Cancellation request sent to the administrator for review.',
        });
      }

      // Within policy deadline -> atomic cancellation releases slot & Claude capacity immediately
      const { error: cancelErr } = await db.rpc('cw_cancel_booking_atomic', {
        p_booking_id: id,
        p_actor_id: auth.user.id,
        p_reason: input.reason || 'Cancelled by client within policy window',
        p_is_admin: false,
      });

      if (cancelErr) return NextResponse.json({ error: cancelErr.message }, { status: 500 });

      await createWorkspaceNotification({
        recipientRole: 'admin',
        type: 'BOOKING_CANCELLED',
        title: `Booking Cancelled: ${booking.booking_code}`,
        message: `${auth.user.full_name} cancelled ${booking.booking_code}. Reserved capacity was released.`,
        linkUrl: '/workspace/admin/bookings',
        projectId: booking.project_id,
        bookingId: booking.id,
      });

      return NextResponse.json({ success: true, mode: 'CANCELLED' });
    }

    // ── Admin-only actions ──
    if (!auth.isAdmin) {
      return NextResponse.json({ error: 'Forbidden. Administrator privileges required.' }, { status: 403 });
    }

    if (input.action === 'ADMIN_CANCEL') {
      const { error: cancelErr } = await db.rpc('cw_cancel_booking_atomic', {
        p_booking_id: id,
        p_actor_id: auth.user.id,
        p_reason: input.reason || 'Cancelled by administrator',
        p_is_admin: true,
      });
      if (cancelErr) return NextResponse.json({ error: cancelErr.message }, { status: 500 });
      return NextResponse.json({ success: true });
    }

    if (input.action === 'ADMIN_RECONCILE') {
      if (input.actual_usage === undefined) {
        return NextResponse.json({ error: 'Actual Claude usage is required to reconcile.' }, { status: 400 });
      }
      const { error: recErr } = await db.rpc('cw_reconcile_booking_atomic', {
        p_booking_id: id,
        p_admin_id: auth.user.id,
        p_actual_usage: input.actual_usage,
        p_actual_duration_minutes: input.actual_duration_minutes ?? booking.duration_minutes,
        p_notes: input.notes || null,
      });
      if (recErr) return NextResponse.json({ error: recErr.message }, { status: 500 });
      return NextResponse.json({ success: true });
    }

    if (input.action === 'ADMIN_RESCHEDULE' || input.action === 'ADMIN_APPROVE_RESCHEDULE') {
      const targetDate =
        input.action === 'ADMIN_APPROVE_RESCHEDULE'
          ? input.booking_date || booking.reschedule_requested_date
          : input.booking_date || booking.booking_date;
      const targetStart =
        input.action === 'ADMIN_APPROVE_RESCHEDULE'
          ? input.start_time || (booking.reschedule_requested_start_time || '').slice(0, 5)
          : input.start_time || booking.start_time.slice(0, 5);
      const targetDur = input.duration_minutes || booking.duration_minutes;

      if (!targetDate || !targetStart) {
        return NextResponse.json({ error: 'Target date and start time are required.' }, { status: 400 });
      }

      const endStr = minutesToTime(timeToMinutes(targetStart) + targetDur);
      const startAt = istDateTimeToUtc(targetDate, targetStart).toISOString();
      const endAt = istDateTimeToUtc(targetDate, endStr).toISOString();

      // Check conflict against other active bookings
      const { data: conflicts } = await db
        .from('bookings')
        .select('id, booking_code')
        .neq('id', id)
        .neq('status', 'Cancelled')
        .lt('start_at', endAt)
        .gt('end_at', startAt);

      if (conflicts && conflicts.length > 0) {
        return NextResponse.json(
          { error: `Conflict with existing booking ${conflicts[0].booking_code}.` },
          { status: 409 }
        );
      }

      const { error: resErr } = await db
        .from('bookings')
        .update({
          booking_date: targetDate,
          start_time: targetStart,
          end_time: endStr,
          start_at: startAt,
          end_at: endAt,
          duration_minutes: targetDur,
          status: input.status || 'Confirmed',
          reschedule_requested_date: null,
          reschedule_requested_start_time: null,
          reschedule_requested_end_time: null,
        })
        .eq('id', id);

      if (resErr) return NextResponse.json({ error: resErr.message }, { status: 500 });

      await db.from('project_activity_logs').insert({
        project_id: booking.project_id,
        booking_id: booking.id,
        activity_type: 'BOOKING_RESCHEDULED',
        title: 'Booking Rescheduled',
        description: `Booking ${booking.booking_code} rescheduled to ${targetDate} (${targetStart} – ${endStr} IST).`,
        actor_id: auth.user.id,
        actor_name: auth.user.full_name,
        actor_role: 'admin',
        is_client_visible: true,
      });

      await createWorkspaceNotification({
        recipientUserId: booking.client_id,
        recipientRole: 'client',
        type: 'BOOKING_RESCHEDULED',
        title: `Booking ${booking.booking_code} Rescheduled`,
        message: `Your session has been rescheduled to ${targetDate} (${targetStart} – ${endStr} IST).`,
        linkUrl: '/workspace/portal/bookings',
        projectId: booking.project_id,
        bookingId: booking.id,
      });

      await writeWorkspaceAuditLog({
        actorId: auth.user.id,
        actorRole: 'admin',
        action: 'BOOKING_RESCHEDULED',
        entityTable: 'bookings',
        entityId: booking.id,
        oldValues: { date: booking.booking_date, start: booking.start_time, duration: booking.duration_minutes },
        newValues: { date: targetDate, start: targetStart, duration: targetDur },
      });

      return NextResponse.json({ success: true });
    }

    // ADMIN_UPDATE: update status, category, duration, or estimated_usage allocation
    const updates: Record<string, any> = {};
    if (input.status) updates.status = input.status;
    if (input.category_id) updates.category_id = input.category_id;
    if (input.duration_minutes) {
      updates.duration_minutes = input.duration_minutes;
      const startStr = booking.start_time.slice(0, 5);
      const endStr = minutesToTime(timeToMinutes(startStr) + input.duration_minutes);
      updates.end_time = endStr;
      updates.end_at = istDateTimeToUtc(booking.booking_date, endStr).toISOString();
    }

    if (input.estimated_usage !== undefined && input.estimated_usage !== Number(booking.estimated_usage)) {
      const prevEst = Number(booking.estimated_usage);
      updates.estimated_usage = input.estimated_usage;

      // Update active reservation & append immutable usage ledger transaction
      const { data: activeRes } = await db
        .from('claude_usage_reservations')
        .select('*')
        .eq('booking_id', id)
        .eq('status', 'ACTIVE')
        .maybeSingle();

      if (activeRes) {
        const { data: allActive } = await db
          .from('claude_usage_reservations')
          .select('reserved_units')
          .eq('status', 'ACTIVE');
        const prevTotalReserved = (allActive || []).reduce((s: number, r: any) => s + Number(r.reserved_units || 0), 0);
        const delta = input.estimated_usage - Number(activeRes.reserved_units);

        await db
          .from('claude_usage_reservations')
          .update({ reserved_units: input.estimated_usage })
          .eq('id', activeRes.id);

        await db.from('claude_usage_transactions').insert({
          booking_id: booking.id,
          project_id: booking.project_id,
          transaction_type: 'RESERVATION_ADJUSTED',
          metric_affected: 'RESERVED',
          previous_value: prevTotalReserved,
          new_value: Math.max(0, prevTotalReserved + delta),
          amount_changed: delta,
          reason: input.reason || `Administrator modified usage allocation for ${booking.booking_code} (${prevEst} -> ${input.estimated_usage})`,
          admin_id: auth.user.id,
          admin_name: auth.user.full_name,
        });
      }
    }

    if (Object.keys(updates).length > 0) {
      const { error: uErr } = await db.from('bookings').update(updates).eq('id', id);
      if (uErr) return NextResponse.json({ error: uErr.message }, { status: 500 });
    }

    await db.from('project_activity_logs').insert({
      project_id: booking.project_id,
      booking_id: booking.id,
      activity_type: 'BOOKING_UPDATED',
      title: 'Booking Updated',
      description: input.notes || `Administrator updated booking ${booking.booking_code}${input.status ? ` (status: ${input.status})` : ''}.`,
      actor_id: auth.user.id,
      actor_name: auth.user.full_name,
      actor_role: 'admin',
      is_client_visible: true,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to update booking.' }, { status: 500 });
  }
}
