import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import { getAuthTenant } from "@jadwalh-field/utils";
import type {
  CalendarEventStatusFilter,
  CalendarEventTypeFilter,
} from "@/modules/calendar/types";
import { buildCalendarEventsQueryParams } from "./calendar-events-query-params";

export interface CalendarEventClientApi {
  id: number;
  title_key?: number | null;
  title_value?: string | null;
  status_key?: number | null;
  status_value?: string | null;
  first_name?: string | null;
  last_name?: string | null;
}

export type CalendarEventAssigneeApi =
  | number
  | string
  | {
      id?: number | string;
      user_id?: number | string;
      name?: string | null;
      first_name?: string | null;
      last_name?: string | null;
      full_name?: string | null;
    };

export interface CalendarEventApi {
  module_id: number;
  module: string;
  /** Parent job id when `module` is `visit`. */
  job_id?: number | null;
  /** Alternate parent job reference from API. */
  parent_job_id?: number | null;
  title: string;
  start_date: string;
  end_date: string;
  start_time: string | null;
  end_time: string | null;
  status_key?: number | null;
  status_value?: string | null;
  client?: CalendarEventClientApi | null;
  location?: string | null;
  description?: string | null;
  assignees?: CalendarEventAssigneeApi[];
  is_schedule_later?: boolean;
  /** Duration in hours for unscheduled / anytime events. */
  duration_in_hours?: number | null;
}

/** Invoice reminder item returned alongside calendar events. */
export interface CalendarReminderApi extends CalendarEventApi {
  /** The reminder's own primary key — use this for /reminders/{id} calls. */
  id?: number;
  job_id: number;
  job_number: string;
  /** The underlying module (job | service_request) this reminder belongs to. */
  module_type?: string | null;
  /** Human-readable title/number of the parent module (e.g. job number string). */
  module_title?: string | null;
  // end_date, end_time and is_schedule_later are inherited from CalendarEventApi.
  is_completed?: boolean;
  details?: string | null;
}

export interface CalendarEventsMeta {
  start_date: string;
  end_date: string;
  timezone: string;
}

export interface CalendarEventsData {
  events: CalendarEventApi[];
  unscheduled: CalendarEventApi[];
  reminders: CalendarReminderApi[];
}

export interface CalendarEventsResponse {
  data: CalendarEventsData;
  meta: CalendarEventsMeta;
}

export type CalendarUpdateModule = "service_request" | "visit" | string;

export interface CalendarUpdatePayload {
  module: CalendarUpdateModule;
  module_id: number;
  start_date: string | null;
  start_time: string | null;
  end_date: string | null;
  end_time: string | null;
  is_schedule_later: boolean;
  is_any_time: boolean;
  /** Required when `is_any_time` or `is_schedule_later` is true. */
  duration_in_hours?: number;
}

export interface GetCalendarEventsParams {
  start_date: string;
  end_date: string;
  type?: CalendarEventTypeFilter[];
  status?: CalendarEventStatusFilter[];
  user_ids?: number[];
}

export const calendarEventsQueryKey = (params?: GetCalendarEventsParams) =>
  ["calendar", "events", params] as const;

const getCalendarEventsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/calendar/events`;

const getCalendarUpdateUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/calendar/update`;

function unwrapEventsBody(body: unknown): CalendarEventsData {
  let current: unknown = body;

  for (let depth = 0; depth < 4; depth += 1) {
    if (current != null && typeof current === "object" && !Array.isArray(current)) {
      const record = current as Record<string, unknown>;

      if ("events" in record || "unscheduled" in record || "reminders" in record) {
        return {
          events: Array.isArray(record.events)
            ? (record.events as CalendarEventApi[])
            : [],
          unscheduled: Array.isArray(record.unscheduled)
            ? (record.unscheduled as CalendarEventApi[])
            : [],
          reminders: Array.isArray(record.reminders)
            ? (record.reminders as CalendarReminderApi[])
            : [],
        };
      }

      if ("data" in record && record.data != null) {
        current = record.data;
        continue;
      }
    }

    break;
  }

  return { events: [], unscheduled: [], reminders: [] };
}

function unwrapEventsMeta(body: unknown): CalendarEventsMeta | undefined {
  if (body == null || typeof body !== "object" || Array.isArray(body)) {
    return undefined;
  }

  const record = body as Record<string, unknown>;
  const meta = record.meta;

  if (meta == null || typeof meta !== "object" || Array.isArray(meta)) {
    return undefined;
  }

  const metaRecord = meta as Record<string, unknown>;

  return {
    start_date: String(metaRecord.start_date ?? ""),
    end_date: String(metaRecord.end_date ?? ""),
    timezone: String(metaRecord.timezone ?? ""),
  };
}

export async function getCalendarEvents(
  params: GetCalendarEventsParams,
): Promise<CalendarEventsData & { meta?: CalendarEventsMeta }> {
  const query = buildCalendarEventsQueryParams(params);
  const { data } = await instance.get<CalendarEventsResponse>(
    `${getCalendarEventsUrl()}?${query.toString()}`,
  );

  const eventsData = unwrapEventsBody(data);
  const meta = unwrapEventsMeta(data);

  return meta ? { ...eventsData, meta } : eventsData;
}

export async function updateCalendarEvent(
  payload: CalendarUpdatePayload,
): Promise<unknown> {
  const { data } = await instance.put(getCalendarUpdateUrl(), payload);
  return data;
}

export function patchCalendarEventsCache(
  queryClient: QueryClient,
  updater: (current: CalendarEventsData) => CalendarEventsData,
) {
  queryClient
    .getQueriesData<CalendarEventsData & { meta?: CalendarEventsMeta }>({
      queryKey: ["calendar", "events"],
    })
    .forEach(([queryKey, cached]) => {
      if (!cached) return;

      queryClient.setQueryData(queryKey, {
        ...cached,
        ...updater({
          events: cached.events ?? [],
          unscheduled: cached.unscheduled ?? [],
          reminders: cached.reminders ?? [],
        }),
      });
    });
}

function findApiEvent(
  collections: CalendarEventApi[][],
  payload: CalendarUpdatePayload,
): CalendarEventApi | undefined {
  for (const collection of collections) {
    const match = collection.find(
      (event) =>
        event.module_id === payload.module_id && event.module === payload.module,
    );
    if (match) return match;
  }

  return undefined;
}

function applyOptimisticCalendarUpdate(
  current: CalendarEventsData,
  payload: CalendarUpdatePayload,
): CalendarEventsData {
  const existing =
    findApiEvent([current.events, current.unscheduled], payload) ??
    ({
      module_id: payload.module_id,
      module: payload.module,
      title: "",
      start_date: payload.start_date ?? "",
      end_date: payload.end_date ?? "",
      start_time: payload.start_time,
      end_time: payload.end_time,
      is_schedule_later: payload.is_schedule_later,
    } satisfies CalendarEventApi);

  const nextEvent: CalendarEventApi = {
    ...existing,
    start_date: payload.start_date ?? existing.start_date,
    end_date: payload.end_date ?? existing.end_date,
    start_time: payload.start_time,
    end_time: payload.end_time,
    is_schedule_later: payload.is_schedule_later,
  };

  const withoutEvent = (items: CalendarEventApi[]) =>
    items.filter(
      (event) =>
        !(
          event.module_id === payload.module_id && event.module === payload.module
        ),
    );

  if (payload.is_schedule_later) {
    return {
      events: withoutEvent(current.events),
      unscheduled: [...withoutEvent(current.unscheduled), nextEvent],
      // Preserve reminders so the optimistic event update doesn't drop them.
      reminders: current.reminders,
    };
  }

  return {
    events: [...withoutEvent(current.events), nextEvent],
    unscheduled: withoutEvent(current.unscheduled),
    // Preserve reminders so the optimistic event update doesn't drop them.
    reminders: current.reminders,
  };
}

export function useGetCalendarEvents(params?: GetCalendarEventsParams) {
  return useQuery({
    queryKey: calendarEventsQueryKey(params),
    queryFn: () => getCalendarEvents(params as GetCalendarEventsParams),
    enabled: !!getAuthTenant() && !!params?.start_date && !!params?.end_date,
  });
}

export function useUpdateCalendarEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateCalendarEvent,
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ["calendar", "events"] });

      const previousEntries = queryClient.getQueriesData<
        CalendarEventsData & { meta?: CalendarEventsMeta }
      >({ queryKey: ["calendar", "events"] });

      patchCalendarEventsCache(queryClient, (current) =>
        applyOptimisticCalendarUpdate(current, payload),
      );

      return { previousEntries };
    },
    onError: (_error, _payload, context) => {
      context?.previousEntries?.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data);
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["calendar", "events"] });
    },
  });
}
