import type { FilterSelectOption } from "@jadwalh-field/ui";
import type { IntlShape } from "react-intl";

export const JobsStatusEnum = {
  Late: 1,
  Today: 2,
  Upcoming: 3,
  Unscheduled: 4,
  'Requires Invoices': 5,
  Active: 6,
  'On Hold': 7,
  Archived: 8,
} as const;


/** Curated status filters for the jobs list (maps to `service_request_status_enum`). */
export function getJobsStatusFilterOptions(
  intl: IntlShape,
): FilterSelectOption[] {
  return [
    {
      value: "",
      label: intl.formatMessage({ id: "jobs.statusFilterAll" }),
    },
    {
      value: String(JobsStatusEnum.Late),
      label: intl.formatMessage({ id: "jobs.statusFilter.late" }),
    },
    {
      value: String(JobsStatusEnum.Today),
      label: intl.formatMessage({ id: "jobs.statusFilter.today" }),
    },
    {
      value: String(JobsStatusEnum.Upcoming),
      label: intl.formatMessage({ id: "jobs.statusFilter.upcoming" }),
    },
    {
      value: String(JobsStatusEnum.Unscheduled),
      label: intl.formatMessage({ id: "jobs.statusFilter.unscheduled" }),
    },
    {
      value: String(JobsStatusEnum['Requires Invoices']),
      label: intl.formatMessage({ id: "jobs.statusFilter.requiresInvoices" }),
    },
    {
      value: String(JobsStatusEnum.Active),
      label: intl.formatMessage({ id: "jobs.statusFilter.active" }),
    },
    {
      value: String(JobsStatusEnum['On Hold']),
      label: intl.formatMessage({ id: "jobs.statusFilter.onHold" }),
    },
    {
      value: String(JobsStatusEnum.Archived),
      label: intl.formatMessage({ id: "jobs.statusFilter.archived" }),
    },
  ];
}
