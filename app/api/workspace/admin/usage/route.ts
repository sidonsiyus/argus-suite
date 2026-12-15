import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  createWorkspaceNotification,
  getServiceOrServerClient,
  requireWorkspaceAdmin,
  writeWorkspaceAuditLog,
} from '@/lib/workspace/auth';
import { computeUsageStatusLevel, getCapacitySummary } from '@/lib/workspace/usage';
import { addDaysToDateStr, getNowIST } from '@/lib/workspace/time';

export async function GET() {
  const auth = await requireWorkspaceAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const db = getServiceOrServerClient();
    const nowIST = getNowIST();
    const weekStart = addDaysToDateStr(nowIST.dateStr, -6);
    const monthStart = `${nowIST.dateStr.slice(0, 7)}-01`;

    const [capacity, { data: transactions }, { data: reservations }, { data: settingsRow }] =
      await Promise.all([
        getCapacitySummary(),
        db
          .from('claude_usage_transactions')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(150),
        db
          .from('claude_usage_reservations')
          .select(`
            *,
            booking:bookings(id, booking_code, booking_date, start_time, end_time, status),
            project:projects(id, project_code, title)
          `)
          .eq('status', 'ACTIVE')
          .order('created_at', { ascending: false }),
        db.from('claude_usage_settings').select('*').eq('id', 'default').maybeSingle(),
      ]);

    const txList = transactions || [];

    const sumActualSince = (fromDate: string) =>
      Math.round(
        txList
          .filter(
            (t: any) =>
              t.metric_affected === 'ACTUAL' &&
              (t.created_at || '').slice(0, 10) >= fromDate &&
              ['MANUAL_ADD', 'RECONCILE', 'OVERRIDE'].includes(t.transaction_type)
          )
          .reduce((s: number, t: any) => s + Number(t.amount_changed || 0), 0) * 10
      ) / 10;

    return NextResponse.json({
      capacity,
      settings: settingsRow,
      periods: {
        dailyUsage: sumActualSince(nowIST.dateStr),
        weeklyUsage: sumActualSince(weekStart),
        monthlyUsage: sumActualSince(monthStart),
      },
      activeReservations: reservations || [],
      transactions: txList,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to load usage data.' }, { status: 500 });
  }
}

const adjustUsageSchema = z.object({
  action: z.enum([
    'MANUAL_ADD',
    'MANUAL_DEDUCT',
    'SET_ACTUAL',
    'SET_CAPACITY',
    'UPDATE_CONFIG',
    'PERIOD_RESET',
  ]),
  amount: z.number().min(0).max(1000000).optional(),
  reason: z.string().trim().min(2, 'Please provide a reason for this adjustment.').max(1000).optional(),
  unit_label: z.string().trim().min(1).max(40).optional(),
  default_allocation_per_hour: z.number().min(0).max(1000).optional(),
  approaching_threshold_pct: z.number().int().min(1).max(99).optional(),
  low_threshold_pct: z.number().int().min(1).max(100).optional(),
  reset_period: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM']).optional(),
  reset_at: z.string().optional(),
  notes: z.string().trim().max(2000).optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requireWorkspaceAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const parsed = adjustUsageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid usage adjustment.' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const db = getServiceOrServerClient();

    const [{ data: current }, { data: activeReservations }] = await Promise.all([
      db.from('claude_usage_settings').select('*').eq('id', 'default').single(),
      db.from('claude_usage_reservations').select('reserved_units').eq('status', 'ACTIVE'),
    ]);

    const prevTotal = Number(current.total_capacity || 0);
    const prevActual = Number(current.actual_consumed || 0);
    const reservedTotal = (activeReservations || []).reduce(
      (s: number, r: any) => s + Number(r.reserved_units || 0),
      0
    );

    if (input.action === 'MANUAL_ADD') {
      const amt = Number(input.amount || 0);
      const nextActual = Math.round((prevActual + amt) * 100) / 100;
      await db
        .from('claude_usage_settings')
        .update({ actual_consumed: nextActual, updated_by: auth.user.id })
        .eq('id', 'default');

      await db.from('claude_usage_transactions').insert({
        transaction_type: 'MANUAL_ADD',
        metric_affected: 'ACTUAL',
        previous_value: prevActual,
        new_value: nextActual,
        amount_changed: amt,
        reason: input.reason || 'Manual usage added by administrator',
        admin_id: auth.user.id,
        admin_name: auth.user.full_name,
      });

      const statusCheck = computeUsageStatusLevel(
        prevTotal,
        nextActual,
        reservedTotal,
        current.approaching_threshold_pct,
        current.low_threshold_pct
      );
      if (statusCheck.status === 'LOW' || statusCheck.status === 'EXHAUSTED') {
        await createWorkspaceNotification({
          recipientRole: 'admin',
          type: 'LOW_CAPACITY',
          title: `Claude Capacity ${statusCheck.status === 'EXHAUSTED' ? 'Exhausted' : 'Low'}`,
          message: `Available capacity is ${statusCheck.available} ${current.unit_label} (${statusCheck.usedPct}% committed).`,
          linkUrl: '/workspace/admin/usage',
        });
      }
    } else if (input.action === 'MANUAL_DEDUCT') {
      const amt = Number(input.amount || 0);
      const nextActual = Math.max(0, Math.round((prevActual - amt) * 100) / 100);
      await db
        .from('claude_usage_settings')
        .update({ actual_consumed: nextActual, updated_by: auth.user.id })
        .eq('id', 'default');

      await db.from('claude_usage_transactions').insert({
        transaction_type: 'MANUAL_DEDUCT',
        metric_affected: 'ACTUAL',
        previous_value: prevActual,
        new_value: nextActual,
        amount_changed: nextActual - prevActual,
        reason: input.reason || 'Manual usage deduction by administrator',
        admin_id: auth.user.id,
        admin_name: auth.user.full_name,
      });
    } else if (input.action === 'SET_ACTUAL') {
      const nextActual = Math.max(0, Number(input.amount || 0));
      await db
        .from('claude_usage_settings')
        .update({ actual_consumed: nextActual, updated_by: auth.user.id })
        .eq('id', 'default');

      await db.from('claude_usage_transactions').insert({
        transaction_type: 'OVERRIDE',
        metric_affected: 'ACTUAL',
        previous_value: prevActual,
        new_value: nextActual,
        amount_changed: nextActual - prevActual,
        reason: input.reason || 'Administrator set actual consumption directly',
        admin_id: auth.user.id,
        admin_name: auth.user.full_name,
      });
    } else if (input.action === 'SET_CAPACITY') {
      const nextTotal = Math.max(0, Number(input.amount || 0));
      await db
        .from('claude_usage_settings')
        .update({ total_capacity: nextTotal, updated_by: auth.user.id })
        .eq('id', 'default');

      await db.from('claude_usage_transactions').insert({
        transaction_type: 'CAPACITY_CHANGE',
        metric_affected: 'TOTAL_CAPACITY',
        previous_value: prevTotal,
        new_value: nextTotal,
        amount_changed: nextTotal - prevTotal,
        reason: input.reason || 'Total Claude capacity updated by administrator',
        admin_id: auth.user.id,
        admin_name: auth.user.full_name,
      });
    } else if (input.action === 'PERIOD_RESET') {
      const nowIso = new Date().toISOString();
      const nextResetAt = input.reset_at || new Date(Date.now() + 30 * 86400 * 1000).toISOString();
      await db
        .from('claude_usage_settings')
        .update({
          actual_consumed: 0,
          last_reset_at: nowIso,
          reset_at: nextResetAt,
          updated_by: auth.user.id,
        })
        .eq('id', 'default');

      await db.from('claude_usage_transactions').insert({
        transaction_type: 'PERIOD_RESET',
        metric_affected: 'ACTUAL',
        previous_value: prevActual,
        new_value: 0,
        amount_changed: -prevActual,
        reason: input.reason || 'Billing/quota cycle reset by administrator',
        admin_id: auth.user.id,
        admin_name: auth.user.full_name,
      });
    } else if (input.action === 'UPDATE_CONFIG') {
      const cfgUpdates: Record<string, any> = { updated_by: auth.user.id };
      if (input.unit_label) cfgUpdates.unit_label = input.unit_label;
      if (input.default_allocation_per_hour !== undefined) {
        cfgUpdates.default_allocation_per_hour = input.default_allocation_per_hour;
      }
      if (input.approaching_threshold_pct !== undefined) {
        cfgUpdates.approaching_threshold_pct = input.approaching_threshold_pct;
      }
      if (input.low_threshold_pct !== undefined) {
        cfgUpdates.low_threshold_pct = input.low_threshold_pct;
      }
      if (input.reset_period) cfgUpdates.reset_period = input.reset_period;
      if (input.reset_at) cfgUpdates.reset_at = input.reset_at;
      if (input.notes !== undefined) cfgUpdates.notes = input.notes;

      await db.from('claude_usage_settings').update(cfgUpdates).eq('id', 'default');
    }

    await writeWorkspaceAuditLog({
      actorId: auth.user.id,
      actorRole: 'admin',
      action: `USAGE_${input.action}`,
      entityTable: 'claude_usage_settings',
      newValues: input as any,
    });

    const capacity = await getCapacitySummary();
    return NextResponse.json({ success: true, capacity });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Usage update failed.' }, { status: 500 });
  }
}
