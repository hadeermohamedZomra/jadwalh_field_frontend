import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { getApiBase } from "@/lib/api-base";

export type FormType = "request" | "job_booking" | "assessment_booking";

export interface FormListItem {
  id: number;
  uuid?: string;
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
    title: String(r.title ?? ""),
    type,
    is_default: r.is_default === true || r.is_default === 1,
    is_active: r.is_active === true || r.is_active === 1,
    description: r.description != null ? String(r.description) : undefined,
    form_pages_enabled:
      r.form_pages_enabled != null
        ? r.form_pages_enabled === true || r.form_pages_enabled === 1
        : undefined,
    service_area_enabled:
      r.service_area_enabled != null
        ? r.service_area_enabled === true || r.service_area_enabled === 1
        : undefined,
    service_area_radius_km:
      r.service_area_radius_km != null ? Number(r.service_area_radius_km) : undefined,
    efficient_scheduling_enabled:
      r.efficient_scheduling_enabled != null
        ? r.efficient_scheduling_enabled === true || r.efficient_scheduling_enabled === 1
        : undefined,
    drive_time_limit_enabled:
      r.drive_time_limit_enabled != null
        ? r.drive_time_limit_enabled === true || r.drive_time_limit_enabled === 1
        : undefined,
    drive_time_limit_minutes:
      r.drive_time_limit_minutes != null ? Number(r.drive_time_limit_minutes) : undefined,
    fixed_buffer_time_enabled:
      r.fixed_buffer_time_enabled != null
        ? r.fixed_buffer_time_enabled === true || r.fixed_buffer_time_enabled === 1
        : undefined,
    fixed_buffer_time_minutes:
      r.fixed_buffer_time_minutes != null ? Number(r.fixed_buffer_time_minutes) : undefined,
    require_assessment_approval:
      r.require_assessment_approval != null
        ? r.require_assessment_approval === true || r.require_assessment_approval === 1
        : undefined,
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
        diameter_km:
          serviceAreaRaw.diameter_km != null ? Number(serviceAreaRaw.diameter_km) : null,
      }
    : null;
  const efficientScheduling: FormEfficientSchedulingConfig | null = efficientRaw
    ? {
        is_enabled: efficientRaw.is_enabled === true || efficientRaw.is_enabled === 1,
        mode: efficientRaw.mode != null ? String(efficientRaw.mode) : null,
        drive_time_minutes:
          efficientRaw.drive_time_minutes != null
            ? Number(efficientRaw.drive_time_minutes)
            : null,
        buffer_minutes:
          efficientRaw.buffer_minutes != null ? Number(efficientRaw.buffer_minutes) : null,
      }
    : null;
  const sectionsRaw = Array.isArray(r.sections) ? (r.sections as Record<string, unknown>[]) : [];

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

const publicClient = axios.create({
  baseURL: getApiBase(),
});

publicClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const lang =
      localStorage.getItem("clienthubLang") ??
      document.documentElement?.getAttribute?.("lang") ??
      "ar";
    config.headers.set("Accept-Language", lang);
  }
  return config;
});

/** Tenant-scoped client-hub form endpoints (not `/public/forms`). */
const clientHubFormUrl = (tenant: string, uuid: string) =>
  `/${encodeURIComponent(tenant)}/client-hub/forms/${encodeURIComponent(uuid)}`;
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
    const { data } = await publicClient.get<{ data: FormDetail } | FormDetail>(
      clientHubFormUrl(tenant, uuid),
    );
    return normalizeFormDetail((data as { data?: FormDetail })?.data ?? data);
  },

  async submit(
    tenant: string,
    uuid: string,
    payload: PublicFormSubmissionPayload,
  ): Promise<void> {
    await publicClient.post(clientHubFormSubmitUrl(tenant, uuid), payload);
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
