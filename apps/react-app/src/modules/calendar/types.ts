export type AppointmentLayout = "stacked" | "nested";

export type CompletedAppointmentsStyle = "strikethrough" | "grey_out";

export type DayViewOrientation = "horizontal" | "vertical";

export interface CalendarPreferences {
  setup_completed: boolean;
  appointment_layout: AppointmentLayout;
  completed_appointments_style: CompletedAppointmentsStyle;
  day_view_orientation: DayViewOrientation;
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

export type CalendarEventColor = "green" | "orange" | "blue" | "yellow" | "slate";

export interface CalendarEvent {
  id: string;
  title: string;
  start_date: string;
  end_date?: string | null;
  start_time: string | null;
  end_time: string | null;
  status_key?: number | null;
  status_value?: string | null;
  color?: CalendarEventColor;
  assignee_name?: string | null;
}

export interface ScheduleVisit {
  Id: number;
  Module: string;
  Subject: string;
  StartTime: Date;
  EndTime: Date;
  IsAllDay?: boolean;
  Description?: string;
  Assignees?: string[];
  AssigneeIds?: number[];
  RequesterName?: string;
  DetailsMessage?: string;
  Location?: string;
  IsCompleted?: boolean;
  Color?: CalendarEventColor;
}

export interface UnscheduledVisit {
  Id: number;
  Module: string;
  Subject: string;
  DurationInMinutes: number;
  IsAllDay?: boolean;
  Description?: string;
  AssigneeName?: string;
}

export interface CalendarVisibleRange {
  start_date: string;
  end_date: string;
}
