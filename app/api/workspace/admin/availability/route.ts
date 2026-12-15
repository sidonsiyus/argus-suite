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

  const db = getServiceOrServerClient();
  const [{ data: settings }, { data: overrides }, { data: blockedPeriods }] = await Promise.all([
    db.from('availability_settings').select('*').eq('id', 'default').maybeSingle(),
    db.from('availability_slots').select('*').order('slot_date', { ascending: true }),
    db.from('blocked_periods').select('*').order('start_date', { ascending: true }),
  ]);

  return NextResponse.json({
    settings,
    overrides: overrides || [],
    blockedPeriods: blockedPeriods || [],
  });
}

const settingsSchema = z.object({
  portal_name: z.string().trim().min(2).max(120).optional(),
  logo_url: z.string().trim().max(500).optional().nullable(),
  timezone: z.string().trim().min(2).max(60).optional(),
  contact_email: z.string().trim().max(120).optional().nullable(),
  contact_phone: z.string().trim().max(30).optional().nullable(),
  contact_notes: z.string().trim().max(500).optional().nullable(),
  working_hours: z.record(z.any()).optional(),
  allowed_durations: z.array(z.number().int().min(15).max(480)).optional(),
  default_duration_minutes: z.number().int().min(15).max(480).optional(),
  allow_custom_duration: z.boolean().optional(),
  slot_interval_minutes: z.number().int().min(15).max(120).optional(),
  max_bookings_per_day: z.number().int().min(1).max(30).optional(),
  min_advance_hours: z.number().int().min(0).max(168).optional(),
  cancellation_deadline_hours: z.number().int().min(0).max(168).optional(),
  allow_client_reschedule: z.boolean().optional(),
  reschedule_deadline_hours: z.number().int().min(0).max(168).optional(),
  cancellation_policy: z.string().trim().max(1000).optional(),
  rescheduling_policy: z.string().trim().max(1000).optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requireWorkspaceAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid settings.' },
        { status: 400 }
      );
    }

    const db = getServiceOrServerClient();
    const { error } = await db
      .from('availability_settings')
      .update({
        ...parsed.data,
        updated_by: auth.user.id,
      })
      .eq('id', 'default');

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await writeWorkspaceAuditLog({
      actorId: auth.user.id,
      actorRole: 'admin',
      action: 'AVAILABILITY_SETTINGS_UPDATED',
      entityTable: 'availability_settings',
      newValues: parsed.data as any,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to save settings.' }, { status: 500 });
  }
}

const overrideSchema = z.object({
  action: z.enum(['UPSERT', 'DELETE']),
  slot_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  is_available: z.boolean().optional().default(true),
  start_time: z.string().optional().nullable(),
  end_time: z.string().optional().nullable(),
  break_periods: z.array(z.object({ start: z.string(), end: z.string(), label: z.string().optional() })).optional(),
  max_bookings_override: z.number().int().min(1).max(30).optional().nullable(),
  note: z.string().trim().max(300).optional().nullable(),
});

export async function PUT(request: NextRequest) {
  const auth = await requireWorkspaceAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const parsed = overrideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid date override payload.' }, { status: 400 });
    }

    const db = getServiceOrServerClient();
    if (parsed.data.action === 'DELETE') {
      await db.from('availability_slots').delete().eq('slot_date', parsed.data.slot_date);
      return NextResponse.json({ success: true });
    }

    const { error } = await db
      .from('availability_slots')
      .upsert(
        {
          slot_date: parsed.data.slot_date,
          is_available: parsed.data.is_available,
          start_time: parsed.data.start_time || null,
          end_time: parsed.data.end_time || null,
          break_periods: parsed.data.break_periods || [],
          max_bookings_override: parsed.data.max_bookings_override ?? null,
          note: parsed.data.note || null,
          created_by: auth.user.id,
        },
        { onConflict: 'slot_date' }
      );

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to update date override.' }, { status: 500 });
  }
}

const blockedSchema = z.object({
  action: z.enum(['CREATE', 'DELETE']),
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(120).optional(),
  block_type: z.enum(['HOLIDAY', 'BREAK', 'BLOCKED', 'MAINTENANCE']).optional().default('BLOCKED'),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  all_day: z.boolean().optional().default(true),
  start_time: z.string().optional().nullable(),
  end_time: z.string().optional().nullable(),
  reason: z.string().trim().max(500).optional().nullable(),
});

export async function PATCH(request: NextRequest) {
  const auth = await requireWorkspaceAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const parsed = blockedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid blocked period payload.' }, { status: 400 });
    }

    const db = getServiceOrServerClient();
    if (parsed.data.action === 'DELETE') {
      if (!parsed.data.id) return NextResponse.json({ error: 'Block id required.' }, { status: 400 });
      await db.from('blocked_periods').delete().eq('id', parsed.data.id);
      return NextResponse.json({ success: true });
    }

    if (!parsed.data.title || !parsed.data.start_date || !parsed.data.end_date) {
      return NextResponse.json({ error: 'Title, start date, and end date are required.' }, { status: 400 });
    }

    const { error } = await db.from('blocked_periods').insert({
      title: parsed.data.title,
      block_type: parsed.data.block_type,
      start_date: parsed.data.start_date,
      end_date: parsed.data.end_date,
      all_day: parsed.data.all_day,
      start_time: parsed.data.all_day ? null : parsed.data.start_time || null,
      end_time: parsed.data.all_day ? null : parsed.data.end_time || null,
      reason: parsed.data.reason || null,
      created_by: auth.user.id,
    });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to manage blocked period.' }, { status: 500 });
  }
}
