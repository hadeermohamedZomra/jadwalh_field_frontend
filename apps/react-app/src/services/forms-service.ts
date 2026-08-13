import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import { getAuthTenant } from "@jadwalh-field/utils";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getBackendErrorMessage } from "@/utils/form-errors";

export type FormType = "request" | "job_booking" | "assessment_booking";

export interface FormListItem {
  id: number;
  uuid?: string;
  /** Absolute public share URL from the forms list/detail API. */
  share_url?: string;
  title: string;
  type: FormType;
  is_default: boolean;
  is_active: boolean;
  description?: string | null;
  form_pages_enabled?: boolean;
  service_area_enabled?: boolean;
  service_area_radius_km?: number;
  efficient_scheduling_enabled?: boolean;
  drive_time_limit_enabled?: boolean;
  drive_time_limit_minutes?: number;
  fixed_buffer_time_enabled?: boolean;
  fixed_buffer_time_minutes?: number;
  require_assessment_approval?: boolean | null;
}

export interface FormServiceAreaConfig {
  is_enabled: boolean;
  latitude?: number | null;
  longitude?: number | null;
  diameter_km?: number | null;
}

export interface FormEfficientSchedulingConfig {
  is_enabled: boolean;
  mode?: string | null;
  drive_time_minutes?: number | null;
  buffer_minutes?: number | null;
}

export interface FormQuestionOptionDetail {
  id?: number;
  label?: string;
  value?: string;
  title?: string;
  lead_source_id?: number;
  sort_order?: number;
}

export interface FormQuestionDetail {
  id: number;
  type: string;
  title: string;
  sort_order?: number;
  is_required?: boolean;
  is_deletable?: boolean;
  settings?: unknown;
  options?: FormQuestionOptionDetail[];
  products?: unknown[];
  bookable_users?: unknown[];
}

export interface FormSectionDetail {
  id: number;
  key?: string;
  title: string;
  section_type?: string;
  sort_order?: number;
  is_deletable?: boolean;
  settings?: Record<string, unknown> | null;
  questions: FormQuestionDetail[];
}

export interface FormDetail extends FormListItem {
  description?: string | null;
  require_assessment_approval?: boolean | null;
  service_area?: FormServiceAreaConfig | null;
  efficient_scheduling?: FormEfficientSchedulingConfig | null;
  sections: FormSectionDetail[];
}

export interface FormCreatePayload {
  title: string;
  type: FormType;
  description?: string | null;
  form_pages_enabled?: boolean | null;
  require_assessment_approval?: boolean | null;
  service_area?: FormServiceAreaConfig | null;
  efficient_scheduling?: FormEfficientSchedulingConfig | null;
}

export interface FormUpdatePayload {
  title: string;
  type: FormType;
  description?: string | null;
  form_pages_enabled?: boolean | null;
  require_assessment_approval?: boolean | null;
  service_area?: FormServiceAreaConfig | null;
  efficient_scheduling?: FormEfficientSchedulingConfig | null;
}

export interface FormStructureQuestionOptionPayload {
  id?: number | null;
  label: string;
  lead_source_id?: number;
  sort_order?: number;
}

export interface FormStructureQuestionPayload {
  id?: number | null;
  type: string;
  title: string;
  sort_order?: number;
  is_required: boolean;
  is_deletable?: boolean;
  settings?: unknown;
  options?: FormStructureQuestionOptionPayload[];
  product_ids?: number[];
  bookable_user_ids?: number[];
}

export interface FormStructureSectionPayload {
  id?: number | null;
  key?: string | null;
  title: string;
  section_type: string;
  sort_order?: number;
  is_deletable: boolean;
  settings?: Record<string, unknown> | null;
  questions: FormStructureQuestionPayload[];
}

export interface FormStructureSettingsPayload {
  title?: string;
  type?: FormType;
  is_default?: boolean;
  description?: string | null;
  form_pages_enabled?: boolean | null;
  require_assessment_approval?: boolean | null;
  service_area?: FormServiceAreaConfig | null;
  efficient_scheduling?: FormEfficientSchedulingConfig | null;
  booking_availability?: {
    earliest_business_days?: number | null;
    interval_minutes?: number | null;
  } | null;
}

export interface FormStructurePayload {
  sections: FormStructureSectionPayload[];
  settings?: FormStructureSettingsPayload;
}

const formsUrl = () => `${getApiBase()}/${getAuthTenant()}/member/forms`;
const formUrl = (id: number | string) => `${formsUrl()}/${id}`;
const formSetDefaultUrl = (id: number | string) => `${formUrl(id)}/set-default`;
const formToggleActiveUrl = (id: number | string) => `${formUrl(id)}/active`;
const formStructureUrl = (id: number | string) => `${formUrl(id)}/structure`;

// ── Service ───────────────────────────────────────────────────────────

export const formsService = {
  async list(): Promise<FormListItem[]> {
    const { data } = await instance.get<{ data: FormListItem[] } | FormListItem[]>(formsUrl());
    const items = (data as { data?: FormListItem[] })?.data ?? data;
    return (Array.isArray(items) ? items : []).map(normalizeFormListItem);
  },

  async get(id: number | string): Promise<FormDetail> {
    const { data } = await instance.get<{ data: FormDetail } | FormDetail>(formUrl(id));
    return normalizeFormDetail((data as { data?: FormDetail })?.data ?? data);
  },

  async create(payload: FormCreatePayload): Promise<FormListItem> {
    const { data } = await instance.post<{ data: FormListItem } | FormListItem>(formsUrl(), payload);
    return normalizeFormListItem((data as { data?: FormListItem })?.data ?? data);
  },

  // async update(id: number | string, payload: FormUpdatePayload): Promise<FormListItem> {
  //   const { data } = await instance.put<{ data: FormListItem } | FormListItem>(formUrl(id), payload);
  //   return normalizeFormListItem((data as { data?: FormListItem })?.data ?? data);
  // },

  async updateStructure(id: number | string, payload: FormStructurePayload): Promise<void> {
    await instance.put(formStructureUrl(id), payload);
  },

  async delete(id: number | string): Promise<void> {
    await instance.delete(formUrl(id));
  },

  async setDefault(id: number | string): Promise<FormListItem> {
    const { data } = await instance.post<{ data: FormListItem } | FormListItem>(formSetDefaultUrl(id));
    return normalizeFormListItem((data as { data?: FormListItem })?.data ?? data);
  },


  async toggleActive(id: number | string): Promise<FormListItem> {
    const { data } = await instance.patch<{ data: FormListItem } | FormListItem>(formToggleActiveUrl(id));
    return normalizeFormListItem((data as { data?: FormListItem })?.data ?? data);
  },
};

function normalizeFormListItem(raw: unknown): FormListItem {
  const r = (raw ?? {}) as Record<string, unknown>;
  const rawId = r.id ?? r.form_id;
  const id = typeof rawId === "number" ? rawId : Number(rawId) || 0;
  const rawType = String(r.type ?? "");
  let type: FormType = "request";
  if (rawType === "job_booking") type = "job_booking";
  else if (rawType === "assessment_booking") type = "assessment_booking";
  return {
    id,
    uuid: r.uuid != null && String(r.uuid).trim() !== "" ? String(r.uuid).trim() : undefined,
    share_url: (() => {
      const rawUrl = r.share_url ?? r.public_url ?? r.public_form_url ?? r.form_url;
      if (rawUrl == null) return undefined;
      const trimmed = String(rawUrl).trim();
      return trimmed !== "" ? trimmed : undefined;
    })(),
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

export function normalizeFormDetail(raw: unknown): FormDetail {
  const r = (raw ?? {}) as Record<string, unknown>;
  const base = normalizeFormListItem(r);
  const serviceAreaRaw = (r.service_area ?? null) as Record<string, unknown> | null;
  const efficientRaw = (r.efficient_scheduling ?? null) as Record<string, unknown> | null;
  const serviceArea: FormServiceAreaConfig | null = serviceAreaRaw
    ? {
        is_enabled: serviceAreaRaw.is_enabled === true || serviceAreaRaw.is_enabled === 1,
        latitude: serviceAreaRaw.latitude != null ? Number(serviceAreaRaw.latitude) : null,
        longitude: serviceAreaRaw.longitude != null ? Number(serviceAreaRaw.longitude) : null,
        diameter_km: serviceAreaRaw.diameter_km != null ? Number(serviceAreaRaw.diameter_km) : null,
      }
    : null;
  const efficientScheduling: FormEfficientSchedulingConfig | null = efficientRaw
    ? {
        is_enabled: efficientRaw.is_enabled === true || efficientRaw.is_enabled === 1,
        mode: efficientRaw.mode != null ? String(efficientRaw.mode) : null,
        drive_time_minutes:
          efficientRaw.drive_time_minutes != null ? Number(efficientRaw.drive_time_minutes) : null,
        buffer_minutes:
          efficientRaw.buffer_minutes != null ? Number(efficientRaw.buffer_minutes) : null,
      }
    : null;
  const sectionsRaw = Array.isArray(r.sections)
    ? (r.sections as Record<string, unknown>[])
    : [];

  return {
    ...base,
    description: r.description != null ? String(r.description) : null,
    service_area_enabled: serviceArea?.is_enabled ?? base.service_area_enabled,
    efficient_scheduling_enabled:
      efficientScheduling?.is_enabled ?? base.efficient_scheduling_enabled,
    require_assessment_approval:
      r.require_assessment_approval != null
        ? r.require_assessment_approval === true || r.require_assessment_approval === 1
        : null,
    service_area: serviceArea,
    efficient_scheduling: efficientScheduling,
    sections: sectionsRaw.map((secRaw) => {
      const questionsRaw = Array.isArray(secRaw.questions)
        ? (secRaw.questions as Record<string, unknown>[])
        : [];
      return {
        id: typeof secRaw.id === "number" ? secRaw.id : Number(secRaw.id) || 0,
        key: secRaw.key != null ? String(secRaw.key) : undefined,
        title: String(secRaw.title ?? ""),
        section_type: secRaw.section_type != null ? String(secRaw.section_type) : undefined,
        sort_order: secRaw.sort_order != null ? Number(secRaw.sort_order) : undefined,
        is_deletable:
          secRaw.is_deletable != null
            ? secRaw.is_deletable === true || secRaw.is_deletable === 1
            : undefined,
        settings:
          secRaw.settings != null ? (secRaw.settings as Record<string, unknown>) : null,
        questions: questionsRaw.map((qRaw) => {
          const optionsRaw = Array.isArray(qRaw.options)
            ? (qRaw.options as Record<string, unknown>[])
            : [];
          return {
            id: typeof qRaw.id === "number" ? qRaw.id : Number(qRaw.id) || 0,
            type: String(qRaw.type ?? ""),
            title: String(qRaw.title ?? ""),
            sort_order: qRaw.sort_order != null ? Number(qRaw.sort_order) : undefined,
            is_required: qRaw.is_required === true || qRaw.is_required === 1,
            is_deletable:
              qRaw.is_deletable != null
                ? qRaw.is_deletable === true || qRaw.is_deletable === 1
                : undefined,
            settings: qRaw.settings ?? undefined,
            options: optionsRaw.map((oRaw) => ({
              id: typeof oRaw.id === "number" ? oRaw.id : Number(oRaw.id) || undefined,
              label: oRaw.label != null ? String(oRaw.label) : undefined,
              value: oRaw.value != null ? String(oRaw.value) : undefined,
              title: oRaw.title != null ? String(oRaw.title) : undefined,
              lead_source_id:
                oRaw.lead_source_id != null &&
                Number.isFinite(Number(oRaw.lead_source_id)) &&
                Number(oRaw.lead_source_id) > 0
                  ? Number(oRaw.lead_source_id)
                  : undefined,
            })),
            products: Array.isArray(qRaw.products) ? qRaw.products : [],
            bookable_users: Array.isArray(qRaw.bookable_users) ? qRaw.bookable_users : [],
          };
        }),
      };
    }),
  };
}

// ── Public form service (no auth required) ────────────────────────────

const publicFormsUrl = (uuid: string) => `${getApiBase()}/public/forms/${uuid}`;
const publicFormSubmitUrl = (uuid: string) => `${publicFormsUrl(uuid)}/submit`;

export interface PublicFormSubmissionPayload {
  answers: Record<string, unknown>;
  postal_code?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  location_address?: string | null;
}

export const publicFormsService = {
  async get(uuid: string): Promise<FormDetail> {
    const { data } = await instance.get<{ data: FormDetail } | FormDetail>(
      publicFormsUrl(uuid),
    );
    return normalizeFormDetail((data as { data?: FormDetail })?.data ?? data);
  },

  async submit(uuid: string, payload: PublicFormSubmissionPayload): Promise<void> {
    await instance.post(publicFormSubmitUrl(uuid), payload);
  },
};

export function useGetPublicForm(uuid: string | undefined) {
  return useQuery({
    queryKey: ["public", "forms", uuid],
    queryFn: () => publicFormsService.get(uuid!),
    enabled: !!uuid,
  });
}

export function useSubmitPublicForm(uuid: string | undefined) {
  return useMutation({
    mutationFn: (payload: PublicFormSubmissionPayload) =>
      publicFormsService.submit(uuid!, payload),
  });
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
  return useMutation({
    mutationFn: (payload: FormCreatePayload) => formsService.create(payload),
    onSuccess: () => {
      toast.success(intl.formatMessage({ id: "settings.requestsBookings.formCreated" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) || intl.formatMessage({ id: "auth.errorGeneric" }),
      );
    },
  });
}

// export function useUpdateForm() {
//   const intl = useIntl();
//   const queryClient = useQueryClient();
//   return useMutation({
//     mutationFn: ({ id, ...payload }: FormUpdatePayload & { id: number | string }) =>
//       formsService.update(id, payload),
//     onSuccess: () => {
//       void queryClient.invalidateQueries({ queryKey: ["settings", "forms"] });
//       toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
//     },
//     onError: (error: unknown) => {
//       toast.error(
//         getBackendErrorMessage(error) || intl.formatMessage({ id: "auth.errorGeneric" }),
//       );
//     },
//   });
// }

export function useUpdateFormStructure() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: FormStructurePayload & { id: number | string }) =>
      formsService.updateStructure(id, payload),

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
    onMutate: async (id: number | string) => {
      await queryClient.cancelQueries({ queryKey: ["settings", "forms"] });
      const previous = queryClient.getQueryData<FormListItem[]>(["settings", "forms"]);
      if (previous) {
        queryClient.setQueryData<FormListItem[]>(
          ["settings", "forms"],
          previous.map((form) =>
            form.id === id ? { ...form, is_active: !form.is_active } : form,
          ),
        );
      }
      return { previous };
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<FormListItem[]>(["settings", "forms"], (current) =>
        (current ?? []).map((form) =>
          form.id === updated.id ? { ...form, is_active: updated.is_active } : form,
        ),
      );
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData<FormListItem[]>(["settings", "forms"], context.previous);
      }
      toast.error(
        getBackendErrorMessage(error) || intl.formatMessage({ id: "auth.errorGeneric" }),
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["settings", "forms"] });
    },
  });
}
