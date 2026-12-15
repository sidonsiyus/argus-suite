import React from 'react';
import { redirect } from 'next/navigation';
import { getWorkspaceAuth } from '@/lib/workspace/auth';
import { PortalShell } from '@/components/workspace/PortalShell';

export const dynamic = 'force-dynamic';

export default async function ClientPortalLayout({ children }: { children: React.ReactNode }) {
  const auth = await getWorkspaceAuth();

  if (!auth.configured) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-sm text-stone-600">
        Database is not configured yet. Please configure Supabase environment variables.
      </div>
    );
  }

  if (!auth.user) {
    redirect('/workspace/login?redirectTo=/workspace/portal');
  }

  if (auth.user.is_suspended) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#FBFBFA]">
        <div className="max-w-md bg-white border border-rose-200 rounded-2xl p-6 text-center space-y-2">
          <h1 className="text-base font-bold text-rose-800">Account Suspended</h1>
          <p className="text-xs text-stone-600">
            Your Claude Workspace account has been suspended by the administrator. Please contact support for assistance.
          </p>
        </div>
      </div>
    );
  }

  return (
    <PortalShell mode="client" user={auth.user}>
      {children}
    </PortalShell>
  );
}
