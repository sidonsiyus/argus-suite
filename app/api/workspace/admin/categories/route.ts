import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getServiceOrServerClient,
  requireWorkspaceAdmin,
  writeWorkspaceAuditLog,
} from '@/lib/workspace/auth';
import { getWorkCategories } from '@/lib/workspace/availability';

export async function GET() {
  const auth = await requireWorkspaceAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const categories = await getWorkCategories(true);
  return NextResponse.json({ categories });
}

const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).default(''),
  examples: z.array(z.string().trim().min(1)).default([]),
  icon: z.string().trim().max(40).default('Briefcase'),
  color: z.string().trim().max(20).default('#062820'),
  default_estimated_usage: z.number().min(1).max(500).default(10),
  sort_order: z.number().int().min(0).max(999).default(10),
});

export async function POST(request: NextRequest) {
  const auth = await requireWorkspaceAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const parsed = createCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid category data.' },
        { status: 400 }
      );
    }

    const slug =
      parsed.data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') +
      '-' +
      Math.random().toString(36).slice(2, 5);

    const db = getServiceOrServerClient();
    const { data, error } = await db
      .from('work_categories')
      .insert({
        slug,
        name: parsed.data.name,
        description: parsed.data.description,
        examples: parsed.data.examples,
        icon: parsed.data.icon,
        color: parsed.data.color,
        default_estimated_usage: parsed.data.default_estimated_usage,
        sort_order: parsed.data.sort_order,
        is_active: true,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await writeWorkspaceAuditLog({
      actorId: auth.user.id,
      actorRole: 'admin',
      action: 'CATEGORY_CREATED',
      entityTable: 'work_categories',
      entityId: data.id,
      newValues: data,
    });

    return NextResponse.json({ success: true, category: data });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to create category.' }, { status: 500 });
  }
}

const patchCategorySchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(500).optional(),
  examples: z.array(z.string().trim().min(1)).optional(),
  icon: z.string().trim().max(40).optional(),
  color: z.string().trim().max(20).optional(),
  default_estimated_usage: z.number().min(1).max(500).optional(),
  sort_order: z.number().int().min(0).max(999).optional(),
  is_active: z.boolean().optional(),
});

export async function PATCH(request: NextRequest) {
  const auth = await requireWorkspaceAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const parsed = patchCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid category update.' }, { status: 400 });
    }

    const { id, ...updates } = parsed.data;
    const db = getServiceOrServerClient();
    const { error } = await db.from('work_categories').update(updates).eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to update category.' }, { status: 500 });
  }
}
