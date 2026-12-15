'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Calendar,
  CalendarPlus,
  Clock,
  FolderKanban,
  History,
  FileUp,
  Bell,
  User,
  Cpu,
  Users,
  ClipboardList,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { WorkspaceUserProfile } from '@/lib/workspace/types';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}

const CLIENT_NAV: NavItem[] = [
  { label: 'Dashboard', href: '/workspace/portal', icon: LayoutDashboard, exact: true },
  { label: 'Book a Session', href: '/workspace/portal/book', icon: CalendarPlus },
  { label: 'Calendar', href: '/workspace/portal/calendar', icon: Calendar },
  { label: 'My Bookings', href: '/workspace/portal/bookings', icon: Clock },
  { label: 'My Projects', href: '/workspace/portal/projects', icon: FolderKanban },
  { label: 'Work History', href: '/workspace/portal/history', icon: History },
  { label: 'Files & Deliverables', href: '/workspace/portal/files', icon: FileUp },
  { label: 'Notifications', href: '/workspace/portal/notifications', icon: Bell },
  { label: 'Profile', href: '/workspace/portal/profile', icon: User },
];

const ADMIN_NAV: NavItem[] = [
  { label: 'Overview', href: '/workspace/admin', icon: LayoutDashboard, exact: true },
  { label: 'Booking Calendar', href: '/workspace/admin/calendar', icon: Calendar },
  { label: 'All Bookings', href: '/workspace/admin/bookings', icon: Clock },
  { label: 'Claude Usage', href: '/workspace/admin/usage', icon: Cpu },
  { label: 'Clients', href: '/workspace/admin/clients', icon: Users },
  { label: 'Projects', href: '/workspace/admin/projects', icon: FolderKanban },
  { label: 'Work Logs', href: '/workspace/admin/logs', icon: ClipboardList },
  { label: 'File Management', href: '/workspace/admin/files', icon: FileUp },
  { label: 'Reports', href: '/workspace/admin/reports', icon: BarChart3 },
  { label: 'Notifications', href: '/workspace/admin/notifications', icon: Bell },
  { label: 'Settings', href: '/workspace/admin/settings', icon: Settings },
];

export function PortalShell({
  mode,
  user,
  children,
}: {
  mode: 'client' | 'admin';
  user: WorkspaceUserProfile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const navItems = mode === 'admin' ? ADMIN_NAV : CLIENT_NAV;

  useEffect(() => {
    let active = true;
    const loadUnread = async () => {
      try {
        const res = await fetch('/api/workspace/notifications');
        const data = await res.json();
        if (active && typeof data.unreadCount === 'number') {
          setUnreadCount(data.unreadCount);
        }
      } catch {}
    };
    loadUnread();
    const id = setInterval(loadUnread, 20000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [pathname]);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/workspace');
    router.refresh();
  };

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname.startsWith(item.href);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full justify-between bg-[#062820] text-[#F2FBF7]">
      <div>
        {/* Brand */}
        <div className="px-5 py-5 border-b border-[#0E463A]">
          <Link href="/workspace" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0A352C] border border-[#145C4D] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-white truncate">
                Claude Workspace
              </div>
              <div className="text-[10px] uppercase tracking-wider text-emerald-300/80 font-semibold">
                {mode === 'admin' ? 'Administrator Portal' : 'Client Portal'}
              </div>
            </div>
          </Link>
        </div>

        {/* Nav */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  active
                    ? 'bg-white text-[#062820] font-semibold shadow-xs'
                    : 'text-emerald-100/80 hover:text-white hover:bg-[#0E463A]/70'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${active ? 'text-[#062820]' : 'text-emerald-300/80'}`} />
                  {item.label}
                </span>
                {item.label === 'Notifications' && unreadCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      active ? 'bg-[#062820] text-white' : 'bg-amber-400 text-[#062820]'
                    }`}
                  >
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer / User */}
      <div className="p-4 border-t border-[#0E463A] space-y-2.5">
        {mode === 'client' && user.role === 'admin' && (
          <Link
            href="/workspace/admin"
            className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl bg-[#0A352C] border border-[#145C4D] text-xs font-semibold text-emerald-200 hover:text-white"
          >
            Switch to Admin Portal
          </Link>
        )}
        {mode === 'admin' && (
          <Link
            href="/workspace/portal"
            className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl bg-[#0A352C] border border-[#145C4D] text-xs font-semibold text-emerald-200 hover:text-white"
          >
            View Client Portal
          </Link>
        )}

        <div className="px-2 py-1">
          <div className="text-xs font-semibold text-white truncate">{user.full_name}</div>
          <div className="text-[11px] text-emerald-200/70 truncate">{user.email}</div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border border-[#0E463A] text-[11px] text-emerald-100 hover:bg-[#0E463A]/60"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            ARGUS
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border border-[#0E463A] text-[11px] text-emerald-100 hover:bg-rose-900/40 hover:border-rose-700/60"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FBFBFA] text-[#191918] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen overflow-y-auto border-r border-[#EAE9E4]">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10 overflow-y-auto">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 text-white p-1"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 bg-[#FBFBFA]/90 backdrop-blur border-b border-[#EAE9E4] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#EAE9E4] bg-white text-[#062820]"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-xs font-medium text-stone-500">
              Timezone: <strong className="text-[#062820]">IST (Asia/Kolkata)</strong>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {mode === 'client' && (
              <Link
                href="/workspace/portal/book"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#062820] text-white text-xs font-semibold hover:bg-[#0A352C] transition-colors"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                Book Session
              </Link>
            )}
            <Link
              href={mode === 'admin' ? '/workspace/admin/notifications' : '/workspace/portal/notifications'}
              className="relative p-2 rounded-xl border border-[#EAE9E4] bg-white hover:bg-[#F4F3EF] text-[#062820]"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
