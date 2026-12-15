import { NextRequest, NextResponse } from 'next/server';
import { getServiceOrServerClient, requireWorkspaceUser } from '@/lib/workspace/auth';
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
    return NextResponse.json({ error: 'Invalid file ID.' }, { status: 400 });
  }

  const db = getServiceOrServerClient();
  const { data: fileRow, error } = await db
    .from('project_files')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error || !fileRow) {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  }

  if (!auth.isAdmin && fileRow.client_id !== auth.user.id) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  const { data: signed, error: signErr } = await db.storage
    .from('claude-workspace-files')
    .createSignedUrl(fileRow.storage_path, 120, { download: fileRow.file_name });

  if (signErr || !signed?.signedUrl) {
    return NextResponse.json(
      { error: signErr?.message || 'Unable to generate secure download link.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ url: signed.signedUrl, fileName: fileRow.file_name });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireWorkspaceUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  if (!isValidUUID(id)) {
    return NextResponse.json({ error: 'Invalid file ID.' }, { status: 400 });
  }

  const db = getServiceOrServerClient();
  const { data: fileRow, error } = await db
    .from('project_files')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error || !fileRow) {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  }

  if (!auth.isAdmin) {
    if (fileRow.client_id !== auth.user.id || fileRow.file_kind !== 'SUBMISSION') {
      return NextResponse.json(
        { error: 'Forbidden. Clients may only remove their own submission files.' },
        { status: 403 }
      );
    }
  }

  await db.storage.from('claude-workspace-files').remove([fileRow.storage_path]);
  const { error: delErr } = await db.from('project_files').delete().eq('id', id);

  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
