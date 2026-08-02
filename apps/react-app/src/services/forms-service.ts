import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import { getAuthTenant } from "@jadwalh-field/utils";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getBackendErrorMessage } from "@/utils/form-errors";

export type FormType = "request" | "job_booking" | "assessment_booking";

export interface FormListItem {
  id: number;
  title: string;
  type: FormType;
  is_default: boolean;
  is_active: boolean;
  description?: string;
  form_pages_enabled?: boolean;
  service_area_enabled?: boolean;
  service_area_radius_km?: number;
  efficient_scheduling_enabled?: boolean;
  drive_time_limit_enabled?: boolean;
  drive_time_limit_minutes?: number;
  fixed_buffer_time_enabled?: boolean;
  fixed_buffer_time_minutes?: number;
  require_assessment_approval?: boolean;
}

export interface FormCreatePayload {
  title: string;
  type: FormType;
  description?: string;
  form_pages_enabled?: boolean;
  service_area_enabled?: boolean;
  service_area_radius_km?: number;
  efficient_scheduling_enabled?: boolean;
  drive_time_limit_enabled?: boolean;
  drive_time_limit_minutes?: number;
  fixed_buffer_time_enabled?: boolean;
  fixed_buffer_time_minutes?: number;
  require_assessment_approval?: boolean;
}

export interface FormUpdatePayload {
  title?: string;
}

const formsUrl = () => `${getApiBase()}/${getAuthTenant()}/member/settings/forms`;
const formUrl = (id: number | string) => `${formsUrl()}/${id}`;
const formSetDefaultUrl = (id: number | string) => `${formUrl(id)}/set-default`;
const formToggleActiveUrl = (id: number | string) => `${formUrl(id)}/toggle-active`;

// ── Mock in-memory store ──────────────────────────────────────────────

let nextId = 100;
let mockForms: FormListItem[] = [
  { id: 1, title: "General Request", type: "request", is_default: true, is_active: true },
  { id: 2, title: "Emergency Request", type: "request", is_default: false, is_active: true },
  { id: 3, title: "Standard Booking", type: "job_booking", is_default: true, is_active: true },
  { id: 4, title: "Express Booking", type: "job_booking", is_default: false, is_active: false },
  { id: 5, title: "Recurring Booking", type: "job_booking", is_default: false, is_active: true },
  { id: 6, title: "Maintenance Request", type: "request", is_default: false, is_active: true },
];

function mockList(): FormListItem[] {
  return [...mockForms];
}

function mockGet(id: number): FormListItem | undefined {
  return mockForms.find((f) => f.id === id);
}

function mockCreate(payload: FormCreatePayload): FormListItem {
  const newForm: FormListItem = {
    id: nextId++,
    title: payload.title,
    type: payload.type,
    is_default: false,
    is_active: true,
    description: payload.description,
    form_pages_enabled: payload.form_pages_enabled,
    service_area_enabled: payload.service_area_enabled,
    service_area_radius_km: payload.service_area_radius_km,
    efficient_scheduling_enabled: payload.efficient_scheduling_enabled,
    drive_time_limit_enabled: payload.drive_time_limit_enabled,
    drive_time_limit_minutes: payload.drive_time_limit_minutes,
    fixed_buffer_time_enabled: payload.fixed_buffer_time_enabled,
    fixed_buffer_time_minutes: payload.fixed_buffer_time_minutes,
    require_assessment_approval: payload.require_assessment_approval,
  };
  mockForms = [...mockForms, newForm];
  return newForm;
}

function mockUpdate(id: number, payload: FormUpdatePayload): FormListItem {
  mockForms = mockForms.map((f) =>
    f.id === id ? { ...f, ...payload } : f,
  );
  return mockGet(id)!;
}

function mockDelete(id: number): void {
  mockForms = mockForms.filter((f) => f.id !== id);
}

function mockSetDefault(id: number): FormListItem {
  const target = mockGet(id);
  if (!target) throw new Error("Form not found");
  mockForms = mockForms.map((f) =>
    f.type === target.type
      ? { ...f, is_default: f.id === id }
      : f,
  );
  return mockGet(id)!;
}

function mockToggleActive(id: number): FormListItem {
  mockForms = mockForms.map((f) =>
    f.id === id ? { ...f, is_active: !f.is_active } : f,
  );
  return mockGet(id)!;
}

// ── Service (calls mock store) ────────────────────────────────────────

export const formsService = {
  async list(): Promise<FormListItem[]> {
    try {
      const { data } = await instance.get<{ data: FormListItem[] }>(formsUrl());
      const items = data?.data ?? (Array.isArray(data) ? data : []);
      if (items.length > 0) {
        mockForms = items.map(normalizeFormListItem);
        return [...mockForms];
      }
    } catch {
      // fall through to mock data
    }
    return mockList();
  },

  async get(id: number | string): Promise<FormListItem> {
    const numId = Number(id);
    try {
      const { data } = await instance.get<{ data: FormListItem } | FormListItem>(
        formUrl(id),
      );
      const raw = (data as { data?: FormListItem })?.data ?? data;
      if (raw && typeof raw === "object") {
        const item = normalizeFormListItem(raw);
        const idx = mockForms.findIndex((f) => f.id === item.id);
        if (idx >= 0) {
          mockForms = mockForms.map((f, i) => (i === idx ? item : f));
        } else {
          mockForms = [...mockForms, item];
        }
        return item;
      }
    } catch {
      // fall through to mock store
    }
    const found = mockGet(numId);
    if (!found) throw new Error("Form not found");
    return { ...found };
  },

  async create(payload: FormCreatePayload): Promise<FormListItem> {
    try {
      const { data } = await instance.post<{ data: FormListItem }>(formsUrl(), payload);
      const item = data?.data ?? data;
      return normalizeFormListItem(item);
    } catch {
      return mockCreate(payload);
    }
  },

  async update(id: number | string, payload: FormUpdatePayload): Promise<FormListItem> {
    const numId = Number(id);
    try {
      const { data } = await instance.put<{ data: FormListItem }>(formUrl(id), payload);
      const item = data?.data ?? data;
      return normalizeFormListItem(item);
    } catch {
      return mockUpdate(numId, payload);
    }
  },

  async delete(id: number | string): Promise<void> {
    const numId = Number(id);
    try {
      await instance.delete(formUrl(id));
    } catch {
      mockDelete(numId);
    }
  },

  async setDefault(id: number | string): Promise<FormListItem> {
    const numId = Number(id);
    try {
      const { data } = await instance.put<{ data: FormListItem }>(formSetDefaultUrl(id));
      const item = data?.data ?? data;
      return normalizeFormListItem(item);
    } catch {
      return mockSetDefault(numId);
    }
  },

  async toggleActive(id: number | string): Promise<FormListItem> {
    const numId = Number(id);
    try {
      const { data } = await instance.put<{ data: FormListItem }>(formToggleActiveUrl(id));
      const item = data?.data ?? data;
      return normalizeFormListItem(item);
    } catch {
      return mockToggleActive(numId);
    }
  },
};

function normalizeFormListItem(raw: unknown): FormListItem {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = typeof r.id === "number" ? r.id : Number(r.id) || 0;
  const rawType = String(r.type ?? "");
  let type: FormType = "request";
  if (rawType === "job_booking") type = "job_booking";
  else if (rawType === "assessment_booking") type = "assessment_booking";
  return {
    id,
    title: String(r.title ?? ""),
    type,
    is_default: r.is_default === true || r.is_default === 1,
    is_active: r.is_active === true || r.is_active === 1,
    description: r.description != null ? String(r.description) : undefined,
    form_pages_enabled: r.form_pages_enabled != null ? r.form_pages_enabled === true || r.form_pages_enabled === 1 : undefined,
    service_area_enabled: r.service_area_enabled != null ? r.service_area_enabled === true || r.service_area_enabled === 1 : undefined,
    service_area_radius_km: r.service_area_radius_km != null ? Number(r.service_area_radius_km) : undefined,
    efficient_scheduling_enabled: r.efficient_scheduling_enabled != null ? r.efficient_scheduling_enabled === true || r.efficient_scheduling_enabled === 1 : undefined,
    drive_time_limit_enabled: r.drive_time_limit_enabled != null ? r.drive_time_limit_enabled === true || r.drive_time_limit_enabled === 1 : undefined,
    drive_time_limit_minutes: r.drive_time_limit_minutes != null ? Number(r.drive_time_limit_minutes) : undefined,
    fixed_buffer_time_enabled: r.fixed_buffer_time_enabled != null ? r.fixed_buffer_time_enabled === true || r.fixed_buffer_time_enabled === 1 : undefined,
    fixed_buffer_time_minutes: r.fixed_buffer_time_minutes != null ? Number(r.fixed_buffer_time_minutes) : undefined,
    require_assessment_approval: r.require_assessment_approval != null ? r.require_assessment_approval === true || r.require_assessment_approval === 1 : undefined,
  };
}

// ── Hooks ─────────────────────────────────────────────────────────────

export function useGetForms() {
  return useQuery({
    queryKey: ["settings", "forms"],
    queryFn: () => formsService.list(),
    enabled: !!getAuthTenant(),
  });
}

export function useGetForm(id: number | string | null) {
  return useQuery({
    queryKey: ["settings", "forms", id],
    queryFn: () => formsService.get(id!),
    enabled: !!getAuthTenant() && id != null,
  });
}

export function useCreateForm() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: FormCreatePayload) => formsService.create(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["settings", "forms"] });
      toast.success(intl.formatMessage({ id: "settings.requestsBookings.formCreated" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) || intl.formatMessage({ id: "auth.errorGeneric" }),
      );
    },
  });
}

export function useUpdateForm() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: FormUpdatePayload & { id: number | string }) =>
      formsService.update(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["settings", "forms"] });
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) || intl.formatMessage({ id: "auth.errorGeneric" }),
      );
    },
  });
}

export function useDeleteForm() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number | string) => formsService.delete(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["settings", "forms"] });
      toast.success(intl.formatMessage({ id: "deletedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) || intl.formatMessage({ id: "auth.errorGeneric" }),
      );
    },
  });
}

export function useSetFormDefault() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number | string) => formsService.setDefault(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["settings", "forms"] });
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) || intl.formatMessage({ id: "auth.errorGeneric" }),
      );
    },
  });
}

export function useToggleFormActive() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number | string) => formsService.toggleActive(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["settings", "forms"] });
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) || intl.formatMessage({ id: "auth.errorGeneric" }),
      );
    },
  });
}
