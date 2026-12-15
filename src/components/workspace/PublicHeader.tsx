'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Sparkles, Menu, X, ArrowLeft } from 'lucide-react';

export function PublicHeader({
  isLoggedIn = false,
  isAdmin = false,
}: {
  isLoggedIn?: boolean;
  isAdmin?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#FBFBFA]/90 backdrop-blur border-b border-[#EAE9E4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/workspace" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#062820] text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4 text-emerald-200" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#062820] leading-tight">Claude Workspace</div>
              <div className="text-[10px] font-medium text-stone-500">Session &amp; Work Portal</div>
            </div>
          </Link>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-stone-600">
          <Link href="/workspace" className="hover:text-[#062820] transition-colors">
            Home
          </Link>
          <Link href="/workspace#services" className="hover:text-[#062820] transition-colors">
            Services
          </Link>
          <Link href="/workspace/availability" className="hover:text-[#062820] transition-colors">
            Availability
          </Link>
          <Link href="/" className="inline-flex items-center gap-1 text-stone-400 hover:text-[#062820]">
            <ArrowLeft className="w-3 h-3" /> ARGUS
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          {isLoggedIn ? (
            <Link
              href={isAdmin ? '/workspace/admin' : '/workspace/portal'}
              className="px-4 py-2 rounded-xl bg-[#062820] text-white text-xs font-semibold hover:bg-[#0A352C] transition-colors"
            >
              {isAdmin ? 'Admin Portal' : 'Client Dashboard'}
            </Link>
          ) : (
            <>
              <Link
                href="/workspace/login"
                className="px-3.5 py-2 rounded-xl border border-[#EAE9E4] bg-white text-xs font-semibold text-[#062820] hover:bg-[#F4F3EF] transition-colors"
              >
                Login
              </Link>
              <Link
                href="/workspace/register"
                className="px-4 py-2 rounded-xl bg-[#062820] text-white text-xs font-semibold hover:bg-[#0A352C] transition-colors"
              >
                Register
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="md:hidden p-2 rounded-xl border border-[#EAE9E4] bg-white text-[#062820]"
          aria-label="Toggle menu"
        >
          {open ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-[#EAE9E4] bg-white px-4 py-4 space-y-2 text-xs font-medium">
          <Link href="/workspace" onClick={() => setOpen(false)} className="block py-2 text-stone-700">
            Home
          </Link>
          <Link href="/workspace#services" onClick={() => setOpen(false)} className="block py-2 text-stone-700">
            Services
          </Link>
          <Link href="/workspace/availability" onClick={() => setOpen(false)} className="block py-2 text-stone-700">
            Availability
          </Link>
          <Link href="/" onClick={() => setOpen(false)} className="block py-2 text-stone-500">
            Back to ARGUS Terminal
          </Link>
          <div className="pt-2 flex gap-2">
            {isLoggedIn ? (
              <Link
                href={isAdmin ? '/workspace/admin' : '/workspace/portal'}
                className="flex-1 text-center py-2.5 rounded-xl bg-[#062820] text-white font-semibold"
              >
                Open Portal
              </Link>
            ) : (
              <>
                <Link
                  href="/workspace/login"
                  className="flex-1 text-center py-2.5 rounded-xl border border-[#EAE9E4] font-semibold text-[#062820]"
                >
                  Login
                </Link>
                <Link
                  href="/workspace/register"
                  className="flex-1 text-center py-2.5 rounded-xl bg-[#062820] text-white font-semibold"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
