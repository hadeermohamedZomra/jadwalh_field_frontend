import { useMemo } from "react";
import {
  useGetCalendarEvents,
  useUpdateCalendarEvent,
} from "@/services/calendar-events-service";
import {
  apiEventToScheduleVisit,
  apiEventToUnscheduledVisit,
  apiReminderToScheduleVisit,
  apiReminderToUnscheduledVisit,
  dedupeRemindersById,
} from "../utils/calendar-events-mapper";
import { buildEventCountByDay } from "../utils/month-day-badge";
import type {
  CalendarAppliedFilters,
  CalendarReminder,
  CalendarVisibleRange,
  ScheduleVisit,
  UnscheduledVisit,
} from "../types";
import type { GetCalendarEventsParams } from "@/services/calendar-events-service";

export interface CalendarEventsData {
  scheduledVisits: ScheduleVisit[];
  unscheduledVisits: UnscheduledVisit[];
  invoiceReminders: CalendarReminder[];
  eventCountByDay: Map<string, number>;
  isLoading: boolean;
  updateCalendarEvent: ReturnType<typeof useUpdateCalendarEvent>;
}

function buildEventsQueryParams(
  dateRange: CalendarVisibleRange,
  filters: CalendarAppliedFilters,
): GetCalendarEventsParams {
  const params: GetCalendarEventsParams = {
    start_date: dateRange.start_date,
    end_date: dateRange.end_date,
  };

  if (filters.types.length > 0) {
    params.type = filters.types;
  }

  if (filters.statuses.length > 0) {
    params.status = filters.statuses;
  }

  if (filters.userIds.length > 0) {
    params.user_ids = filters.userIds;
  }

  return params;
}

function dedupeUnscheduledVisitsById(
  visits: UnscheduledVisit[],
): UnscheduledVisit[] {
  const seen = new Map<number, UnscheduledVisit>();

  for (const visit of visits) {
    seen.set(visit.Id, visit);
  }

  return [...seen.values()];
}

export function useCalendarEvents(
  dateRange: CalendarVisibleRange,
  appliedFilters: CalendarAppliedFilters,
): CalendarEventsData {
  const updateCalendarEvent = useUpdateCalendarEvent();
  const queryParams = useMemo(
    () => buildEventsQueryParams(dateRange, appliedFilters),
    [dateRange, appliedFilters],
  );
  const {
    data: calendarEventsData,
    isLoading: isCalendarEventsLoading,
    isFetching: isCalendarEventsFetching,
  } = useGetCalendarEvents(queryParams);

  const normalizedReminders = useMemo(
    () => dedupeRemindersById(calendarEventsData?.reminders ?? []),
    [calendarEventsData?.reminders],
  );

  const scheduledEvents = useMemo(
    () => (calendarEventsData?.events ?? []).map(apiEventToScheduleVisit),
    [calendarEventsData],
  );

  const reminderVisits = useMemo(
    () =>
      normalizedReminders
        // Reminders set to "schedule later" have no start_date and cannot be
        // placed on the calendar grid — they belong in the unscheduled panel.
        .filter((reminder) => !reminder.is_schedule_later && !!reminder.start_date)
        .map(apiReminderToScheduleVisit),
    [normalizedReminders],
  );

  const scheduledVisits = useMemo(
    () => [...scheduledEvents, ...reminderVisits],
    [scheduledEvents, reminderVisits],
  );

  const invoiceReminders = useMemo(
    () =>
      reminderVisits
        .map((visit) => visit.Reminder)
        .filter((reminder): reminder is CalendarReminder => reminder != null),
    [reminderVisits],
  );

  const unscheduledVisits = useMemo(() => {
    const fromApi = (calendarEventsData?.unscheduled ?? []).map(
      apiEventToUnscheduledVisit,
    );
    const scheduleLaterReminders = normalizedReminders
      .filter((reminder) => reminder.is_schedule_later)
      .map(apiReminderToUnscheduledVisit);

    return dedupeUnscheduledVisitsById([...fromApi, ...scheduleLaterReminders]);
  }, [calendarEventsData?.unscheduled, normalizedReminders]);

  const eventCountByDay = useMemo(
    () => buildEventCountByDay(scheduledVisits),
    [scheduledVisits],
  );

  const isLoading = isCalendarEventsLoading || isCalendarEventsFetching;

  return {
    scheduledVisits,
    unscheduledVisits,
    invoiceReminders,
    eventCountByDay,
    isLoading,
    updateCalendarEvent,
  };
}
