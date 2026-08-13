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
  is_enabled: boolean | null;
  latitude?: number | null;
  longitude?: number | null;
  diameter_km?: number | null;
}

export interface FormEfficientSchedulingConfig {
  is_enabled: boolean | null;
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
  earliest_availability_days?: number | null;
  booking_interval_minutes?: number | null;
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

export interface FormStructurePayload {
  title: string;
  description?: string | null;
  form_pages_enabled?: boolean;
  require_assessment_approval?: boolean | null;
  is_default?: boolean;
  earliest_availability_days?: number | null;
  booking_interval_minutes?: number | null;
  service_area?: FormServiceAreaConfig | null;
  efficient_scheduling?: FormEfficientSchedulingConfig | null;
  sections: FormStructureSectionPayload[];
}

const formsUrl = () => `${getApiBase()}/${getAuthTenant()}/member/forms`;
const formUrl = (id: number | string) => `${formsUrl()}/${id}`;
const formSetDefaultUrl = (id: number | string) => `${formUrl(id)}/set-default`;
const formToggleActiveUrl = (id: number | string) => `${formUrl(id)}/active`;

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
    await instance.post(formUrl(id), { _method: "PUT", ...payload });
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
      const nested =
        r.share && typeof r.share === "object"
          ? (r.share as Record<string, unknown>)
          : null;
      const rawUrl =
        r.share_url ??
        r.shareUrl ??
        r.public_url ??
        r.public_form_url ??
        r.form_url ??
        nested?.url ??
        nested?.share_url;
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

function readNullableNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function readBooleanFlag(value: unknown): boolean | null {
  if (value == null || value === "") return null;
  if (value === true || value === 1 || value === "1") return true;
  if (value === false || value === 0 || value === "0") return false;
  return null;
}

export function normalizeFormDetail(raw: unknown): FormDetail {
  const r = (raw ?? {}) as Record<string, unknown>;
  const base = normalizeFormListItem(r);
  const serviceAreaRaw = (r.service_area ?? null) as Record<string, unknown> | null;
  const efficientRaw = (r.efficient_scheduling ?? null) as Record<string, unknown> | null;
  const bookingAvailabilityRaw = (r.booking_availability ?? null) as Record<
    string,
    unknown
  > | null;

  let serviceArea: FormServiceAreaConfig | null = serviceAreaRaw
    ? {
        is_enabled: readBooleanFlag(serviceAreaRaw.is_enabled) ?? false,
        latitude: readNullableNumber(serviceAreaRaw.latitude),
        longitude: readNullableNumber(serviceAreaRaw.longitude),
        diameter_km: readNullableNumber(
          serviceAreaRaw.diameter_km ?? serviceAreaRaw.radius_km,
        ),
      }
    : null;
  if (
    serviceArea == null &&
    (base.service_area_enabled != null || base.service_area_radius_km != null)
  ) {
    serviceArea = {
      is_enabled: base.service_area_enabled ?? false,
      latitude: null,
      longitude: null,
      diameter_km: base.service_area_radius_km ?? null,
    };
  }

  let efficientScheduling: FormEfficientSchedulingConfig | null = efficientRaw
    ? {
        is_enabled: readBooleanFlag(efficientRaw.is_enabled) ?? false,
        mode: efficientRaw.mode != null ? String(efficientRaw.mode) : null,
        drive_time_minutes: readNullableNumber(efficientRaw.drive_time_minutes),
        buffer_minutes: readNullableNumber(efficientRaw.buffer_minutes),
      }
    : null;
  if (
    efficientScheduling == null &&
    (base.efficient_scheduling_enabled ||
      base.drive_time_limit_enabled ||
      base.fixed_buffer_time_enabled)
  ) {
    const driveEnabled = base.drive_time_limit_enabled === true;
    const bufferEnabled = base.fixed_buffer_time_enabled === true;
    efficientScheduling = {
      is_enabled: base.efficient_scheduling_enabled === true || driveEnabled || bufferEnabled,
      mode: driveEnabled
        ? "drive_time_limit"
        : bufferEnabled
          ? "fixed_buffer"
          : null,
      drive_time_minutes: base.drive_time_limit_minutes ?? null,
      buffer_minutes: base.fixed_buffer_time_minutes ?? null,
    };
  }

  const earliestAvailabilityDays = readNullableNumber(
    r.earliest_availability_days ??
      bookingAvailabilityRaw?.earliest_business_days ??
      bookingAvailabilityRaw?.earliest_availability_days,
  );
  const bookingIntervalMinutes = readNullableNumber(
    r.booking_interval_minutes ??
      bookingAvailabilityRaw?.interval_minutes ??
      bookingAvailabilityRaw?.booking_interval_minutes,
  );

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
    earliest_availability_days: earliestAvailabilityDays,
    booking_interval_minutes: bookingIntervalMinutes,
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

const clientHubFormUrl = (tenant: string, uuid: string) =>
  `${getApiBase()}/${encodeURIComponent(tenant)}/client-hub/forms/${encodeURIComponent(uuid)}`;
const clientHubFormSubmitUrl = (tenant: string, uuid: string) =>
  `${clientHubFormUrl(tenant, uuid)}/submit`;

export interface PublicFormSubmissionPayload {
  answers: Record<string, unknown>;
  postal_code?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  location_address?: string | null;
}

export const publicFormsService = {
  async get(tenant: string, uuid: string): Promise<FormDetail> {
    const { data } = await instance.get<{ data: FormDetail } | FormDetail>(
      clientHubFormUrl(tenant, uuid),
    );
    return normalizeFormDetail((data as { data?: FormDetail })?.data ?? data);
  },

  async submit(
    tenant: string,
    uuid: string,
    payload: PublicFormSubmissionPayload,
  ): Promise<void> {
    await instance.post(clientHubFormSubmitUrl(tenant, uuid), payload);
  },
};

export function useGetPublicForm(
  tenant: string | undefined,
  uuid: string | undefined,
) {
  return useQuery({
    queryKey: ["client-hub", "forms", tenant, uuid],
    queryFn: () => publicFormsService.get(tenant!, uuid!),
    enabled: !!tenant && !!uuid,
  });
}

export function useSubmitPublicForm(
  tenant: string | undefined,
  uuid: string | undefined,
) {
  return useMutation({
    mutationFn: (payload: PublicFormSubmissionPayload) =>
      publicFormsService.submit(tenant!, uuid!, payload),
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
  return useMutation({
    mutationFn: ({ id, ...payload }: FormStructurePayload & { id: number | string }) =>
      formsService.updateStructure(id, payload),

    onSuccess: () => {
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
