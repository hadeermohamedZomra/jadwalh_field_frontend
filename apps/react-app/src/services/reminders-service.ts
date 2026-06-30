import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import { getAuthTenant } from "@jadwalh-field/utils";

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
    onSuccess: (_data, { id }) => {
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
