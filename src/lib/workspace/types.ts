export type WorkspaceRole = 'client' | 'admin';

export type ProjectStatus =
  | 'Requested'
  | 'Confirmed'
  | 'Scheduled'
  | 'In Progress'
  | 'Awaiting Client Information'
  | 'Under Review'
  | 'Completed'
  | 'Cancelled';

export type BookingStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Scheduled'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled'
  | 'Reschedule Requested'
  | 'Cancellation Requested';

export type FileKind = 'SUBMISSION' | 'DRAFT' | 'REVISION' | 'DELIVERABLE';

export type UsageStatusLevel = 'NORMAL' | 'APPROACHING' | 'LOW' | 'EXHAUSTED';

export interface WorkCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  examples: string[];
  icon: string;
  color: string;
  default_estimated_usage: number;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface BreakPeriod {
  start: string;
  end: string;
  label?: string;
}

export interface DaySchedule {
  enabled: boolean;
  start: string;
  end: string;
  breaks: BreakPeriod[];
}

export type WeekdayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export type WeeklySchedule = Record<WeekdayKey, DaySchedule>;

export interface AvailabilitySettings {
  id: string;
  portal_name: string;
  logo_url: string | null;
  timezone: string;
  contact_email: string | null;
  contact_phone: string | null;
  contact_notes: string | null;
  working_hours: WeeklySchedule;
  allowed_durations: number[];
  default_duration_minutes: number;
  allow_custom_duration: boolean;
  slot_interval_minutes: number;
  max_bookings_per_day: number;
  min_advance_hours: number;
  cancellation_deadline_hours: number;
  allow_client_reschedule: boolean;
  reschedule_deadline_hours: number;
  cancellation_policy: string;
  rescheduling_policy: string;
}

export interface AvailabilitySlotOverride {
  id: string;
  slot_date: string;
  is_available: boolean;
  start_time: string | null;
  end_time: string | null;
  break_periods: BreakPeriod[];
  custom_durations: number[] | null;
  max_bookings_override: number | null;
  note: string | null;
}

export interface BlockedPeriod {
  id: string;
  title: string;
  block_type: 'HOLIDAY' | 'BREAK' | 'BLOCKED' | 'MAINTENANCE';
  start_date: string;
  end_date: string;
  all_day: boolean;
  start_time: string | null;
  end_time: string | null;
  reason: string | null;
}

export interface PublicBusyWindow {
  booking_date: string;
  start_time: string;
  end_time: string;
  status: string;
}

export interface ComputedSlot {
  start_time: string;
  end_time: string;
  duration_minutes: number;
  status: 'AVAILABLE' | 'BOOKED' | 'BREAK' | 'BLOCKED' | 'PAST_NOTICE';
  label: string;
}

export interface DayAvailabilitySummary {
  date: string;
  day_status: 'OPEN' | 'CLOSED' | 'HOLIDAY' | 'BLOCKED' | 'FULL';
  available_count: number;
  booked_count: number;
  max_bookings: number;
  block_title?: string | null;
  working_window?: { start: string; end: string } | null;
  breaks: BreakPeriod[];
  slots: ComputedSlot[];
}

export interface CapacitySummary {
  unit_label: string;
  total_capacity: number;
  actual_consumed: number;
  reserved_capacity: number;
  available_capacity: number;
  used_percentage: number;
  default_allocation_per_hour: number;
  approaching_threshold_pct: number;
  low_threshold_pct: number;
  reset_period: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';
  reset_at: string;
  last_reset_at?: string | null;
  notes?: string | null;
  status_level: UsageStatusLevel;
}

export interface WorkspaceUserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: WorkspaceRole;
  raw_profile_role: string;
  is_suspended: boolean;
  email_verified: boolean;
  created_at?: string;
}

export interface WorkspaceProject {
  id: string;
  project_code: string;
  client_id: string;
  category_id: string;
  title: string;
  description: string;
  status: ProjectStatus;
  estimated_duration_minutes: number;
  actual_duration_minutes: number;
  estimated_usage: number;
  actual_usage: number;
  client_visible_summary: string | null;
  created_at: string;
  updated_at: string;
  category?: WorkCategory;
  client?: {
    id: string;
    full_name: string | null;
    email: string | null;
    phone: string | null;
  };
}

export interface WorkspaceBooking {
  id: string;
  booking_code: string;
  project_id: string;
  client_id: string;
  category_id: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  start_at: string;
  end_at: string;
  duration_minutes: number;
  estimated_usage: number;
  actual_usage: number | null;
  status: BookingStatus;
  requirements_summary: string | null;
  client_notes: string | null;
  reschedule_requested_date: string | null;
  reschedule_requested_start_time: string | null;
  reschedule_requested_end_time: string | null;
  reschedule_reason: string | null;
  cancellation_reason: string | null;
  cancelled_at: string | null;
  is_manual_admin_booking: boolean;
  created_at: string;
  updated_at: string;
  category?: WorkCategory;
  project?: WorkspaceProject;
  client?: {
    id: string;
    full_name: string | null;
    email: string | null;
    phone: string | null;
  };
}

export interface ProjectFileRecord {
  id: string;
  project_id: string;
  booking_id: string | null;
  client_id: string;
  uploaded_by: string;
  file_kind: FileKind;
  file_name: string;
  file_size: number;
  mime_type: string;
  storage_path: string;
  description: string | null;
  created_at: string;
  project?: {
    project_code: string;
    title: string;
  };
}

export interface ProjectActivityLog {
  id: string;
  project_id: string;
  booking_id: string | null;
  activity_type: string;
  title: string;
  description: string;
  actor_id: string | null;
  actor_name: string | null;
  actor_role: string;
  is_client_visible: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
  project?: {
    project_code: string;
    title: string;
  };
}

export interface AdminNote {
  id: string;
  project_id: string | null;
  booking_id: string | null;
  author_id: string | null;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface UsageTransaction {
  id: string;
  transaction_code: string;
  booking_id: string | null;
  project_id: string | null;
  transaction_type: string;
  metric_affected: string;
  previous_value: number;
  new_value: number;
  amount_changed: number;
  reason: string;
  admin_id: string | null;
  admin_name: string | null;
  created_at: string;
}

export interface WorkspaceNotification {
  id: string;
  recipient_user_id: string | null;
  recipient_role: 'client' | 'admin';
  type: string;
  title: string;
  message: string;
  link_url: string | null;
  project_id: string | null;
  booking_id: string | null;
  is_read: boolean;
  created_at: string;
}
