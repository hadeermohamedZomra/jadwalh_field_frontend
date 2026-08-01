import type { FilterMultiselectOption } from "@jadwalh-field/ui";
import type { StatusPillVariant } from "@/app/components/StatusPill";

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

export const SERVICE_REQUEST_STATUS_FILTER_OPTIONS: FilterMultiselectOption[] = [
  { value: String(ServiceRequestStatusEnum.Overdue), label: "Overdue" },
  { value: String(ServiceRequestStatusEnum.Today), label: "Today" },
  { value: String(ServiceRequestStatusEnum.Unscheduled), label: "Unscheduled" },
  { value: String(ServiceRequestStatusEnum.Upcoming), label: "Upcoming" },
  { value: String(ServiceRequestStatusEnum.AssessmentComplete), label: "Assessment Complete" },
  { value: String(ServiceRequestStatusEnum.Archived), label: "Archived" },
  { value: String(ServiceRequestStatusEnum.Converted), label: "Converted" },
  { value: String(ServiceRequestStatusEnum.New), label: "New" },
];

const REQUEST_STATUS_PILL_BY_KEY: Record<number, StatusPillVariant> = {
  [ServiceRequestStatusEnum.Archived]: "default",
  [ServiceRequestStatusEnum.AssessmentComplete]: "success",
  [ServiceRequestStatusEnum.Converted]: "success",
  [ServiceRequestStatusEnum.New]: "info",
  [ServiceRequestStatusEnum.Overdue]: "danger",
  [ServiceRequestStatusEnum.Today]: "warning",
  [ServiceRequestStatusEnum.Unscheduled]: "default",
  [ServiceRequestStatusEnum.Upcoming]: "neutral",
};

/** Status pill colors for list + detail (Upcoming = gray, Done / complete = green). */
export function requestStatusPillVariant(
  statusKey: number,
  statusValue?: string,
): StatusPillVariant {
  const normalized = statusValue?.trim().toLowerCase();
  if (normalized === "upcoming") return "neutral";
  if (
    normalized === "done" ||
    normalized === "completed" ||
    normalized === "assessment complete" ||
    normalized === "assessment_complete"
  ) {
    return "success";
  }
  return REQUEST_STATUS_PILL_BY_KEY[statusKey] ?? "default";
}
