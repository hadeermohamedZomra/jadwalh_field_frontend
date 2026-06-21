import type {
  AppointmentLayout,
  CalendarPreferences,
  CalendarPreferencesDraft,
  CompletedAppointmentsStyle,
  DayViewOrientation,
} from "./types";

export const DEFAULT_CALENDAR_PREFERENCES: CalendarPreferences = {
  setup_completed: false,
  appointment_layout: "stacked",
  completed_appointments_style: "strikethrough",
  day_view_orientation: "horizontal",
  first_day_of_week: 0,
  show_weekends: false,
  updated_at: null,
};

const APPOINTMENT_LAYOUTS = new Set<AppointmentLayout>(["stacked", "nested"]);
const COMPLETED_STYLES = new Set<CompletedAppointmentsStyle>([
  "strikethrough",
  "grey_out",
]);
const DAY_ORIENTATIONS = new Set<DayViewOrientation>(["horizontal", "vertical"]);

function asRecord(value: unknown): Record<string, unknown> {
  return value != null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function isAppointmentLayout(value: unknown): value is AppointmentLayout {
  return typeof value === "string" && APPOINTMENT_LAYOUTS.has(value as AppointmentLayout);
}

function isCompletedStyle(value: unknown): value is CompletedAppointmentsStyle {
  return typeof value === "string" && COMPLETED_STYLES.has(value as CompletedAppointmentsStyle);
}

function isDayOrientation(value: unknown): value is DayViewOrientation {
  return typeof value === "string" && DAY_ORIENTATIONS.has(value as DayViewOrientation);
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (value === 1 || value === "1") return true;
  if (value === 0 || value === "0") return false;
  return fallback;
}

function asFirstDayOfWeek(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(6, Math.max(0, Math.trunc(value)));
}

export function normalizeCalendarPreferences(
  value: unknown,
): CalendarPreferences {
  const source = asRecord(value);
  return {
    setup_completed: asBoolean(
      source.setup_completed,
      DEFAULT_CALENDAR_PREFERENCES.setup_completed,
    ),
    appointment_layout: isAppointmentLayout(source.appointment_layout)
      ? source.appointment_layout
      : DEFAULT_CALENDAR_PREFERENCES.appointment_layout,
    completed_appointments_style: isCompletedStyle(
      source.completed_appointments_style,
    )
      ? source.completed_appointments_style
      : DEFAULT_CALENDAR_PREFERENCES.completed_appointments_style,
    day_view_orientation: isDayOrientation(source.day_view_orientation)
      ? source.day_view_orientation
      : DEFAULT_CALENDAR_PREFERENCES.day_view_orientation,
    first_day_of_week: asFirstDayOfWeek(
      source.first_day_of_week,
      DEFAULT_CALENDAR_PREFERENCES.first_day_of_week,
    ),
    show_weekends: asBoolean(
      source.show_weekends,
      DEFAULT_CALENDAR_PREFERENCES.show_weekends,
    ),
    updated_at:
      typeof source.updated_at === "string" ? source.updated_at : null,
  };
}

export function mergeCalendarPreferencesDraft(
  preferences: CalendarPreferences,
  draft: CalendarPreferencesDraft,
): CalendarPreferences {
  return normalizeCalendarPreferences({
    ...preferences,
    ...draft,
  });
}

export function completeCalendarPreferences(
  preferences: Partial<CalendarPreferences> | null | undefined,
): CalendarPreferences {
  return {
    ...normalizeCalendarPreferences(preferences),
    setup_completed: true,
  };
}
