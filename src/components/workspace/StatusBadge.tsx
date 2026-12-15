'use client';

import React from 'react';
import {
  BookOpen,
  Briefcase,
  GraduationCap,
  Presentation,
  Sparkles,
  FileText,
  Layers,
} from 'lucide-react';
import { UsageStatusLevel } from '@/lib/workspace/types';

export function CategoryIcon({ name, className = 'w-4 h-4' }: { name?: string; className?: string }) {
  switch (name) {
    case 'GraduationCap':
      return <GraduationCap className={className} />;
    case 'BookOpen':
      return <BookOpen className={className} />;
    case 'Presentation':
      return <Presentation className={className} />;
    case 'Sparkles':
      return <Sparkles className={className} />;
    case 'FileText':
      return <FileText className={className} />;
    case 'Layers':
      return <Layers className={className} />;
    default:
      return <Briefcase className={className} />;
  }
}

const BOOKING_STYLES: Record<string, string> = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Scheduled: 'bg-sky-50 text-sky-800 border-sky-200',
  'In Progress': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Completed: 'bg-[#062820] text-white border-[#062820]',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  'Reschedule Requested': 'bg-amber-50 text-amber-800 border-amber-300',
  'Cancellation Requested': 'bg-rose-50 text-rose-800 border-rose-300',
};

const PROJECT_STYLES: Record<string, string> = {
  Requested: 'bg-stone-100 text-stone-700 border-stone-200',
  Confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Scheduled: 'bg-sky-50 text-sky-800 border-sky-200',
  'In Progress': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  'Awaiting Client Information': 'bg-amber-50 text-amber-800 border-amber-300',
  'Under Review': 'bg-purple-50 text-purple-800 border-purple-200',
  Completed: 'bg-[#062820] text-white border-[#062820]',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function WorkspaceStatusBadge({
  status,
  kind = 'booking',
}: {
  status: string;
  kind?: 'booking' | 'project';
}) {
  const map = kind === 'project' ? PROJECT_STYLES : BOOKING_STYLES;
  const cls = map[status] || 'bg-stone-100 text-stone-700 border-stone-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${cls}`}
    >
      {status}
    </span>
  );
}

export function CapacityAlertBadge({ level }: { level: UsageStatusLevel }) {
  const cfg: Record<UsageStatusLevel, { label: string; cls: string }> = {
    NORMAL: {
      label: 'Normal Capacity',
      cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    },
    APPROACHING: {
      label: 'Approaching Capacity',
      cls: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    LOW: {
      label: 'Low Capacity',
      cls: 'bg-orange-50 text-orange-800 border-orange-300',
    },
    EXHAUSTED: {
      label: 'Capacity Exhausted',
      cls: 'bg-rose-50 text-rose-800 border-rose-300',
    },
  };
  const item = cfg[level] || cfg.NORMAL;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${item.cls}`}>
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          level === 'NORMAL'
            ? 'bg-emerald-600'
            : level === 'APPROACHING'
            ? 'bg-amber-500'
            : level === 'LOW'
            ? 'bg-orange-500'
            : 'bg-rose-600'
        }`}
      />
      {item.label}
    </span>
  );
}
