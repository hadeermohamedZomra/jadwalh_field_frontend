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
import type { CalendarVisibleRange, ScheduleVisit, UnscheduledVisit } from "../types";

export interface CalendarEventsData {
  scheduledVisits: ScheduleVisit[];
  unscheduledVisits: UnscheduledVisit[];
  eventCountByDay: Map<string, number>;
  isLoading: boolean;
  updateCalendarEvent: ReturnType<typeof useUpdateCalendarEvent>;
}

export function useCalendarEvents(dateRange: CalendarVisibleRange): CalendarEventsData {
  const updateCalendarEvent = useUpdateCalendarEvent();
  const {
    data: calendarEventsData,
    isLoading: isCalendarEventsLoading,
    isFetching: isCalendarEventsFetching,
  } = useGetCalendarEvents(dateRange);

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
