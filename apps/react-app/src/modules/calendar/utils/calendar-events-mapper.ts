import type {
  CalendarEventApi,
  CalendarEventAssigneeApi,
  CalendarEventClientApi,
  CalendarReminderApi,
  CalendarUpdatePayload,
} from "@/services/calendar-events-service";
import type { UpdateReminderPayload } from "@/services/reminders-service";
import type {
  CalendarReminder,
  ScheduleVisit,
  UnscheduledVisit,
} from "../types";
import { INVOICE_REMINDER_MODULE } from "../types";

const COMPLETED_STATUS_KEY = 5;
const DEFAULT_DURATION_MINUTES = 60;

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatTimeKey(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function buildWallClockDate(
  dateStr: string | null | undefined,
  timeStr: string | null | undefined,
): Date {
  const [yearRaw, monthRaw, dayRaw] = String(dateStr ?? "").split("-");
  const [hourRaw, minuteRaw] = String(timeStr ?? "").split(":");
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  const day = Number(dayRaw);
  const hours = Number(hourRaw);
  const minutes = Number(minuteRaw);

  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

export function resolveEventSubject(title: string | null | undefined): string {
  const normalized = String(title ?? "").trim();
  if (!normalized || normalized === "0") return "";
  if (normalized.toLowerCase() === "no title") return "";
  return normalized;
}

export function hasEventSubject(subject: string | null | undefined): boolean {
  return resolveEventSubject(subject).length > 0;
}

function buildClientName(client?: CalendarEventClientApi | null): string | undefined {
  if (!client) return undefined;

  const titlePart =
    Number(client.title_key) !== 0
      ? String(client.title_value ?? "").trim()
      : "";

  const name = [titlePart, client.first_name, client.last_name]
    .filter((part) => Boolean(part && String(part).trim()))
    .join(" ")
    .trim();

  return name || undefined;
}

export function buildCalendarClientDisplayName(
  client?: CalendarEventClientApi | null,
): string {
  return buildClientName(client) ?? "";
}

function extractAssigneeId(raw: CalendarEventAssigneeApi): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw;
  }

  if (typeof raw === "string") {
    const parsed = Number(raw.trim());
    return Number.isFinite(parsed) ? parsed : null;
  }

  if (raw != null && typeof raw === "object") {
    const idRaw = raw.id ?? raw.user_id;
    if (idRaw == null) return null;
    const parsed = Number(idRaw);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function extractAssigneeName(raw: CalendarEventAssigneeApi): string | undefined {
  if (typeof raw === "string") {
    const value = raw.trim();
    if (!value) return undefined;
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? undefined : value;
  }

  if (raw != null && typeof raw === "object") {
    const directName = String(raw.name ?? raw.full_name ?? "").trim();
    if (directName) return directName;

    const composedName = [raw.first_name, raw.last_name]
      .filter((part) => Boolean(part && String(part).trim()))
      .map((part) => String(part).trim())
      .join(" ")
      .trim();

    if (composedName) return composedName;
  }

  return undefined;
}

function resolveAssignees(api: CalendarEventApi): {
  assigneeIds: number[];
  assigneeNames: string[];
} {
  const assignees = api.assignees ?? [];
  const assigneeIds: number[] = [];
  const assigneeNames: string[] = [];

  assignees.forEach((assignee) => {
    const id = extractAssigneeId(assignee);
    if (id != null && !assigneeIds.includes(id)) {
      assigneeIds.push(id);
    }

    const name = extractAssigneeName(assignee);
    if (name && !assigneeNames.includes(name)) {
      assigneeNames.push(name);
    }
  });

  return { assigneeIds, assigneeNames };
}

function resolveEventTimes(api: CalendarEventApi): {
  startTime: Date;
  endTime: Date;
  isAllDay: boolean;
} {
  const startDate = api.start_date;
  const endDate = api.end_date || api.start_date;

  if (!api.start_time) {
    const startTime = buildWallClockDate(startDate, "00:00");
    // Syncfusion requires all-day EndTime to be midnight of the *next* day,
    // not 23:59 of the same day, otherwise the event is silently dropped from
    // the all-day band in Week/Day views.
    const endDay = buildWallClockDate(endDate, "00:00");
    endDay.setDate(endDay.getDate() + 1);
    return { startTime, endTime: endDay, isAllDay: true };
  }

  const startTime = buildWallClockDate(startDate, api.start_time);
  const endTime = api.end_time
    ? buildWallClockDate(endDate, api.end_time)
    : new Date(startTime.getTime() + DEFAULT_DURATION_MINUTES * 60 * 1000);

  return { startTime, endTime, isAllDay: false };
}

function parseDurationInHours(raw: number | string | null | undefined): number | null {
  if (raw == null) return null;
  const hours = typeof raw === "string" ? Number(raw.trim()) : raw;
  if (!Number.isFinite(hours) || hours <= 0) return null;
  return hours;
}

function resolveDurationInMinutes(api: CalendarEventApi): number {
  const durationHours = parseDurationInHours(api.duration_in_hours);
  if (durationHours != null) {
    return Math.max(1, Math.round(durationHours * 60));
  }

  if (api.start_time && api.end_time) {
    const { startTime, endTime } = resolveEventTimes(api);
    const durationMs = endTime.getTime() - startTime.getTime();
    return Math.max(1, Math.round(durationMs / (60 * 1000)));
  }

  return DEFAULT_DURATION_MINUTES;
}

export function resolveUnscheduledDropDurationMinutes(
  durationInMinutes: number | null | undefined,
): number {
  if (
    durationInMinutes != null &&
    Number.isFinite(durationInMinutes) &&
    durationInMinutes > 0
  ) {
    return Math.round(durationInMinutes);
  }

  return DEFAULT_DURATION_MINUTES;
}

/** Reminder pk for Syncfusion Id and /reminders/{id} calls. */
function resolveReminderPrimaryKey(api: CalendarReminderApi): number {
  if (api.id != null && api.id > 0) {
    return api.id;
  }

  if (import.meta.env.DEV) {
    console.warn(
      "[calendar] reminder feed item missing id; falling back to module_id",
      api,
    );
  }

  return api.module_id;
}

/** Last duplicate wins — guards against repeated rows in the events feed. */
export function dedupeRemindersById(
  reminders: CalendarReminderApi[],
): CalendarReminderApi[] {
  const seen = new Map<number, CalendarReminderApi>();

  for (const reminder of reminders) {
    seen.set(resolveReminderPrimaryKey(reminder), reminder);
  }

  return [...seen.values()];
}

export function apiReminderToCalendarReminder(api: CalendarReminderApi): CalendarReminder {
  const clientName = buildCalendarClientDisplayName(api.client);
  const { assigneeIds, assigneeNames } = resolveAssignees(api);
  const reminderTitle = String(api.title ?? "").trim() || null;

  return {
    id: resolveReminderPrimaryKey(api),
    jobId: api.job_id,
    jobNumber: String(api.job_number ?? "").replace(/^#/, ""),
    title: reminderTitle,
    clientId: api.client?.id ?? 0,
    clientName,
    description: api.description ?? undefined,
    location: api.location ?? undefined,
    assigneeIds,
    assigneeNames,
    startDate: api.start_date,
    startTime: api.start_time,
    isAnytime: !api.start_time,
    // Enriched fields
    endDate: api.end_date ?? api.start_date,
    endTime: api.end_time ?? null,
    isScheduleLater: api.is_schedule_later ?? false,
    isCompleted: api.is_completed ?? false,
    moduleType: api.module_type ?? "job",
    moduleId: api.module_id,
    // module_title carries the human-readable job/request number string.
    // Prefer it over job_number because job_number can arrive as an empty string.
    moduleTitle: api.module_title || null,
    details: api.details ?? null,
  };
}

/**
 * Builds a complete UpdateReminderPayload from a CalendarReminder,
 * merging in any override fields. Used for read-modify-write PUTs when
 * only one dimension changes (e.g. drag/drop or assignee change).
 */
export function reminderToUpdatePayload(
  reminder: CalendarReminder,
  overrides: Partial<UpdateReminderPayload>,
): UpdateReminderPayload {
  const base: UpdateReminderPayload = {
    details: reminder.details ?? null,
    start_date: reminder.startDate,
    end_date: reminder.endDate ?? reminder.startDate,
    start_time: reminder.startTime,
    end_time: reminder.endTime ?? null,
    is_any_time: reminder.isAnytime,
    is_schedule_later: reminder.isScheduleLater ?? false,
    user_ids: reminder.assigneeIds,
  };

  return { ...base, ...overrides };
}

/** Merge a successful PUT payload back into the in-memory CalendarReminder model. */
export function applyUpdatePayloadToCalendarReminder(
  reminder: CalendarReminder,
  payload: UpdateReminderPayload,
  assigneeNames?: string[],
): CalendarReminder {
  const nextDetails = payload.details ?? reminder.details ?? null;

  return {
    ...reminder,
    details: nextDetails,
    description: nextDetails ?? reminder.description,
    startDate: payload.start_date ?? reminder.startDate,
    endDate: payload.end_date ?? reminder.endDate ?? reminder.startDate,
    startTime: payload.start_time,
    endTime: payload.end_time,
    isAnytime: payload.is_any_time,
    isScheduleLater: payload.is_schedule_later,
    assigneeIds: payload.user_ids ?? reminder.assigneeIds,
    assigneeNames: assigneeNames ?? reminder.assigneeNames,
  };
}

export function apiReminderToScheduleVisit(api: CalendarReminderApi): ScheduleVisit {
  const { startTime, endTime, isAllDay } = resolveEventTimes(api);
  const reminder = apiReminderToCalendarReminder(api);
  const clientName = reminder.clientName;
  const jobLabel = reminder.jobNumber ? `#${reminder.jobNumber}` : "";
  const subject =
    resolveEventSubject(api.title) ||
    [clientName, jobLabel].filter(Boolean).join(" ").trim();

  return {
    Id: resolveReminderPrimaryKey(api),
    Module: INVOICE_REMINDER_MODULE,
    JobId: api.module_id,
    Subject: subject,
    StartTime: startTime,
    EndTime: endTime,
    DurationInMinutes: resolveDurationInMinutes(api),
    IsAllDay: isAllDay,
    Description: api.description ?? undefined,
    Assignees: reminder.assigneeNames,
    AssigneeIds: reminder.assigneeIds,
    RequesterName: clientName || undefined,
    DetailsMessage: api.description ?? undefined,
    Location: api.location ?? undefined,
    IsCompleted: reminder.isCompleted ?? false,
    Reminder: reminder,
  };
}

export function apiReminderToUnscheduledVisit(
  api: CalendarReminderApi,
): UnscheduledVisit {
  const reminder = apiReminderToCalendarReminder(api);
  const clientName = reminder.clientName;
  const jobLabel = reminder.jobNumber ? `#${reminder.jobNumber}` : "";
  const subject =
    resolveEventSubject(api.title) ||
    [clientName, jobLabel].filter(Boolean).join(" ").trim();
  const assigneeLabel =
    reminder.assigneeNames.join(", ") || clientName || undefined;

  return {
    Id: resolveReminderPrimaryKey(api),
    Module: INVOICE_REMINDER_MODULE,
    JobId: api.module_id,
    Subject: subject,
    DurationInMinutes: resolveDurationInMinutes(api),
    IsAllDay: true,
    Description: api.description ?? api.details ?? undefined,
    AssigneeName: assigneeLabel,
    Reminder: reminder,
  };
}

export function apiEventToScheduleVisit(api: CalendarEventApi): ScheduleVisit {
  const { startTime, endTime, isAllDay } = resolveEventTimes(api);
  const requesterName = buildClientName(api.client);
  const { assigneeIds, assigneeNames } = resolveAssignees(api);

  return {
    Id: api.module_id,
    Module: api.module,
    JobId:
      api.job_id != null
        ? Number(api.job_id)
        : api.parent_job_id != null
          ? Number(api.parent_job_id)
          : undefined,
    Subject: resolveEventSubject(api.title),
    StartTime: startTime,
    EndTime: endTime,
    DurationInMinutes: resolveDurationInMinutes(api),
    IsAllDay: isAllDay,
    Description: api.description ?? undefined,
    Assignees: assigneeNames,
    AssigneeIds: assigneeIds,
    RequesterName: requesterName,
    DetailsMessage: api.description ?? undefined,
    Location: api.location ?? undefined,
    IsCompleted: api.status_key === COMPLETED_STATUS_KEY,
  };
}

export function apiEventToUnscheduledVisit(api: CalendarEventApi): UnscheduledVisit {
  return {
    Id: api.module_id,
    Module: api.module,
    JobId:
      api.job_id != null
        ? Number(api.job_id)
        : api.parent_job_id != null
          ? Number(api.parent_job_id)
          : undefined,
    Subject: resolveEventSubject(api.title),
    DurationInMinutes: resolveDurationInMinutes(api),
    IsAllDay: !api.start_time,
    Description: api.description ?? undefined,
    AssigneeName: buildClientName(api.client),
  };
}

export interface ScheduleVisitUpdateOptions {
  is_schedule_later: boolean;
  is_any_time: boolean;
  duration_in_hours?: number;
}

function visitDurationInHours(visit: ScheduleVisit): number {
  if (!visit.IsAllDay) {
    const durationMs = visit.EndTime.getTime() - visit.StartTime.getTime();
    if (durationMs > 0) {
      const minutes = Math.max(1, Math.round(durationMs / (60 * 1000)));
      return minutes / 60;
    }
  }

  return DEFAULT_DURATION_MINUTES / 60;
}

function resolvePayloadDurationInHours(
  visit: ScheduleVisit,
  options: ScheduleVisitUpdateOptions,
): number {
  const override = parseDurationInHours(options.duration_in_hours);
  if (override != null) {
    return override;
  }

  return visitDurationInHours(visit);
}

export function scheduleVisitToUpdatePayload(
  visit: ScheduleVisit,
  options: ScheduleVisitUpdateOptions,
): CalendarUpdatePayload {
  if (options.is_schedule_later) {
    return {
      module: visit.Module,
      module_id: visit.Id,
      start_date: null,
      start_time: null,
      end_date: null,
      end_time: null,
      is_schedule_later: true,
      is_any_time: options.is_any_time,
      duration_in_hours: resolvePayloadDurationInHours(visit, options),
    };
  }

  // All-day EndTime is stored as midnight of the next day so that Syncfusion
  // renders it correctly. When writing back to the API we subtract 1ms to
  // recover the correct calendar end-date (e.g. Jun-05 00:00 → Jun-04).
  const endDateForApi = visit.IsAllDay
    ? formatDateKey(new Date(visit.EndTime.getTime() - 1))
    : formatDateKey(visit.EndTime);

  const payload: CalendarUpdatePayload = {
    module: visit.Module,
    module_id: visit.Id,
    start_date: formatDateKey(visit.StartTime),
    start_time: visit.IsAllDay ? null : formatTimeKey(visit.StartTime),
    end_date: endDateForApi,
    end_time: visit.IsAllDay ? null : formatTimeKey(visit.EndTime),
    is_schedule_later: false,
    is_any_time: options.is_any_time,
  };

  if (options.is_any_time) {
    payload.duration_in_hours = resolvePayloadDurationInHours(visit, options);
  }

  return payload;
}

export function unscheduledVisitToScheduleVisit(
  visit: UnscheduledVisit,
  startTime: Date,
  endTime: Date,
  isAllDay: boolean,
): ScheduleVisit {
  return {
    Id: visit.Id,
    Module: visit.Module,
    JobId: visit.JobId,
    Subject: visit.Subject,
    StartTime: startTime,
    EndTime: endTime,
    DurationInMinutes: visit.DurationInMinutes,
    IsAllDay: isAllDay,
    Description: visit.Description,
    Assignees: visit.AssigneeName ? [visit.AssigneeName] : [],
    RequesterName: visit.AssigneeName,
    DetailsMessage: visit.Description,
    Reminder: visit.Reminder,
  };
}
