import { getDisplayLocale } from "@jadwalh-field/utils";
import { formatCurrencyWithProfile } from "@/utils/profile-currency";

export const MAX_IMAGES = 3;
export const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

export const TEAM_REMINDER_OPTIONS = [
  { value: 0, textKey: "addRequest.teamReminder.none" },
  { value: 1, textKey: "addRequest.teamReminder.atStart" },
  { value: 2, textKey: "addRequest.teamReminder.30min" },
  { value: 3, textKey: "addRequest.teamReminder.1hr" },
  { value:  4, textKey: "addRequest.teamReminder.2hr" },
  { value: 5, textKey: "addRequest.teamReminder.5hr" },
  { value: 6, textKey: "addRequest.teamReminder.24hr" },
] as const;


export interface AddRequestFormData {
  title: string;
  client_id: string;
  property_id: string;
  registered_at: string;
  overview_details: string;
  /**
   * Not submitted from this field (overview files use local state). Same key as API `attachments` /
   * `attachments.N` so server validation maps here.
   */
  attachments: string;
  /** On-site assessment instructions (sent as `instructions` on create/update). */
  instructions: string;
  /** Same keys as backend validation (`start_date`, `end_date`, …). Payload maps to `schedule_*` when sending. */
  start_date: string;
  end_date: string;
  schedule_later: boolean;
  start_time: string;
  end_time: string;
  schedule_anytime: boolean;
  assigned_team_member_ids: string[];
  email_team_when_assigned: boolean;
  team_reminder: string | number;
  has_assessment: boolean;
}

export const DEFAULT_VALUES: AddRequestFormData = {
  title: "",
  client_id: "",
  property_id: "",
  registered_at: "",
  overview_details: "",
  attachments: "",
  instructions: "",
  start_date: "",
  end_date: "",
  schedule_later: true,
  start_time: "",
  end_time: "",
  schedule_anytime: true,
  assigned_team_member_ids: [],
  email_team_when_assigned: false,
  team_reminder: 0,
  has_assessment: false,
};

export function formatRegisteredDate(locale: "en" | "ar" = "en"): string {
  return new Date().toLocaleDateString(getDisplayLocale(locale), {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatCurrency(value: number): string {
  return formatCurrencyWithProfile(value);
}
