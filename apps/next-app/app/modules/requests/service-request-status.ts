import type { FilterMultiselectOption, StatusBadgeStatus } from "@jadwalh-field/ui";

export const ServiceRequestStatusEnum = {
  Archived: 1,
  AssessmentComplete: 2,
  Converted: 3,
  New: 4,
  Overdue: 5,
  Today: 6,
  Unscheduled: 7,
  Upcoming: 8,
} as const;

export type ServiceRequestStatusKey =
  (typeof ServiceRequestStatusEnum)[keyof typeof ServiceRequestStatusEnum];

const LABEL_BY_KEY: Record<ServiceRequestStatusKey, string> = {
  1: "Archived",
  2: "Assessment Complete",
  3: "Converted",
  4: "New",
  5: "Overdue",
  6: "Today",
  7: "Unscheduled",
  8: "Upcoming",
};

const BADGE_BY_KEY: Record<ServiceRequestStatusKey, StatusBadgeStatus> = {
  1: "archived",
  2: "assessment_complete",
  3: "converted",
  4: "new",
  5: "overdue",
  6: "today",
  7: "unscheduled",
  8: "upcoming",
};

export const SERVICE_REQUEST_STATUS_FILTER_OPTIONS: FilterMultiselectOption[] = (
  [
    ServiceRequestStatusEnum.Archived,
    ServiceRequestStatusEnum.AssessmentComplete,
    ServiceRequestStatusEnum.Converted,
    ServiceRequestStatusEnum.New,
    ServiceRequestStatusEnum.Overdue,
    ServiceRequestStatusEnum.Today,
    ServiceRequestStatusEnum.Unscheduled,
    ServiceRequestStatusEnum.Upcoming,
  ] as const
).map((key) => ({
  value: String(key),
  label: LABEL_BY_KEY[key],
}));
