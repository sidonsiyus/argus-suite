// Argus Workspace — shared types & defaults.
// Schema contract: supabase/migrations/*_argus_workspace.sql (cw_ tables).

export type CwRole = "client" | "admin";

export interface CwProfile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: CwRole;
  is_guest?: boolean;
  suspended: boolean;
  created_at: string;
  updated_at: string;
}

export interface CwCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  examples: string[];
  sort_order: number;
  is_active: boolean;
  /** Estimated Claude usage units per 30 minutes of session time. */
  usage_per_30min: number;
  created_at: string;
  updated_at: string;
}

export interface CwSettings {
  id: number;
  portal_name: string;
  timezone: string;
  contact_email: string | null;
  /** JS weekday numbers: 0=Sunday … 6=Saturday. Seed Mon–Sat = [1,2,3,4,5,6]. */
  working_days: number[];
  work_start: string; // "17:00:00" IST wall time
  work_end: string; // "21:00:00" IST wall time
  durations: number[]; // minutes, seed [30,60,90]
  default_duration: number;
  slot_interval_minutes: number;
  max_bookings_per_day: number;
  min_advance_hours: number;
  cancel_cutoff_hours: number;
  reschedule_cutoff_hours: number;
  updated_at: string;
}

export interface CwAvailabilityOverride {
  id: string;
  date: string; // yyyy-mm-dd (IST)
  is_open: boolean;
  work_start: string | null;
  work_end: string | null;
  note: string | null;
}

export interface CwBlockedPeriod {
  id: string;
  starts_at: string;
  ends_at: string;
  kind: "break" | "holiday" | "blocked";
  reason: string | null;
}

export type CwBookingStatus =
  | "confirmed"
  | "completed"
  | "cancelled"
  | "reschedule_requested"
  | "cancel_requested"
  | "no_show";

export interface CwBooking {
  id: string;
  booking_code: string;
  project_id: string;
  client_id: string;
  category_id: string;
  starts_at: string;
  ends_at: string;
  duration_minutes: number;
  status: CwBookingStatus;
  estimated_usage: number;
  actual_usage: number | null;
  requirements: string | null;
  reschedule_requested_start: string | null;
  cancel_reason: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  cancelled_at: string | null;
  // optional joins
  cw_categories?: { name: string; slug: string } | null;
  cw_projects?: { title: string; status: string } | null;
  cw_profiles?: { full_name: string | null; email: string } | null;
}

export type CwProjectStatus =
  | "requested"
  | "confirmed"
  | "scheduled"
  | "in_progress"
  | "awaiting_client"
  | "under_review"
  | "completed"
  | "cancelled";

export interface CwProject {
  id: string;
  client_id: string;
  category_id: string;
  title: string;
  description: string | null;
  status: CwProjectStatus;
  estimated_duration_minutes: number | null;
  actual_duration_minutes: number | null;
  estimated_usage: number | null;
  actual_usage: number | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  cw_categories?: { name: string; slug: string } | null;
  cw_profiles?: { full_name: string | null; email: string } | null;
}

export interface CwProjectFile {
  id: string;
  project_id: string;
  booking_id: string | null;
  client_id: string;
  uploaded_by: string;
  kind: "submission" | "deliverable" | "draft";
  file_name: string;
  storage_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
}

export interface CwActivity {
  id: string;
  project_id: string | null;
  booking_id: string | null;
  client_id: string | null;
  actor_id: string | null;
  type: string;
  description: string;
  visibility: "client" | "private";
  created_at: string;
}

export interface CwNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface CwCapacity {
  total_capacity: number;
  actual_usage: number;
  reserved_capacity: number;
  available_capacity: number;
  unit_label: string;
  reset_period: string;
  next_reset_at: string | null;
  warn_threshold_pct: number;
  low_threshold_pct: number;
}

export const CW_TIMEZONE = "Asia/Kolkata";
export const CW_ADMIN_EMAIL = "sgsjawah@gmail.com";
export const CW_BUCKET = "cw-files";
export const CW_MAX_FILE_BYTES = 25 * 1024 * 1024;
export const CW_ALLOWED_EXTENSIONS = [
  "pdf", "doc", "docx", "ppt", "pptx", "xls", "xlsx", "csv", "txt",
  "png", "jpg", "jpeg", "gif", "webp",
];

export const DEFAULT_SETTINGS: CwSettings = {
  id: 1,
  portal_name: "Argus Workspace",
  timezone: CW_TIMEZONE,
  contact_email: CW_ADMIN_EMAIL,
  working_days: [1, 2, 3, 4, 5, 6],
  work_start: "17:00:00",
  work_end: "21:00:00",
  durations: [30, 60, 90],
  default_duration: 60,
  slot_interval_minutes: 30,
  max_bookings_per_day: 4,
  min_advance_hours: 12,
  cancel_cutoff_hours: 12,
  reschedule_cutoff_hours: 12,
  updated_at: new Date(0).toISOString(),
};

export const DEFAULT_CAPACITY: CwCapacity = {
  total_capacity: 100,
  actual_usage: 0,
  reserved_capacity: 0,
  available_capacity: 100,
  unit_label: "% of weekly Claude allowance",
  reset_period: "weekly",
  next_reset_at: null,
  warn_threshold_pct: 70,
  low_threshold_pct: 90,
};

export const DEFAULT_CATEGORIES: Array<
  Pick<CwCategory, "slug" | "name" | "description" | "examples" | "sort_order" | "usage_per_30min">
> = [
  {
    slug: "coursework",
    name: "Coursework",
    description: "Academic assignments, lab reports, case studies and subject documentation.",
    examples: ["Academic assignments", "Research assistance", "Lab reports", "Case studies", "Technical documentation"],
    sort_order: 1,
    usage_per_30min: 5,
  },
  {
    slug: "book-work",
    name: "Book Work",
    description: "Textbook development, chapter writing, editing and manuscript work.",
    examples: ["Textbook development", "Chapter writing", "Editing & proofreading", "Book formatting", "References & research"],
    sort_order: 2,
    usage_per_30min: 5,
  },
  {
    slug: "presentations",
    name: "PowerPoint Presentations",
    description: "Academic and professional slide decks, redesign and formatting.",
    examples: ["Academic presentations", "Research presentations", "Slide content", "Presentation redesign", "Visual improvement"],
    sort_order: 3,
    usage_per_30min: 5,
  },
  {
    slug: "other-work",
    name: "Other Work",
    description: "Reports, documentation, Excel work and custom professional requests.",
    examples: ["Research projects", "Reports", "Documentation", "Excel work", "Custom requests"],
    sort_order: 4,
    usage_per_30min: 5,
  },
];

export const PROJECT_STATUS_LABELS: Record<string, string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  scheduled: "Scheduled",
  in_progress: "In Progress",
  awaiting_client: "Awaiting Client Information",
  under_review: "Under Review",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const BOOKING_STATUS_LABELS: Record<string, string> = {
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  reschedule_requested: "Reschedule Requested",
  cancel_requested: "Cancellation Requested",
  no_show: "No Show",
};
