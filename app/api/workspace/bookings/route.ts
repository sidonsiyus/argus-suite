import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getServiceOrServerClient,
  requireWorkspaceUser,
} from '@/lib/workspace/auth';
import { checkTrackingRateLimitPersistent, getClientIp } from '@/lib/security/rate-limit';
import { minutesToTime, timeToMinutes } from '@/lib/workspace/time';
import { calculateEstimatedUsage, getCapacitySummary } from '@/lib/workspace/usage';
import { getWorkCategories } from '@/lib/workspace/availability';

const createBookingSchema = z.object({
  category_id: z.string().uuid('Please select a valid work category.'),
  project_id: z.string().uuid().optional().nullable(),
  project_title: z.string().trim().max(160).optional().default(''),
  project_description: z.string().trim().max(4000).optional().default(''),
  booking_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid booking date (YYYY-MM-DD).'),
  start_time: z.string().regex(/^\d{2}:\d{2}$/, 'Invalid start time (HH:MM).'),
  duration_minutes: z.number().int().min(15).max(480),
  estimated_usage: z.number().min(0).max(10000).optional(),
  requirements_summary: z.string().trim().max(2000).optional().nullable(),
  client_notes: z.string().trim().max(2000).optional().nullable(),
  client_id: z.string().uuid().optional().nullable(), // admin manual booking only
  admin_override: z.boolean().optional().default(false),
});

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
    const date = searchParams.get('date');
    const projectCode = searchParams.get('project_code');

    const db = getServiceOrServerClient();
    let query = db
      .from('bookings')
      .select(`
        *,
        category:work_categories(id, slug, name, color, icon),
        project:projects(id, project_code, title, status, description)
      `)
      .order('booking_date', { ascending: false })
      .order('start_time', { ascending: false });

    if (!auth.isAdmin) {
      query = query.eq('client_id', auth.user.id);
    } else if (clientId) {
      query = query.eq('client_id', clientId);
    }

    if (status && status !== 'ALL') query = query.eq('status', status);
    if (categoryId && categoryId !== 'ALL') query = query.eq('category_id', categoryId);
    if (date) query = query.eq('booking_date', date);

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    let bookings = data || [];
    if (projectCode) {
      const needle = projectCode.trim().toLowerCase();
      bookings = bookings.filter(
        (b: any) =>
          b.project?.project_code?.toLowerCase().includes(needle) ||
          b.booking_code?.toLowerCase().includes(needle) ||
          b.project?.title?.toLowerCase().includes(needle)
      );
    }

    // Attach client profiles only for admins
    if (auth.isAdmin && bookings.length > 0) {
      const clientIds = Array.from(new Set(bookings.map((b: any) => b.client_id)));
      const { data: profiles } = await db
        .from('profiles')
        .select('id, full_name, email, phone')
        .in('id', clientIds);
      const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));
      bookings = bookings.map((b: any) => ({
        ...b,
        client: profileMap.get(b.client_id) || null,
      }));
    }

    return NextResponse.json({ bookings });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to load bookings.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rl = await checkTrackingRateLimitPersistent(`cw-book:${ip}`, false);
  if (!rl.success) {
    return NextResponse.json({ error: rl.error || 'Rate limit exceeded.' }, { status: 429 });
  }

  const auth = await requireWorkspaceUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid booking details.' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const isAdminOverride = auth.isAdmin && Boolean(input.admin_override);
    const targetClientId = auth.isAdmin && input.client_id ? input.client_id : auth.user.id;

    if (!auth.isAdmin && !auth.user.email_verified) {
      return NextResponse.json(
        { error: 'Please verify your email address before confirming a booking.' },
        { status: 403 }
      );
    }

    if (!input.project_id && input.project_title.trim().length < 3) {
      return NextResponse.json(
        { error: 'Please enter a project title (at least 3 characters) or select an existing project.' },
        { status: 400 }
      );
    }

    const startMin = timeToMinutes(input.start_time);
    const endMin = startMin + input.duration_minutes;
    if (endMin > 24 * 60 - 1) {
      return NextResponse.json(
        { error: 'Session end time cannot cross midnight IST.' },
        { status: 400 }
      );
    }
    const endTime = minutesToTime(endMin);

    // Server-side usage estimation (never let unprivileged users under-report usage to 0)
    const [categories, capacity] = await Promise.all([
      getWorkCategories(auth.isAdmin),
      getCapacitySummary(),
    ]);
    const category = categories.find((c) => c.id === input.category_id);
    if (!category) {
      return NextResponse.json(
        { error: 'Selected work category is invalid or inactive.' },
        { status: 400 }
      );
    }

    const computedUsage = calculateEstimatedUsage(
      input.duration_minutes,
      Number(category.default_estimated_usage || 10),
      capacity.default_allocation_per_hour
    );
    const estimatedUsage =
      auth.isAdmin && input.estimated_usage !== undefined ? input.estimated_usage : computedUsage;

    const db = getServiceOrServerClient();
    const { data: rpcResult, error: rpcErr } = await db.rpc('cw_create_booking_atomic', {
      p_client_id: targetClientId,
      p_category_id: input.category_id,
      p_project_id: input.project_id || null,
      p_project_title: input.project_title,
      p_project_description: input.project_description,
      p_booking_date: input.booking_date,
      p_start_time: input.start_time,
      p_end_time: endTime,
      p_duration_minutes: input.duration_minutes,
      p_estimated_usage: estimatedUsage,
      p_requirements_summary: input.requirements_summary || null,
      p_client_notes: input.client_notes || null,
      p_is_admin_override: isAdminOverride,
      p_actor_id: auth.user.id,
    });

    if (rpcErr) {
      const msg = rpcErr.message || 'Booking failed.';
      const status = msg.includes('SLOT_CONFLICT')
        ? 409
        : msg.includes('INSUFFICIENT_CAPACITY') || msg.includes('Email verification') || msg.includes('outside') || msg.includes('blocked') || msg.includes('advance')
        ? 400
        : 500;
      return NextResponse.json({ error: msg }, { status });
    }

    return NextResponse.json({
      success: true,
      booking_id: rpcResult.booking_id,
      booking_code: rpcResult.booking_code,
      project_id: rpcResult.project_id,
      project_code: rpcResult.project_code,
      estimated_usage: estimatedUsage,
      remaining_capacity: rpcResult.remaining_capacity,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Unexpected error creating booking.' },
      { status: 500 }
    );
  }
}
