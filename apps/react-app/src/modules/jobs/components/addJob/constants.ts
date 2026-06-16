import type { JobRepeatTypeKey } from "./jobScheduleHelpers";
import type { CustomFieldsFormMap } from "@/modules/customFields/form/customFieldFormValues";

export interface VisitCustomScheduleWeekDaysEntry {
  week: string;
  days: string[];
}

export interface VisitCustomSchedule {
  interval: string;
  unit: string;
  month_week_type: string;
  days_of_week: string[];
  days_of_month: string[];
  weeks_days: VisitCustomScheduleWeekDaysEntry[];
}

export interface AddJobFormData {
  name: string;
  client_id: string;
  address_id: string;
  /** Job number digits only (no `#`; prefix is visual in the field). */
  number: string;
  user_id: string;

  /** Nested `visit[...]` payload — schedule */
  visit_start_date: string;
  /** Recurrence end date when `visit_end_condition === "at"` (maps to `visit[end_date]` on create). */
  visit_end_date: string;
  visit_start_time: string;
  visit_end_time: string;
  visit_is_schedule_later: boolean;
  visit_is_any_time: boolean;

  /** `1` = one-off, `2` = recurring (maps to `visit[job_type]`) */
  visit_job_type: "1" | "2";

  /**
   * `""` is allowed only as a transient UI state when switching to recurring
   * and forcing the user to re-pick a valid recurring repeat value.
   */
  visit_repeat_type: JobRepeatTypeKey | "";
  /** Nested `visit[custom_schedule]` payload for custom recurrence (`visit_repeat_type = custom`). */
  visit_custom_schedule: VisitCustomSchedule;
  /** Recurrence end: `""` = none selected, `after` = count + unit, `at` = end date */
  visit_end_condition: "" | "after" | "at";
  visit_end_after: string;
  /** Raw value from `visit_end_after_unit_enum` (submitted as `visit[end_after_unit]`). */
  visit_end_after_unit: string;

  visit_instructions: string;
  /** Maps to `visit[duration_in_hours]` when set (e.g. calendar quick create). */
  visit_duration_in_hours: string;
  visit_user_ids: string[];
  visit_is_send_email_for_users: boolean;
  /** Reminder id from `TEAM_REMINDER_OPTIONS` (`0..6`) or legacy string value. */
  visit_team_reminder: string | number;
  /** Recurring only: `1` = visit based, `2` = fixed price (maps to top-level `billing_type`). */
  visit_billing_type: "1" | "2";
  /** One-off only: maps to top-level `remind_to_invoice_on_close`. */
  remind_to_invoice_on_close: boolean;
  custom_fields: CustomFieldsFormMap;
  /** Recurring only: invoice reminder frequency (maps to top-level `frequency`). */
  frequency: InvoiceFrequencyValue;
}

export const INVOICE_FREQUENCY_VALUES = [
  // "PERIODIC",
  "2",
  "3",
  "4",
] as const;

export type InvoiceFrequencyValue = (typeof INVOICE_FREQUENCY_VALUES)[number];

const INVOICE_FREQUENCY_LEGACY_MAP: Record<string, InvoiceFrequencyValue> = {
  PERIODIC: "2",
  PER_VISIT: "3",
  NEVER: "4",
  ON_COMPLETION: "4",
};

export function parseInvoiceFrequencyValue(
  raw: unknown,
): InvoiceFrequencyValue {
  const trimmed = String(raw ?? "").trim();
  if (trimmed === "") return "2";

  if ((INVOICE_FREQUENCY_VALUES as readonly string[]).includes(trimmed)) {
    return trimmed as InvoiceFrequencyValue;
  }

  const legacy = INVOICE_FREQUENCY_LEGACY_MAP[trimmed.toUpperCase()];
  if (legacy) return legacy;

  return "2";
}

export function readInvoiceFrequencySelectValue(raw: unknown): string {
  if (raw == null) return "";
  return String(raw).trim();
}

function jobFormTodayIso(): string {
  return new Date().toISOString().split("T")[0]!;
}

export const JOB_FORM_DEFAULT_VALUES: AddJobFormData = {
  name: "",
  client_id: "",
  address_id: "",
  number: "",
  user_id: "",

  visit_start_date: jobFormTodayIso(),
  visit_end_date: "",
  visit_start_time: "09:00",
  visit_end_time: "10:00",
  visit_is_schedule_later: false,
  visit_is_any_time: false,

  visit_job_type: "1",
  visit_repeat_type: "does_not_repeat",
  visit_custom_schedule: {
    interval: "1",
    unit: "",
    month_week_type: "1",
    days_of_week: [],
    days_of_month: [],
    weeks_days: [],
  },
  visit_end_condition: "",
  visit_end_after: "1",
  visit_end_after_unit: "",

  visit_instructions: "",
  visit_duration_in_hours: "",
  visit_user_ids: [],
  visit_is_send_email_for_users: false,
  visit_team_reminder: "none",
  visit_billing_type: "1",
  remind_to_invoice_on_close: true,
  custom_fields: {},
  frequency: "2",
};

/** For payload: `visit[end_after_unit]` — pass through enum value from `visit_end_after_unit_enum`. */
export function visitEndAfterUnitToApi(unit: string): string {
  return String(unit ?? "").trim();
}
