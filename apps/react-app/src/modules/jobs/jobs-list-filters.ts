import type { FilterSelectOption } from "@jadwalh-field/ui";
import type { IntlShape } from "react-intl";

export const JobsStatusEnum = {
  Late: 1,
  Today: 2,
  Upcoming: 3,
  Unscheduled: 4,
  "Requires Invoices": 5,
  Active: 6,
  "On Hold": 7,
  Archived: 8,
  "Action Required": 9,
} as const;

export const VisitsStatusEnum = {
  All: "",
  Overdue: 1,
  Today: 2,
  Upcoming: 4,
  Completed: 5,
  Incompleted: 0,
  Unscheduled: 3,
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
      value: String(JobsStatusEnum["Requires Invoices"]),
      label: intl.formatMessage({ id: "jobs.statusFilter.requiresInvoices" }),
    },
    {
      value: String(JobsStatusEnum.Active),
      label: intl.formatMessage({ id: "jobs.statusFilter.active" }),
    },
    {
      value: String(JobsStatusEnum["On Hold"]),
      label: intl.formatMessage({ id: "jobs.statusFilter.onHold" }),
    },
    {
      value: String(JobsStatusEnum.Archived),
      label: intl.formatMessage({ id: "jobs.statusFilter.archived" }),
    },
    {
      value: String(JobsStatusEnum["Action Required"]),
      label: intl.formatMessage({ id: "jobs.statusFilter.actionRequired" }),
    },  
  ];
}

export function getVisitsStatusFilterOptions(
  intl: IntlShape,
): FilterSelectOption[] {
  return [
    {
      value: String(VisitsStatusEnum.All),
      label: intl.formatMessage({ id: "jobs.visits.statusFilter.all" }),
    },
    {
      value: String(VisitsStatusEnum.Overdue),
      label: intl.formatMessage({ id: "jobs.visits.statusFilter.overdue" }),
    },
    {
      value: String(VisitsStatusEnum.Today),
      label: intl.formatMessage({ id: "jobs.visits.statusFilter.today" }),
    },
    {
      value: String(VisitsStatusEnum.Upcoming),
      label: intl.formatMessage({ id: "jobs.visits.statusFilter.upcoming" }),
    },
    {
      value: String(VisitsStatusEnum.Completed),
      label: intl.formatMessage({ id: "jobs.visits.statusFilter.completed" }),
    },
    {
      value: String(VisitsStatusEnum.Incompleted),
      label: intl.formatMessage({ id: "jobs.visits.statusFilter.incompleted" }),
    },
    {
      value: String(VisitsStatusEnum.Unscheduled),
      label: intl.formatMessage({ id: "jobs.visits.statusFilter.unscheduled" }),
    },
  ];
}

export interface JobsListOverviewCounts {
  ending_soon: number;
  late: number;
  invoicing: number;
  action_required: number;
  unscheduled: number;
}

const EMPTY_JOBS_OVERVIEW_COUNTS: JobsListOverviewCounts = {
  ending_soon: 0,
  late: 0,
  invoicing: 0,
  action_required: 0,
  unscheduled: 0,
};

/** Overview counts derived from loaded list rows (`statusKey`), recalculated as pages load. */
export function countJobsOverviewFromList(
  items: ReadonlyArray<{ statusKey: number }>,
): JobsListOverviewCounts {
  const stats: JobsListOverviewCounts = { ...EMPTY_JOBS_OVERVIEW_COUNTS };
  for (const item of items) {
    switch (item.statusKey) {
      case JobsStatusEnum.Upcoming:
        stats.ending_soon++;
        break;
      case JobsStatusEnum.Late:
        stats.late++;
        break;
      case JobsStatusEnum["Requires Invoices"]:
        stats.invoicing++;
        break;
      case JobsStatusEnum["Action Required"]:
        stats.action_required++;
        break;
      case JobsStatusEnum.Unscheduled:
        stats.unscheduled++;
        break;
      default:
        break;
    }
  }
  return stats;
}
