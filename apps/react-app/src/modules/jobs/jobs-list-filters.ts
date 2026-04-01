import type { FilterMultiselectOption } from "@jadwalh-field/ui";
import type { IntlShape } from "react-intl";
import { ServiceRequestStatusEnum } from "../requests/service-request-status";

/** Curated status filters for the jobs list (maps to `service_request_status_enum`). */
export function getJobsStatusFilterOptions(
  intl: IntlShape,
): FilterMultiselectOption[] {
  return [
    {
      value: String(ServiceRequestStatusEnum.Overdue),
      label: intl.formatMessage({ id: "jobs.statusFilter.late" }),
    },
    {
      value: String(ServiceRequestStatusEnum.Today),
      label: intl.formatMessage({ id: "jobs.statusFilter.today" }),
    },
    {
      value: String(ServiceRequestStatusEnum.Upcoming),
      label: intl.formatMessage({ id: "jobs.statusFilter.upcoming" }),
    },
    {
      value: String(ServiceRequestStatusEnum.Unscheduled),
      label: intl.formatMessage({ id: "jobs.statusFilter.unscheduled" }),
    },
    {
      value: String(ServiceRequestStatusEnum.Converted),
      label: intl.formatMessage({ id: "jobs.statusFilter.requiresInvoices" }),
    },
    {
      value: String(ServiceRequestStatusEnum.New),
      label: intl.formatMessage({ id: "jobs.statusFilter.active" }),
    },
    {
      value: String(ServiceRequestStatusEnum.AssessmentComplete),
      label: intl.formatMessage({ id: "jobs.statusFilter.onHold" }),
    },
    {
      value: String(ServiceRequestStatusEnum.Archived),
      label: intl.formatMessage({ id: "jobs.statusFilter.archived" }),
    },
  ];
}
