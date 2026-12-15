import { AvailabilitySettings, CapacitySummary, UsageStatusLevel, WeeklySchedule, WorkCategory } from './types';

export const DEFAULT_WORK_CATEGORIES: WorkCategory[] = [
  {
    id: 'default-coursework',
    slug: 'coursework',
    name: 'Coursework',
    description: 'Structured academic coursework, technical reports, case studies and guided problem solving.',
    examples: [
      'Academic assignments',
      'Research assistance',
      'Lab reports',
      'Case studies',
      'Subject-related documentation',
      'Academic problem solving',
      'Technical documentation',
    ],
    icon: 'GraduationCap',
    color: '#062820',
    default_estimated_usage: 10,
    sort_order: 1,
    is_active: true,
  },
  {
    id: 'default-book-work',
    slug: 'book-work',
    name: 'Book Work',
    description: 'End-to-end manuscript drafting, textbook authoring, structural editing, formatting and citations.',
    examples: [
      'Textbook development',
      'Chapter writing',
      'Editing and proofreading',
      'Book formatting',
      'References and research',
      'Manuscript development',
      'Educational content creation',
    ],
    icon: 'BookOpen',
    color: '#059669',
    default_estimated_usage: 18,
    sort_order: 2,
    is_active: true,
  },
  {
    id: 'default-ppt',
    slug: 'powerpoint-presentations',
    name: 'PowerPoint Presentations',
    description: 'Executive, academic and research slide decks designed for clarity, visual polish and narrative flow.',
    examples: [
      'Academic presentations',
      'Research presentations',
      'Professional presentations',
      'Slide content development',
      'Presentation redesign',
      'Slide formatting',
      'Visual improvement',
    ],
    icon: 'Presentation',
    color: '#0284c7',
    default_estimated_usage: 12,
    sort_order: 3,
    is_active: true,
  },
  {
    id: 'default-other-work',
    slug: 'other-work',
    name: 'Other Work',
    description: 'Custom research, analytical reports, Excel modelling, structured documentation and bespoke projects.',
    examples: [
      'Research projects',
      'Reports',
      'Documentation',
      'Excel work',
      'Project assistance',
      'Professional tasks',
      'Custom requests',
    ],
    icon: 'Sparkles',
    color: '#d97706',
    default_estimated_usage: 10,
    sort_order: 4,
    is_active: true,
  },
];

export const DEFAULT_WEEKLY_SCHEDULE: WeeklySchedule = {
  monday: { enabled: true, start: '09:00', end: '20:00', breaks: [{ start: '13:00', end: '14:00', label: 'Midday Break' }] },
  tuesday: { enabled: true, start: '09:00', end: '20:00', breaks: [{ start: '13:00', end: '14:00', label: 'Midday Break' }] },
  wednesday: { enabled: true, start: '09:00', end: '20:00', breaks: [{ start: '13:00', end: '14:00', label: 'Midday Break' }] },
  thursday: { enabled: true, start: '09:00', end: '20:00', breaks: [{ start: '13:00', end: '14:00', label: 'Midday Break' }] },
  friday: { enabled: true, start: '09:00', end: '20:00', breaks: [{ start: '13:00', end: '14:00', label: 'Midday Break' }] },
  saturday: { enabled: true, start: '10:00', end: '17:00', breaks: [{ start: '13:00', end: '13:30', label: 'Break' }] },
  sunday: { enabled: false, start: '10:00', end: '14:00', breaks: [] },
};

export const DEFAULT_AVAILABILITY_SETTINGS: AvailabilitySettings = {
  id: 'default',
  portal_name: 'Claude Workspace',
  logo_url: null,
  timezone: 'Asia/Kolkata',
  contact_email: '',
  contact_phone: '',
  contact_notes: 'All session dates and times are displayed in Indian Standard Time (IST / Asia/Kolkata).',
  working_hours: DEFAULT_WEEKLY_SCHEDULE,
  allowed_durations: [30, 45, 60, 90, 120],
  default_duration_minutes: 60,
  allow_custom_duration: true,
  slot_interval_minutes: 30,
  max_bookings_per_day: 6,
  min_advance_hours: 2,
  cancellation_deadline_hours: 12,
  allow_client_reschedule: true,
  reschedule_deadline_hours: 12,
  cancellation_policy:
    'Clients may request cancellation at least 12 hours before session start. Reserved Claude capacity is released automatically upon cancellation.',
  rescheduling_policy:
    'Rescheduling requests can be submitted at least 12 hours prior to the confirmed session time, subject to calendar and Claude capacity availability.',
};

export const DEFAULT_CAPACITY_SUMMARY: CapacitySummary = {
  unit_label: 'Claude Units',
  total_capacity: 200,
  actual_consumed: 0,
  reserved_capacity: 0,
  available_capacity: 200,
  used_percentage: 0,
  default_allocation_per_hour: 10,
  approaching_threshold_pct: 70,
  low_threshold_pct: 90,
  reset_period: 'MONTHLY',
  reset_at: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
  status_level: 'NORMAL',
};

export function computeUsageStatusLevel(
  totalCapacity: number,
  actualConsumed: number,
  reservedCapacity: number,
  approachingPct: number,
  lowPct: number
): { available: number; usedPct: number; status: UsageStatusLevel } {
  const available = Math.max(0, totalCapacity - actualConsumed - reservedCapacity);
  const usedPct =
    totalCapacity <= 0
      ? 100
      : Math.min(100, Math.max(0, Math.round(((actualConsumed + reservedCapacity) / totalCapacity) * 1000) / 10));

  let status: UsageStatusLevel = 'NORMAL';
  if (available <= 0) status = 'EXHAUSTED';
  else if (usedPct >= lowPct) status = 'LOW';
  else if (usedPct >= approachingPct) status = 'APPROACHING';

  return { available, usedPct, status };
}

export function calculateEstimatedUsage(
  durationMinutes: number,
  categoryDefaultUsage: number,
  defaultAllocationPerHour: number
): number {
  const hours = Math.max(0.5, durationMinutes / 60);
  const hourly = Math.max(1, defaultAllocationPerHour || 10);
  const baseFromCategory = Math.max(1, categoryDefaultUsage || hourly);
  const estimated = Math.round(((baseFromCategory * 0.4 + hourly * 0.6) * hours) * 10) / 10;
  return Math.max(1, estimated);
}

export async function withTimeout<T>(promise: PromiseLike<T>, ms = 3000, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve(promise),
      new Promise<T>((resolve) => {
        timer = setTimeout(() => resolve(fallback), ms);
      }),
    ]);
  } catch {
    return fallback;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
