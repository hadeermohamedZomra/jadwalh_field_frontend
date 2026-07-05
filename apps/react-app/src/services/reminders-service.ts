import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import { getAuthTenant } from "@jadwalh-field/utils";
import {
  patchCalendarEventsCache,
  type CalendarReminderApi,
} from "./calendar-events-service";

// ─── Response shapes ────────────────────────────────────────────────────────

export interface ReminderAddress {
  id: number;
  title?: string | null;
  street?: string | null;
  city?: string | null;
  province?: string | null;
  short_address?: string | null;
}

export interface ReminderClient {
  id: number;
  title_key?: number | null;
  title_value?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
  phone_country_code?: string | null;
  phone_national_number?: string | null;
  addresses: ReminderAddress[];
}

export interface ReminderAssignee {
  id: number;
  first_name?: string | null;
  last_name?: string | null;
  image?: string | null;
}

export interface ReminderViewResource {
  id: number;
  title: string;
  details?: string | null;
  is_completed: boolean;
  start_date: string;
  start_time: string | null;
  end_date: string;
  end_time: string | null;
  is_schedule_later: boolean;
  is_any_time: boolean;
  module_type: "job" | "service_request" | string;
  module_id: number;
  module_title?: string | null;
  client: ReminderClient;
  location?: string | null;
  assignees: ReminderAssignee[];
}

// ─── Request shapes ──────────────────────────────────────────────────────────

export interface UpdateReminderPayload {
  details?: string | null;
  start_date: string | null;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  is_any_time: boolean;
  is_schedule_later: boolean;
  user_ids?: number[] | null;
}

export interface SavedReminderUpdate {
  reminderId: number;
  payload: UpdateReminderPayload;
}

// ─── URL helpers ──────────────────────────────────────────────────────────────

const getReminderUrl = (id: number) =>
  `${getApiBase()}/${getAuthTenant()}/member/reminders/${id}`;

const getReminderViewUrl = (id: number) =>
  `${getApiBase()}/${getAuthTenant()}/member/reminders/view/${id}`;

// ─── Query key ────────────────────────────────────────────────────────────────

export const reminderViewQueryKey = (id: number) =>
  ["reminder", "view", id] as const;

// ─── Fetch ────────────────────────────────────────────────────────────────────

async function getReminderView(id: number): Promise<ReminderViewResource> {
  // The endpoint normally wraps the resource in { data }, but tolerate an
  // unwrapped resource too.
  const { data } = await instance.get<
    { data?: ReminderViewResource } & Partial<ReminderViewResource>
  >(getReminderViewUrl(id));

  return (data.data ?? data) as ReminderViewResource;
}

export function useGetReminderView(
  id: number | null | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: reminderViewQueryKey(id ?? 0),
    queryFn: () => getReminderView(id!),
    enabled:
      !!getAuthTenant() &&
      id != null &&
      id > 0 &&
      (options?.enabled ?? true),
  });
}

// ─── Update ───────────────────────────────────────────────────────────────────

async function updateReminder(
  id: number,
  payload: UpdateReminderPayload,
): Promise<unknown> {
  const { data } = await instance.put(getReminderUrl(id), payload);
  return data;
}

function reminderMatchesId(
  reminder: CalendarReminderApi,
  reminderId: number,
): boolean {
  return (
    reminder.id === reminderId ||
    (reminder.id == null && reminder.module_id === reminderId)
  );
}

function applyOptimisticReminderUpdate(
  reminder: CalendarReminderApi,
  reminderId: number,
  payload: UpdateReminderPayload,
): CalendarReminderApi {
  if (!reminderMatchesId(reminder, reminderId)) {
    return reminder;
  }

  const assignees =
    payload.user_ids != null
      ? payload.user_ids.map((userId) => userId)
      : reminder.assignees;

  return {
    ...reminder,
    details: payload.details ?? reminder.details,
    description: payload.details ?? reminder.description,
    start_date: payload.start_date ?? reminder.start_date,
    end_date: payload.end_date ?? reminder.end_date,
    start_time: payload.start_time,
    end_time: payload.end_time,
    is_schedule_later: payload.is_schedule_later,
    assignees,
  };
}

function patchReminderViewCache(
  queryClient: ReturnType<typeof useQueryClient>,
  reminderId: number,
  payload: UpdateReminderPayload,
) {
  queryClient.setQueryData<ReminderViewResource>(
    reminderViewQueryKey(reminderId),
    (current) => {
      if (!current) return current;

      const assignees =
        payload.user_ids != null
          ? payload.user_ids.map((userId) => {
              const existing = current.assignees.find(
                (assignee) => assignee.id === userId,
              );
              return (
                existing ?? {
                  id: userId,
                  first_name: null,
                  last_name: null,
                }
              );
            })
          : current.assignees;

      return {
        ...current,
        details: payload.details ?? current.details,
        start_date: payload.start_date ?? current.start_date,
        end_date: payload.end_date ?? current.end_date,
        start_time: payload.start_time,
        end_time: payload.end_time,
        is_any_time: payload.is_any_time,
        is_schedule_later: payload.is_schedule_later,
        assignees,
      };
    },
  );
}

export function useUpdateReminder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: UpdateReminderPayload;
    }) => updateReminder(id, payload),
    onSuccess: (_data, { id, payload }) => {
      patchCalendarEventsCache(queryClient, (current) => ({
        ...current,
        reminders: current.reminders.map((reminder) =>
          applyOptimisticReminderUpdate(reminder, id, payload),
        ),
      }));
      patchReminderViewCache(queryClient, id, payload);

      void queryClient.invalidateQueries({ queryKey: ["calendar", "events"] });
      void queryClient.invalidateQueries({
        queryKey: reminderViewQueryKey(id),
      });
    },
  });
}

// ─── Delete ───────────────────────────────────────────────────────────────────

async function deleteReminder(id: number): Promise<unknown> {
  const { data } = await instance.delete(getReminderUrl(id));
  return data;
}

export function useDeleteReminder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteReminder(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["calendar", "events"] });
    },
  });
}
