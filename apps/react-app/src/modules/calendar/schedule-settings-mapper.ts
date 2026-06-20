import type { CalendarPersonalSettings, CompletedStyling } from "@/modules/settings/components/calendar/types";
import type {
  CalendarPreferences,
  CompletedAppointmentsStyle,
} from "./types";
import { firstDayOfWeekToIndex } from "./utils/first-day-of-week";

export type CalendarWizardStepId =
  | "appointment_layout"
  | "completed_appointments_style"
  | "day_view_orientation"
  | "show_weekends";

export type CalendarScheduleStepPatch = Partial<
  Pick<
    CalendarPersonalSettings,
    | "appointment_layout"
    | "completed_styling"
    | "day_view_orientation"
    | "show_weekends"
  >
> & {
  complete_calendar_setup?: boolean;
};

const WIZARD_STEP_PATCH_BASE = {
  complete_calendar_setup: true,
} as const satisfies Pick<CalendarScheduleStepPatch, "complete_calendar_setup">;

function apiCompletedToUi(style: CompletedStyling): CompletedAppointmentsStyle {
  return style === "grayed_out" ? "grey_out" : "strikethrough";
}

function uiCompletedToApi(style: CompletedAppointmentsStyle): CompletedStyling {
  return style === "grey_out" ? "grayed_out" : "strike_through";
}

export function calendarPreferencesFromScheduleSettings(
  settings: CalendarPersonalSettings,
  hasCompletedCalendarSetup: boolean,
): CalendarPreferences {
  return {
    setup_completed: hasCompletedCalendarSetup,
    appointment_layout: settings.appointment_layout,
    completed_appointments_style: apiCompletedToUi(settings.completed_styling),
    day_view_orientation: settings.day_view_orientation,
    first_day_of_week: firstDayOfWeekToIndex(settings.first_day_of_week),
    show_weekends: settings.show_weekends,
    updated_at: null,
  };
}

export function scheduleStepPatchFromWizardStep(
  stepId: CalendarWizardStepId,
  preferences: CalendarPreferences,
): CalendarScheduleStepPatch {
  switch (stepId) {
    case "appointment_layout":
      return {
        ...WIZARD_STEP_PATCH_BASE,
        appointment_layout: preferences.appointment_layout,
      };
    case "completed_appointments_style":
      return {
        ...WIZARD_STEP_PATCH_BASE,
        completed_styling: uiCompletedToApi(preferences.completed_appointments_style),
      };
    case "day_view_orientation":
      return {
        ...WIZARD_STEP_PATCH_BASE,
        day_view_orientation: preferences.day_view_orientation,
      };
    case "show_weekends":
      return {
        ...WIZARD_STEP_PATCH_BASE,
        show_weekends: preferences.show_weekends,
      };
    default:
      return { ...WIZARD_STEP_PATCH_BASE };
  }
}
