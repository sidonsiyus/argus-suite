import { NextRequest, NextResponse } from 'next/server';
import {
  createWorkspaceNotification,
  getServiceOrServerClient,
  requireWorkspaceUser,
} from '@/lib/workspace/auth';
import { isValidUUID } from '@/lib/utils/validation';

const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'doc',
  'docx',
  'ppt',
  'pptx',
  'xls',
  'xlsx',
  'csv',
  'txt',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif',
]);

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export async function GET(request: NextRequest) {
  const auth = await requireWorkspaceUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('project_id');
    const kind = searchParams.get('kind');

    const db = getServiceOrServerClient();
    let query = db
      .from('project_files')
      .select(`
        *,
        project:projects(id, project_code, title, client_id)
      `)
      .order('created_at', { ascending: false });

    if (!auth.isAdmin) {
      query = query.eq('client_id', auth.user.id);
    }
    if (projectId && isValidUUID(projectId)) {
      query = query.eq('project_id', projectId);
    }
    if (kind && kind !== 'ALL') {
      query = query.eq('file_kind', kind);
    }

    const { data, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ files: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to list files.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireWorkspaceUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const projectId = formData.get('project_id') as string | null;
    const bookingId = (formData.get('booking_id') as string | null) || null;
    const requestedKind = ((formData.get('file_kind') as string | null) || 'SUBMISSION').toUpperCase();
    const description = ((formData.get('description') as string | null) || '').trim();

    if (!file) {
      return NextResponse.json({ error: 'No file selected for upload.' }, { status: 400 });
    }
    if (!projectId || !isValidUUID(projectId)) {
      return NextResponse.json({ error: 'A valid project_id is required.' }, { status: 400 });
    }
    if (bookingId && !isValidUUID(bookingId)) {
      return NextResponse.json({ error: 'Invalid booking_id.' }, { status: 400 });
    }
    if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'File size must be between 1 byte and 25 MB.' },
        { status: 400 }
      );
    }

    const rawName = file.name || 'document';
    const ext = rawName.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        {
          error:
            'Unsupported file type. Allowed: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, CSV, TXT, PNG, JPG, WEBP, GIF.',
        },
        { status: 400 }
      );
    }

    const fileKind = auth.isAdmin
      ? (['SUBMISSION', 'DRAFT', 'REVISION', 'DELIVERABLE'].includes(requestedKind)
          ? requestedKind
          : 'DELIVERABLE')
      : 'SUBMISSION';

    const db = getServiceOrServerClient();
    const { data: project, error: projErr } = await db
      .from('projects')
      .select('id, project_code, title, client_id')
      .eq('id', projectId)
      .maybeSingle();

    if (projErr || !project) {
      return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
    }

    if (!auth.isAdmin && project.client_id !== auth.user.id) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const safeFileName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${project.client_id}/${project.id}/${fileKind}/${Date.now()}_${safeFileName}`;
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadErr } = await db.storage
      .from('claude-workspace-files')
      .upload(storagePath, Buffer.from(arrayBuffer), {
        contentType: file.type || 'application/octet-stream',
        upsert: false,
      });

    if (uploadErr) {
      return NextResponse.json(
        { error: `Storage upload failed: ${uploadErr.message}` },
        { status: 500 }
      );
    }

    const { data: fileRow, error: insertErr } = await db
      .from('project_files')
      .insert({
        project_id: project.id,
        booking_id: bookingId,
        client_id: project.client_id,
        uploaded_by: auth.user.id,
        file_kind: fileKind,
        file_name: rawName,
        file_size: file.size,
        mime_type: file.type || 'application/octet-stream',
        storage_path: storagePath,
        description: description || null,
      })
      .select('*')
      .single();

    if (insertErr) {
      await db.storage.from('claude-workspace-files').remove([storagePath]);
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    const isDeliverable = fileKind === 'DELIVERABLE' || fileKind === 'DRAFT' || fileKind === 'REVISION';
    await db.from('project_activity_logs').insert({
      project_id: project.id,
      booking_id: bookingId,
      activity_type: fileKind === 'DELIVERABLE' ? 'DELIVERABLE_UPLOADED' : 'FILES_UPLOADED',
      title: fileKind === 'DELIVERABLE' ? 'Deliverable Uploaded' : `${fileKind.charAt(0) + fileKind.slice(1).toLowerCase()} Uploaded`,
      description: `${rawName} (${(file.size / 1024).toFixed(1)} KB) uploaded by ${auth.user.full_name}.`,
      actor_id: auth.user.id,
      actor_name: auth.user.full_name,
      actor_role: auth.isAdmin ? 'admin' : 'client',
      is_client_visible: true,
    });

    if (auth.isAdmin && isDeliverable) {
      await createWorkspaceNotification({
        recipientUserId: project.client_id,
        recipientRole: 'client',
        type: 'DELIVERABLE_UPLOADED',
        title: `New ${fileKind.toLowerCase()} for ${project.project_code}`,
        message: `${rawName} is ready for download under "${project.title}".`,
        linkUrl: '/workspace/portal/files',
        projectId: project.id,
        bookingId,
      });
    } else if (!auth.isAdmin) {
      await createWorkspaceNotification({
        recipientRole: 'admin',
        type: 'CLIENT_FILE_UPLOADED',
        title: `File Uploaded: ${project.project_code}`,
        message: `${auth.user.full_name} uploaded ${rawName} for "${project.title}".`,
        linkUrl: '/workspace/admin/files',
        projectId: project.id,
        bookingId,
      });
    }

    return NextResponse.json({ success: true, file: fileRow });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'File upload failed.' }, { status: 500 });
  }
}
