import { useMemo } from "react";
import {
  useGetCalendarEvents,
  useUpdateCalendarEvent,
} from "@/services/calendar-events-service";
import {
  apiEventToScheduleVisit,
  apiEventToUnscheduledVisit,
} from "../utils/calendar-events-mapper";
import { buildEventCountByDay } from "../utils/month-day-badge";
import type {
  CalendarAppliedFilters,
  CalendarVisibleRange,
  ScheduleVisit,
  UnscheduledVisit,
} from "../types";
import type { GetCalendarEventsParams } from "@/services/calendar-events-service";

export interface CalendarEventsData {
  scheduledVisits: ScheduleVisit[];
  unscheduledVisits: UnscheduledVisit[];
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

  const scheduledVisits = useMemo(
    () => (calendarEventsData?.events ?? []).map(apiEventToScheduleVisit),
    [calendarEventsData],
  );

  const unscheduledVisits = useMemo(
    () => (calendarEventsData?.unscheduled ?? []).map(apiEventToUnscheduledVisit),
    [calendarEventsData],
  );

  const eventCountByDay = useMemo(
    () => buildEventCountByDay(scheduledVisits),
    [scheduledVisits],
  );

  const isLoading = isCalendarEventsLoading || isCalendarEventsFetching;

  return {
    scheduledVisits,
    unscheduledVisits,
    eventCountByDay,
    isLoading,
    updateCalendarEvent,
  };
}
