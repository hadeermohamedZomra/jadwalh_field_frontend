export type AppointmentLayout = "stacked" | "nested";

export type CompletedAppointmentsStyle = "strikethrough" | "grey_out";

export type DayViewOrientation = "horizontal" | "vertical";

export interface CalendarPreferences {
  setup_completed: boolean;
  appointment_layout: AppointmentLayout;
  completed_appointments_style: CompletedAppointmentsStyle;
  day_view_orientation: DayViewOrientation;
  first_day_of_week: number;
  show_weekends: boolean;
  updated_at?: string | null;
}

export type CalendarPreferencesDraft = Partial<
  Pick<
    CalendarPreferences,
    | "appointment_layout"
    | "completed_appointments_style"
    | "day_view_orientation"
    | "show_weekends"
  >
>;

export interface CalendarEvent {
  id: string;
  title: string;
  start_date: string;
  end_date?: string | null;
  start_time: string | null;
  end_time: string | null;
  status_key?: number | null;
  status_value?: string | null;
  assignee_name?: string | null;
}

export interface ScheduleVisit {
  Id: number;
  Module: string;
  /** Parent job id when Module is `visit`. */
  JobId?: number;
  Subject: string;
  StartTime: Date;
  EndTime: Date;
  DurationInMinutes: number;
  IsAllDay?: boolean;
  Description?: string;
  Assignees?: string[];
  AssigneeIds?: number[];
  RequesterName?: string;
  DetailsMessage?: string;
  Location?: string;
  IsCompleted?: boolean;
  /** Populated when Module is invoice_reminder. */
  Reminder?: CalendarReminder;
}

/** Module identifier for invoice reminder calendar items. */
export const INVOICE_REMINDER_MODULE = "invoice_reminder";

export interface CalendarReminder {
  id: number;
  jobId: number;
  jobNumber: string;
  title?: string | null;
  clientId: number;
  clientName: string;
  description?: string;
  location?: string;
  assigneeIds: number[];
  assigneeNames: string[];
  startDate: string;
  startTime: string | null;
  isAnytime: boolean;
  // Enriched fields mapped from the full calendar events payload
  endDate?: string;
  endTime?: string | null;
  isScheduleLater?: boolean;
  isCompleted?: boolean;
  moduleType?: string;
  moduleId?: number;
  moduleTitle?: string | null;
  details?: string | null;
}

export function isInvoiceReminderVisit(visit: ScheduleVisit): boolean {
  return visit.Module === INVOICE_REMINDER_MODULE && visit.Reminder != null;
}

export function isInvoiceReminderUnscheduledVisit(
  visit: UnscheduledVisit,
): boolean {
  return visit.Module === INVOICE_REMINDER_MODULE && visit.Reminder != null;
}

export interface UnscheduledVisit {
  Id: number;
  Module: string;
  /** Parent job id when Module is `visit`. */
  JobId?: number;
  Subject: string;
  DurationInMinutes: number;
  IsAllDay?: boolean;
  Description?: string;
  AssigneeName?: string;
  /** Populated when Module is invoice_reminder. */
  Reminder?: CalendarReminder;
}

export interface CalendarVisibleRange {
  start_date: string;
  end_date: string;
}

import { VisitsStatusEnum } from "@/modules/jobs/jobs-list-filters";

export type CalendarEventTypeFilter = "visit" | "service_request";

export type CalendarEventStatusFilter =
  | typeof VisitsStatusEnum.Overdue
  | typeof VisitsStatusEnum.Today
  | typeof VisitsStatusEnum.Upcoming
  | typeof VisitsStatusEnum.Completed;

export const CALENDAR_EVENT_STATUS_FILTERS = {
  completed: VisitsStatusEnum.Completed,
  overdue: VisitsStatusEnum.Overdue,
  upcoming: VisitsStatusEnum.Upcoming,
  today: VisitsStatusEnum.Today,
} as const satisfies Record<string, CalendarEventStatusFilter>;

export interface CalendarAppliedFilters {
  types: CalendarEventTypeFilter[];
  statuses: CalendarEventStatusFilter[];
  userIds: number[];
}

export const EMPTY_CALENDAR_FILTERS: CalendarAppliedFilters = {
  types: [],
  statuses: [],
  userIds: [],
};

export function countActiveCalendarFilters(filters: CalendarAppliedFilters): number {
  return filters.types.length + filters.statuses.length + filters.userIds.length;
}

export function hasActiveCalendarFilters(filters: CalendarAppliedFilters): boolean {
  return countActiveCalendarFilters(filters) > 0;
}
