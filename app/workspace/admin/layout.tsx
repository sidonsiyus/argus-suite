import React from 'react';
import { redirect } from 'next/navigation';
import { getWorkspaceAuth } from '@/lib/workspace/auth';
import { PortalShell } from '@/components/workspace/PortalShell';

export const dynamic = 'force-dynamic';

export default async function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  const auth = await getWorkspaceAuth();

  if (!auth.configured) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-sm text-stone-600">
        Database is not configured yet. Please configure Supabase environment variables.
      </div>
    );
  }

  if (!auth.user) {
    redirect('/workspace/login?redirectTo=/workspace/admin');
  }

  if (!auth.isAdmin) {
    redirect('/workspace/portal');
  }

  return (
    <PortalShell mode="admin" user={auth.user}>
      {children}
    </PortalShell>
  );
}
