import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type {
  CalendarEvent,
  CalendarPreferences,
  CalendarPreferencesDraft,
} from "@/modules/calendar/types";
import {
  completeCalendarPreferences,
  DEFAULT_CALENDAR_PREFERENCES,
  mergeCalendarPreferencesDraft,
  normalizeCalendarPreferences,
} from "@/modules/calendar/preferences";

const CALENDAR_PREFERENCES_QUERY_KEY = ["calendar-preferences"] as const;

function memberUrl(path: string): string {
  return `${getApiBase()}/${getAuthTenant()}/member/${path}`;
}

function unwrapData<T>(body: { data?: T } | T): T {
  if (body != null && typeof body === "object" && "data" in body) {
    return (body as { data?: T }).data as T;
  }
  return body as T;
}

function normalizeEventsPayload(body: unknown): CalendarEvent[] {
  const source = unwrapData<unknown>(body);
  if (Array.isArray(source)) return source as CalendarEvent[];
  if (
    source != null &&
    typeof source === "object" &&
    Array.isArray((source as { events?: unknown }).events)
  ) {
    return (source as { events: CalendarEvent[] }).events;
  }
  return [];
}

export interface CalendarEventsParams {
  start: string;
  end: string;
}

export const calendarService = {
  /**
   * Backend contract:
   * GET /{tenant}/member/calendar-preferences
   * PATCH /{tenant}/member/calendar-preferences
   * POST /{tenant}/member/calendar-preferences/complete
   *
   * The API must scope reads/writes to the authenticated member, not the tenant
   * globally, because setup is user-wise.
   */
  async getPreferences(): Promise<CalendarPreferences> {
    const { data } = await instance.get<unknown>(
      memberUrl("calendar-preferences"),
    );
    return normalizeCalendarPreferences(unwrapData(data));
  },

  async updatePreferences(
    draft: CalendarPreferencesDraft,
  ): Promise<CalendarPreferences> {
    const { data } = await instance.patch<unknown>(
      memberUrl("calendar-preferences"),
      draft,
    );
    return normalizeCalendarPreferences(unwrapData(data));
  },

  async completePreferences(): Promise<CalendarPreferences> {
    const { data } = await instance.post<unknown>(
      memberUrl("calendar-preferences/complete"),
    );
    return completeCalendarPreferences(unwrapData(data));
  },

  async getEvents(params: CalendarEventsParams): Promise<CalendarEvent[]> {
    const { data } = await instance.get<unknown>(memberUrl("calendar/events"), {
      params,
    });
    return normalizeEventsPayload(data);
  },
};

export function useCalendarPreferences() {
  return useQuery({
    queryKey: CALENDAR_PREFERENCES_QUERY_KEY,
    queryFn: calendarService.getPreferences,
    enabled: !!getAuthTenant(),
    retry: false,
  });
}

export function useUpdateCalendarPreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: calendarService.updatePreferences,
    onMutate: async (draft) => {
      await queryClient.cancelQueries({
        queryKey: CALENDAR_PREFERENCES_QUERY_KEY,
      });
      const previous =
        queryClient.getQueryData<CalendarPreferences>(
          CALENDAR_PREFERENCES_QUERY_KEY,
        ) ?? DEFAULT_CALENDAR_PREFERENCES;
      const optimistic = mergeCalendarPreferencesDraft(previous, draft);
      queryClient.setQueryData(CALENDAR_PREFERENCES_QUERY_KEY, optimistic);
      return { previous };
    },
    onError: (_error, _draft, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          CALENDAR_PREFERENCES_QUERY_KEY,
          context.previous,
        );
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData(CALENDAR_PREFERENCES_QUERY_KEY, data);
    },
  });
}

export function useCompleteCalendarPreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: calendarService.completePreferences,
    onSuccess: (data) => {
      queryClient.setQueryData(
        CALENDAR_PREFERENCES_QUERY_KEY,
        completeCalendarPreferences(data),
      );
    },
  });
}

export function useCalendarEvents(params: CalendarEventsParams) {
  return useQuery({
    queryKey: ["calendar-events", params],
    queryFn: () => calendarService.getEvents(params),
    enabled: !!getAuthTenant(),
    retry: false,
  });
}
