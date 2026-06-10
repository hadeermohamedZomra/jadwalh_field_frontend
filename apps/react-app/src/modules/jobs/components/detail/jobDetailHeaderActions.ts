import { JobsStatusEnum } from "@/modules/jobs/jobs-list-filters";

export type JobDetailHeaderActionGroup =
  | "archived"
  | "requiresInvoicing"
  | "actionRequired"
  | "scheduled"
  | "default";

export function resolveJobDetailHeaderActionGroup(
  statusKey: number | undefined,
): JobDetailHeaderActionGroup {
  switch (statusKey) {
    case JobsStatusEnum.Archived:
      return "archived";
    case JobsStatusEnum["Requires Invoices"]:
      return "requiresInvoicing";
    case JobsStatusEnum["Action Required"]:
      return "actionRequired";
    case JobsStatusEnum.Late:
    case JobsStatusEnum.Today:
    case JobsStatusEnum.Upcoming:
    case JobsStatusEnum.Unscheduled:
      return "scheduled";
    default:
      return "default";
  }
}

export type JobDetailHeaderMainActionId =
  | "reopenJob"
  | "createInvoice"
  | "scheduleVisit";

export type JobDetailHeaderMoreActionId =
  | "createInvoice"
  | "closeJob"
  | "reopenJob"
  | "edit"
  | "delete";

export interface JobDetailHeaderActionContext {
  /** When false, show Reopen Job instead of Close Job in the more menu. */
  jobIsOpen: boolean;
}

function pickRawBoolLike(
  raw: Record<string, unknown>,
  keys: string[],
): boolean | undefined {
  for (const key of keys) {
    const value = raw[key];
    if (typeof value === "boolean") return value;
    if (value === 1 || value === "1") return true;
    if (value === 0 || value === "0") return false;
  }
  return undefined;
}

function pickStatusLabel(
  raw: Record<string, unknown> | undefined,
  statusLabel?: string,
): string {
  if (statusLabel?.trim()) return statusLabel.trim();
  if (!raw) return "";
  for (const key of ["status_value", "status", "status_label", "statusLabel"]) {
    const value = raw[key];
    if (value != null && String(value).trim()) return String(value).trim();
  }
  return "";
}

function isClosedStatusLabel(label: string): boolean {
  const normalized = label.trim().toLowerCase();
  if (!normalized) return false;
  return normalized.includes("closed") || normalized.includes("مغلق");
}

/** Whether the job is closed (inverse of open for header actions). */
export function isJobClosedFromDetail(
  raw: Record<string, unknown> | undefined,
  statusKey?: number,
  statusLabel?: string,
): boolean {
  if (raw) {
    const closedFlag = pickRawBoolLike(raw, ["is_closed", "isClosed"]);
    if (closedFlag !== undefined) return closedFlag;

    const openFlag = pickRawBoolLike(raw, [
      "is_open",
      "isOpen",
      "is_open_job",
      "open_job",
      "open",
    ]);
    if (openFlag === false) return true;
    if (openFlag === true) return false;
  }

  const label = pickStatusLabel(raw, statusLabel);
  if (isClosedStatusLabel(label)) return true;

  if (statusKey === JobsStatusEnum["On Hold"]) return true;
  if (statusKey === JobsStatusEnum.Archived) return true;

  return false;
}

/** Reads open/closed from job detail API fields and status label. */
export function readJobIsOpenFromDetailRaw(
  raw: Record<string, unknown> | undefined,
  statusKey?: number,
  statusLabel?: string,
): boolean {
  return !isJobClosedFromDetail(raw, statusKey, statusLabel);
}

function closeOrReopenMoreAction(
  jobIsOpen: boolean,
): "closeJob" | "reopenJob" {
  return jobIsOpen ? "closeJob" : "reopenJob";
}

export function jobDetailHeaderMainActionId(
  group: JobDetailHeaderActionGroup,
): JobDetailHeaderMainActionId | null {
  switch (group) {
    case "archived":
      return "reopenJob";
    case "requiresInvoicing":
      return "createInvoice";
    case "actionRequired":
      return "scheduleVisit";
    case "scheduled":
    case "default":
      return null;
    default:
      return null;
  }
}

export function jobDetailHeaderMoreActionIds(
  group: JobDetailHeaderActionGroup,
  { jobIsOpen }: JobDetailHeaderActionContext,
): JobDetailHeaderMoreActionId[] {
  switch (group) {
    case "archived":
      return ["createInvoice"];
    case "requiresInvoicing": {
      const actions: JobDetailHeaderMoreActionId[] = [
        closeOrReopenMoreAction(jobIsOpen),
      ];
      if (jobIsOpen) actions.push("edit");
      actions.push("delete");
      return actions;
    }
    case "actionRequired": {
      const actions: JobDetailHeaderMoreActionId[] = [
        closeOrReopenMoreAction(jobIsOpen),
        "createInvoice",
      ];
      if (jobIsOpen) actions.push("edit");
      actions.push("delete");
      return actions;
    }
    case "scheduled":
    case "default":
      return [
        closeOrReopenMoreAction(jobIsOpen),
        "createInvoice",
        "edit",
        "delete",
      ];
    default:
      return [];
  }
}

export const JOB_DETAIL_HEADER_MAIN_LABEL: Record<
  JobDetailHeaderMainActionId,
  string
> = {
  reopenJob: "jobs.detail.reopenJob",
  createInvoice: "jobs.detail.actionCreateInvoice",
  scheduleVisit: "jobs.detail.actionScheduleVisit",
};

export const JOB_DETAIL_HEADER_MORE_LABEL: Record<
  JobDetailHeaderMoreActionId,
  string
> = {
  createInvoice: "jobs.detail.actionCreateInvoice",
  closeJob: "jobs.detail.actionCloseJob",
  reopenJob: "jobs.detail.reopenJob",
  edit: "jobs.detail.edit",
  delete: "requests.details.delete",
};
