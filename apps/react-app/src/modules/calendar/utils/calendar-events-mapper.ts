import type {
  CalendarEventApi,
  CalendarEventAssigneeApi,
  CalendarEventClientApi,
  CalendarUpdatePayload,
} from "@/services/calendar-events-service";
import type {
  CalendarEventColor,
  ScheduleVisit,
  UnscheduledVisit,
} from "../types";

export const STATUS_COLOR_MAP: Record<string, CalendarEventColor> = {
  overdue: "orange",
  upcoming: "blue",
  completed: "green",
  complete: "green",
  "in progress": "yellow",
};

const COMPLETED_STATUS_KEY = 5;
const DEFAULT_DURATION_MINUTES = 60;

function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTimeKey(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function buildWallClockDate(dateStr: string, timeStr: string): Date {
  const [yearRaw, monthRaw, dayRaw] = dateStr.split("-");
  const [hourRaw, minuteRaw] = timeStr.split(":");
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  const day = Number(dayRaw);
  const hours = Number(hourRaw);
  const minutes = Number(minuteRaw);

  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

function buildClientName(client?: CalendarEventClientApi | null): string | undefined {
  if (!client) return undefined;

  const name = [client.title_value, client.first_name, client.last_name]
    .filter((part) => Boolean(part && String(part).trim()))
    .join(" ")
    .trim();

  return name || undefined;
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

function resolveStatusColor(
  statusKey?: number | null,
  statusValue?: string | null,
): CalendarEventColor {
  if (statusKey === COMPLETED_STATUS_KEY) {
    return "green";
  }

  const normalized = String(statusValue ?? "")
    .trim()
    .toLowerCase();

  return STATUS_COLOR_MAP[normalized] ?? "slate";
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
    const endTime = buildWallClockDate(endDate, "23:59");
    return { startTime, endTime, isAllDay: true };
  }

  const startTime = buildWallClockDate(startDate, api.start_time);
  const endTime = api.end_time
    ? buildWallClockDate(endDate, api.end_time)
    : new Date(startTime.getTime() + DEFAULT_DURATION_MINUTES * 60 * 1000);

  return { startTime, endTime, isAllDay: false };
}

function resolveDurationInMinutes(api: CalendarEventApi): number {
  if (api.start_time && api.end_time) {
    const { startTime, endTime } = resolveEventTimes(api);
    const durationMs = endTime.getTime() - startTime.getTime();
    return Math.max(1, Math.round(durationMs / (60 * 1000)));
  }

  return DEFAULT_DURATION_MINUTES;
}

export function apiEventToScheduleVisit(api: CalendarEventApi): ScheduleVisit {
  const { startTime, endTime, isAllDay } = resolveEventTimes(api);
  const requesterName = buildClientName(api.client);
  const { assigneeIds, assigneeNames } = resolveAssignees(api);

  return {
    Id: api.module_id,
    Module: api.module,
    Subject: api.title,
    StartTime: startTime,
    EndTime: endTime,
    IsAllDay: isAllDay,
    Description: api.description ?? undefined,
    Assignees: assigneeNames,
    AssigneeIds: assigneeIds,
    RequesterName: requesterName,
    DetailsMessage: api.description ?? undefined,
    Location: api.location ?? undefined,
    IsCompleted: api.status_key === COMPLETED_STATUS_KEY,
    Color: resolveStatusColor(api.status_key, api.status_value),
  };
}

export function apiEventToUnscheduledVisit(api: CalendarEventApi): UnscheduledVisit {
  return {
    Id: api.module_id,
    Module: api.module,
    Subject: api.title,
    DurationInMinutes: resolveDurationInMinutes(api),
    IsAllDay: !api.start_time,
    Description: api.description ?? undefined,
    AssigneeName: buildClientName(api.client),
  };
}

export interface ScheduleVisitUpdateOptions {
  is_schedule_later: boolean;
  is_any_time: boolean;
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
      is_any_time: false,
    };
  }

  return {
    module: visit.Module,
    module_id: visit.Id,
    start_date: formatDateKey(visit.StartTime),
    start_time: visit.IsAllDay ? null : formatTimeKey(visit.StartTime),
    end_date: formatDateKey(visit.EndTime),
    end_time: visit.IsAllDay ? null : formatTimeKey(visit.EndTime),
    is_schedule_later: false,
    is_any_time: options.is_any_time,
  };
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
    Subject: visit.Subject,
    StartTime: startTime,
    EndTime: endTime,
    IsAllDay: isAllDay,
    Description: visit.Description,
    Assignees: visit.AssigneeName ? [visit.AssigneeName] : [],
    RequesterName: visit.AssigneeName,
    DetailsMessage: visit.Description,
  };
}
