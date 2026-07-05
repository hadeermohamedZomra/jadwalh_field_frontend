import type { ScheduleVisit, UnscheduledVisit } from "../types";
import { INVOICE_REMINDER_MODULE } from "../types";

export type CalendarEventDetailsTarget =
  | {
      source: "visit";
      visitId: string;
      jobId: string;
    }
  | {
      source: "request";
      requestId: string;
    };

export function isCalendarDetailsModule(module: string | undefined): boolean {
  if (!module) return false;
  const normalized = module.trim().toLowerCase();
  return normalized === "visit" || normalized === "service_request";
}

function normalizedModule(module: string | undefined): string {
  return String(module ?? "").trim().toLowerCase();
}

export function resolveScheduleVisitFromEventData(
  data: Record<string, unknown> | ScheduleVisit | undefined,
  scheduledVisits: ScheduleVisit[],
): ScheduleVisit | undefined {
  if (!data) return undefined;

  const embedded = data as ScheduleVisit;
  if (
    embedded.Module === INVOICE_REMINDER_MODULE &&
    embedded.Reminder != null
  ) {
    return embedded;
  }

  const rawId = data.Id ?? data.id ?? data.module_id;
  const numericId = Number(rawId);
  if (Number.isFinite(numericId)) {
    const invoiceReminder = scheduledVisits.find(
      (visit) =>
        visit.Module === INVOICE_REMINDER_MODULE &&
        visit.Reminder?.id === numericId,
    );
    if (invoiceReminder) return invoiceReminder;

    const fromList = scheduledVisits.find((visit) => visit.Id === numericId);
    if (fromList) return fromList;
  }

  const moduleRaw = data.Module ?? data.module;
  const jobIdRaw = data.JobId ?? data.job_id ?? data.jobId ?? data.parent_job_id;

  return {
    ...(data as ScheduleVisit),
    Id: Number.isFinite(numericId) ? numericId : Number((data as ScheduleVisit).Id),
    Module: String(moduleRaw ?? (data as ScheduleVisit).Module ?? ""),
    JobId:
      jobIdRaw != null && Number.isFinite(Number(jobIdRaw))
        ? Number(jobIdRaw)
        : (data as ScheduleVisit).JobId,
  };
}

export function scheduleVisitToDetailsTarget(
  visit: ScheduleVisit,
): CalendarEventDetailsTarget | null {
  if (!isCalendarDetailsModule(visit.Module)) return null;

  if (normalizedModule(visit.Module) === "service_request") {
    return {
      source: "request",
      requestId: String(visit.Id),
    };
  }

  const jobId = visit.JobId;
  if (jobId == null || !Number.isFinite(Number(jobId))) {
    return null;
  }

  return {
    source: "visit",
    visitId: String(visit.Id),
    jobId: String(jobId),
  };
}

export function unscheduledVisitToDetailsTarget(
  visit: UnscheduledVisit,
): CalendarEventDetailsTarget | null {
  if (!isCalendarDetailsModule(visit.Module)) return null;

  if (normalizedModule(visit.Module) === "service_request") {
    return {
      source: "request",
      requestId: String(visit.Id),
    };
  }

  const jobId = visit.JobId;
  if (jobId == null || !Number.isFinite(Number(jobId))) {
    return null;
  }

  return {
    source: "visit",
    visitId: String(visit.Id),
    jobId: String(jobId),
  };
}
