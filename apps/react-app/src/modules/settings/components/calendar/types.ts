export type AppointmentLayout = "nested" | "stacked";
export type CompletedStyling = "grayed_out" | "strike_through";
export type DayViewOrientation = "vertical" | "horizontal";
/** UI / modal select values (camelCase). */
export type ColorApplyMode = "assignedTo" | "titleContains";
/** Backend `color_rules[].apply_type` (snake_case). */
export type ColorApplyType = "assigned_to" | "title_contains";

/**
 * One row from `GET .../member/settings/schedule` → `data.color_rules[]`
 * (matches API: `id`, `color`, `apply_type`, `apply_value`, `sort_order`).
 */
export interface ColorRule {
  id: number;
  color: string;
  apply_type: ColorApplyType;
  apply_value: string;
  sort_order: number;
}

/** Values passed from AssignColorsModal to save handler (mapped to API on PUT). */
export interface ColorRuleFormValues {
  id?: string | number;
  color: string;
  applyMode: ColorApplyMode;
  userId: string;
  titleContains: string;
}

/** Matches `GET/PUT .../member/settings/schedule` body (snake_case). */
export interface CalendarPersonalSettings {
  appointment_layout: AppointmentLayout;
  completed_styling: CompletedStyling;
  day_view_orientation: DayViewOrientation;
  first_day_of_week: string;
  show_weekends: boolean;
  show_property_map: boolean;
  show_notes_area: boolean;
  show_custom_information: boolean;
  custom_information_text: string | null;
}

export const DEFAULT_CALENDAR_SETTINGS: CalendarPersonalSettings = {
  appointment_layout: "stacked",
  completed_styling: "strike_through",
  day_view_orientation: "horizontal",
  first_day_of_week: "sunday",
  show_weekends: false,
  show_property_map: false,
  show_notes_area: false,
  show_custom_information: false,
  custom_information_text: null,
};

/**
 * Modal palette: **11 columns × 6 rows** (column 0 = grayscale top→dark to bottom→light).
 * Matches common schedule “pick a color” grids; flattened for lookups.
 */
export const ASSIGN_COLOR_MODAL_COLUMNS = [
  ["#000000", "#4B5563", "#6B7280", "#9CA3AF", "#D1D5DB", "#F3F4F6"],
  ["#731F26", "#C62828", "#E57373", "#FFCDD2", "#FFEBEE", "#FFF1F2"],
  ["#7A391B", "#D84315", "#FFAB91", "#FFCCBC", "#FBE9E7", "#FFF8F6"],
  ["#795C12", "#F9A825", "#FFD54F", "#FFECB3", "#FFF8E1", "#FFFCF5"],
  ["#4D5E22", "#9EAD3F", "#CDDC71", "#EEF6C8", "#F7FAE8", "#FCFEF9"],
  ["#294B30", "#2E7D32", "#81C784", "#C8E6C9", "#E8F5E9", "#F4FBF4"],
  ["#06535A", "#00838F", "#4DD0E1", "#B2EBF2", "#E0F7FA", "#F3FDFF"],
  ["#173A73", "#1565C0", "#42A5F5", "#BBDEFB", "#E3F2FD", "#F9FCFF"],
  ["#3D2F7A", "#5E35B1", "#9575CD", "#D1C4E9", "#EDE7F6", "#FAF9FF"],
  ["#681B7F", "#8E24AA", "#BA68C8", "#E1BEE7", "#F3E5F5", "#FCF7FD"],
  ["#831C4F", "#C2185B", "#F06292", "#F8BBD0", "#FCE4EC", "#FFF9FC"],
] as const;

/** Default pick when adding a rule: first swatch (top-left of `ASSIGN_COLOR_MODAL_COLUMNS`). */
export const ASSIGN_COLOR_DEFAULT = ASSIGN_COLOR_MODAL_COLUMNS[0][0];

/** Legacy export: distinct hex list (for callers that need “any presets”). */
export const CALENDAR_PRESET_COLORS: readonly string[] =
  ASSIGN_COLOR_MODAL_COLUMNS.flat();
