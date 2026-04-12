export const MAX_IMAGES = 3;
export const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

export const TEAM_REMINDER_OPTIONS = [
  { value: "none", textKey: "addRequest.teamReminder.none" },
  { value: "at_start", textKey: "addRequest.teamReminder.atStart" },
  { value: "30_min", textKey: "addRequest.teamReminder.30min" },
  { value: "1_hr", textKey: "addRequest.teamReminder.1hr" },
  { value: "2_hr", textKey: "addRequest.teamReminder.2hr" },
  { value: "5_hr", textKey: "addRequest.teamReminder.5hr" },
  { value: "24_hr", textKey: "addRequest.teamReminder.24hr" },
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
  team_reminder: string;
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
  team_reminder: "none",
  has_assessment: false,
};

/** BCP 47 tags: avoid `ar-US` — it often keeps Latin month names; `ar-SA` matches typical Arabic Gregorian formatting. */
function registeredDateLocaleTag(locale: "en" | "ar"): string {
  return locale === "ar" ? "ar-SA" : "en-US";
}

export function formatRegisteredDate(locale: "en" | "ar" = "en"): string {
  return new Date().toLocaleDateString(registeredDateLocaleTag(locale), {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
}
