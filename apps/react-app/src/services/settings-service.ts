import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import type {
  BusinessHours,
  BusinessProfileBrandPayload,
  BusinessProfileEssentialPayload,
  BusinessProfileSocialPayload,
  CompanyFormData,
  CompanyDetailsApiResponse,
  BusinessProfileApiResponse,
} from "./types";
import type { CompanyTaxGroup, CompanyTaxRate } from "@/modules/settings/types";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import { useSelector } from "react-redux";
import { getProfileData } from "@/store/profile.slice";
import {
  mapCompanyProfileSaveToWirePayload,
  parseTaxesApiBlockFromCompanyDetails,
} from "@/modules/settings/components/companyProfile/taxFormNormalize";

const companyProfileUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/show`;

const businessHoursUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/business-hours`;

const updateCompanyProfileUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/update`;

const businessProfileSectionUrl = (section: "essential-information" | "brand-assets" | "social-networks") =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/${section}`;


const businessProfileIndexUrl = () =>`${getApiBase()}/${getAuthTenant()}/member/settings/business-profile`;

const taxRatesListUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/taxes`;

const taxRateItemUrl = (id: string | number) =>
  `${taxRatesListUrl()}/${encodeURIComponent(String(id))}`;

const taxGroupsListUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/tax-groups`;

const taxGroupItemUrl = (id: string | number) =>
  `${taxGroupsListUrl()}/${encodeURIComponent(String(id))}`;

const taxRatesSetDefaultUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/tax-rates/set-default`;

function taxAsRecord(v: unknown): Record<string, unknown> {
  return v != null && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

function taxUnwrapPayload(body: unknown): Record<string, unknown> {
  const r = taxAsRecord(body);
  if (r.data != null && typeof r.data === "object" && !Array.isArray(r.data)) {
    return taxAsRecord(r.data);
  }
  return r;
}

export function mapApiTaxRateToFormRow(
  inner: Record<string, unknown>,
  clientId: string,
): CompanyTaxRate {
  const idRaw = inner.id;
  const idNum =
    typeof idRaw === "number"
      ? idRaw
      : typeof idRaw === "string" && idRaw.trim() !== ""
        ? Number.parseInt(idRaw, 10)
        : NaN;
  const id = Number.isFinite(idNum) ? idNum : undefined;
  const rateRaw = inner.rate_percent ?? inner.rate ?? "0.0";
  return {
    client_id: clientId,
    ...(id !== undefined ? { id } : {}),
    name: String(inner.name ?? ""),
    rate_percent: String(rateRaw),
    internal_description: String(
      inner.internal_description ?? inner.description ?? "",
    ),
    is_default: Boolean(inner.is_default),
  };
}

export function mapApiTaxGroupToFormRow(
  inner: Record<string, unknown>,
  clientId: string,
  rates: CompanyTaxRate[],
): CompanyTaxGroup {
  const idRaw = inner.id;
  const idNum =
    typeof idRaw === "number"
      ? idRaw
      : typeof idRaw === "string" && idRaw.trim() !== ""
        ? Number.parseInt(idRaw, 10)
        : NaN;
  const id = Number.isFinite(idNum) ? idNum : undefined;
  const member_client_ids: string[] = [];
  const ids =
    inner.tax_rate_ids ??
    inner.member_tax_rate_ids ??
    inner.member_tax_ids ??
    inner.member_ids;
  if (Array.isArray(ids)) {
    for (const tid of ids) {
      const n = typeof tid === "number" ? tid : Number(tid);
      const rate = rates.find((r) => r.id === n);
      if (rate && !member_client_ids.includes(rate.client_id)) {
        member_client_ids.push(rate.client_id);
      }
    }
  }
  const indices = inner.member_indices;
  if (Array.isArray(indices)) {
    for (const idx of indices) {
      const i = typeof idx === "number" ? idx : Number(idx);
      if (Number.isFinite(i) && rates[i]) {
        const cid = rates[i].client_id;
        if (!member_client_ids.includes(cid)) member_client_ids.push(cid);
      }
    }
  }
  const nested = inner.tax_rates ?? inner.members;
  if (Array.isArray(nested)) {
    for (const tr of nested) {
      if (tr && typeof tr === "object") {
        const tid = (tr as Record<string, unknown>).id;
        const n = typeof tid === "number" ? tid : Number(tid);
        const rate = rates.find((r) => r.id === n);
        if (rate && !member_client_ids.includes(rate.client_id)) {
          member_client_ids.push(rate.client_id);
        }
      }
    }
  }
  return {
    client_id: clientId,
    ...(id !== undefined ? { id } : {}),
    name: String(inner.name ?? ""),
    internal_description: String(
      inner.internal_description ?? inner.description ?? "",
    ),
    member_client_ids,
    is_default: Boolean(inner.is_default),
  };
}

export interface CreateCompanyTaxRateBody {
  name: string;
  rate_percent: string;
  internal_description: string;
  is_default: boolean;
}

export interface CreateCompanyTaxGroupBody {
  name: string;
  internal_description: string;
  tax_rate_ids: number[];
}

/** Wire body for POST/PUT taxes API (matches Laravel-style field names). */
function taxRatePercentToApiRate(ratePercent: string): number {
  const n = Number.parseFloat(
    String(ratePercent ?? "").replace("%", "").trim(),
  );
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 10) / 10;
}

function combinedRateForMemberTaxIds(
  taxRateIds: number[],
  rates: CompanyTaxRate[],
): number {
  let sum = 0;
  for (const id of taxRateIds) {
    const r = rates.find((x) => x.id === id);
    if (r) {
      const n = taxRatePercentToApiRate(r.rate_percent);
      if (Number.isFinite(n)) sum += n;
    }
  }
  return Math.round(sum * 10) / 10;
}

function buildTaxSingleWirePayload(
  body: CreateCompanyTaxRateBody,
): Record<string, string | number> {
  return {
    name: body.name,
    rate: taxRatePercentToApiRate(body.rate_percent),
    is_group: 0,
    description: body.internal_description ?? "",
  };
}

function buildTaxGroupWirePayload(
  body: CreateCompanyTaxGroupBody,
  rates: CompanyTaxRate[],
): Record<string, string | number | number[]> {
  return {
    name: body.name,
    rate: combinedRateForMemberTaxIds(body.tax_rate_ids, rates),
    is_group: 1,
    description: body.internal_description ?? "",
    member_tax_ids: [...body.tax_rate_ids],
  };
}

function normalizeCompanyDetailsResponse(
  raw: unknown,
): CompanyDetailsApiResponse {
  if (raw == null || typeof raw !== "object") {
    return raw as CompanyDetailsApiResponse;
  }
  const r = raw as Record<string, unknown>;
  const cpRaw = r.company_profile;
  const company_profile = {
    ...(typeof cpRaw === "object" && cpRaw !== null
      ? (cpRaw as Record<string, unknown>)
      : {}),
  } as unknown as CompanyDetailsApiResponse["company_profile"];
  const rsRaw = r.regional_settings;
  const regional_settings = {
    ...(typeof rsRaw === "object" && rsRaw !== null
      ? (rsRaw as Record<string, unknown>)
      : {}),
  } as unknown as CompanyDetailsApiResponse["regional_settings"];

  if (r.taxes != null) {
    const parsed = parseTaxesApiBlockFromCompanyDetails(r.taxes);
    company_profile.tax_rates =
      parsed.tax_rates as CompanyDetailsApiResponse["company_profile"]["tax_rates"];
    company_profile.tax_groups =
      parsed.tax_groups as CompanyDetailsApiResponse["company_profile"]["tax_groups"];
    if (parsed.tax_id) company_profile.tax_id = parsed.tax_id;
    if (parsed.tax_id_name) company_profile.tax_id_name = parsed.tax_id_name;
    return {
      company_profile,
      regional_settings,
      tax: parsed.taxSummary,
    };
  }

  return {
    company_profile,
    regional_settings,
    tax: r.tax as CompanyDetailsApiResponse["tax"],
  };
}

export const settingsService = {
  async getCompanyDetails(): Promise<CompanyDetailsApiResponse> {
    const { data } = await instance.get<{ data: unknown }>(companyProfileUrl());
    return normalizeCompanyDetailsResponse(data.data);
  },

  async getBusinessProfile(): Promise<BusinessProfileApiResponse> {
    const { data } = await instance.get<{ data: BusinessProfileApiResponse }>(
      businessProfileIndexUrl(),
    );
    return data.data;
  },

  async setCompanyDetails(
    data: CompanyFormData,
  ): Promise<{ message?: string }> {
    const body = mapCompanyProfileSaveToWirePayload(data);
    const { data: res } = await instance.post(
      `${updateCompanyProfileUrl()}?_method=PUT`,
      body,
    );
    return res.data;
  },

  async getBusinessHours() {
    const { data } = await instance.get<{ data: BusinessHours }>(
      businessHoursUrl(),
    );
    return data.data;
  },

  async setBusinessHours(data: BusinessHours): Promise<{ message?: string }> {
    const { data: res } = await instance.post(
      `${businessHoursUrl()}?_method=PUT`,
      data,
    );
    return res;
  },

  /** Validate short address against العنوان الوطني (National Address) */
  async validateShortAddress(address: string): Promise<{ valid: boolean }> {
    const { data } = await instance.post<{ valid: boolean }>(
      `${getApiBase()}/${getAuthTenant()}/member/settings/validate-short-address`,
      { short_address: address },
    );
    return data ?? { valid: false };
  },

  async setBusinessProfileEssential(
    data: BusinessProfileEssentialPayload,
  ): Promise<{ message?: string }> {
    const { data: res } = await instance.post(
      `${businessProfileSectionUrl("essential-information")}?_method=PUT`,
      data,
    );
    return res.data;
  },

  async setBusinessProfileBrand(
    data: BusinessProfileBrandPayload,
  ): Promise<{ message?: string }> {
    const { logo, primary_color, accent_color, remove_logo } = data;
    const formData = new FormData();
    formData.append("primary_color", primary_color);
    formData.append("accent_color", accent_color);
    formData.append("remove_logo", String(remove_logo));
    if (logo) {
      formData.append("logo", logo);
    }
    const { data: res } = await instance.post(
      `${businessProfileSectionUrl("brand-assets")}?_method=PUT`,
      formData,
    );
    return res.data;
  },

  async setBusinessProfileSocial(
    data: BusinessProfileSocialPayload,
  ): Promise<{ message?: string }> {
    const { data: res } = await instance.post(
      `${businessProfileSectionUrl("social-networks")}?_method=PUT`,
      data,
    );
    return res.data;
  },

  async createCompanyTaxRate(
    body: CreateCompanyTaxRateBody,
    clientId: string,
  ): Promise<CompanyTaxRate> {
    const wire = buildTaxSingleWirePayload(body);
    const { data } = await instance.post<unknown>(taxRatesListUrl(), wire);
    const inner = taxUnwrapPayload(data);
    return mapApiTaxRateToFormRow(inner, clientId);
  },

  async updateCompanyTaxRate(
    id: string | number,
    body: CreateCompanyTaxRateBody,
    clientId: string,
  ): Promise<CompanyTaxRate> {
    const wire = buildTaxSingleWirePayload(body);
    const { data } = await instance.put<unknown>(taxRateItemUrl(id), wire);
    const inner = taxUnwrapPayload(data);
    return mapApiTaxRateToFormRow(inner, clientId);
  },

  async deleteCompanyTaxRate(id: string | number): Promise<void> {
    await instance.delete(taxRateItemUrl(id));
  },

  async setCompanyDefaultTaxRate(taxRateId: string | number): Promise<void> {
    await instance.post(taxRatesSetDefaultUrl(), { tax_rate_id: taxRateId });
  },

  async createCompanyTaxGroup(
    body: CreateCompanyTaxGroupBody,
    rates: CompanyTaxRate[],
    clientId: string,
  ): Promise<CompanyTaxGroup> {
    const wire = buildTaxGroupWirePayload(body, rates);
    const { data } = await instance.post<unknown>(taxGroupsListUrl(), wire);
    const inner = taxUnwrapPayload(data);
    return mapApiTaxGroupToFormRow(inner, clientId, rates);
  },

  async updateCompanyTaxGroup(
    id: string | number,
    body: CreateCompanyTaxGroupBody,
    rates: CompanyTaxRate[],
    clientId: string,
  ): Promise<CompanyTaxGroup> {
    const wire = buildTaxGroupWirePayload(body, rates);
    const { data } = await instance.put<unknown>(taxGroupItemUrl(id), wire);
    const inner = taxUnwrapPayload(data);
    return mapApiTaxGroupToFormRow(inner, clientId, rates);
  },

  async deleteCompanyTaxGroup(id: string | number): Promise<void> {
    await instance.delete(taxGroupItemUrl(id));
  },
};

export function useGetBusinessProfile() {
  return useQuery({
    queryKey: ["settings", "business-profile"],
    queryFn: () => settingsService.getBusinessProfile(),
    enabled: !!getAuthTenant(),
  });
}

export function useGetCompanyDetails() {
  const profileData = useSelector(getProfileData);
  const isAdmin = profileData?.role_key === 1 || profileData?.role_key === 2;

  // Always call useQuery (Rules of Hooks). Skipping it when !isAdmin shifted every
  // subsequent useQuery in the same component (e.g. useGetTimezone) and crashed React Query.
  return useQuery({
    queryKey: ["settings", "company-details"],
    queryFn: () => settingsService.getCompanyDetails(),
    enabled: !!getAuthTenant() && isAdmin,
  });
}

export function useSetCompanyDetails(
  onError?: (error: any) => void | undefined,
  onSuccess?: () => void | undefined,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CompanyFormData) => {
      const result = await settingsService.setCompanyDetails(data);
      // Refetch before resolve so Header (useGetProfileData → setProfile) shows new company name without reload.
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ["settings", "company-details"] }),
        queryClient.refetchQueries({ queryKey: ["profile-data"] }),
      ]);
      return result;
    },
    onSuccess: () => {
      toast.success(formatMessage({ id: "changedSuccessfully" }));
      onSuccess?.();
    },
    onError: (error: any) => {
      onError?.(error);
    },
  });
}

export function useGetBusinessHours() {
  return useQuery({
    queryKey: ["settings", "business-hours"],
    queryFn: () => settingsService.getBusinessHours(),
    enabled: !!getAuthTenant(),
  });
}

export function useSetBusinessHours(
  onError?: (error: any) => void,
  onSuccess?: () => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BusinessHours) => settingsService.setBusinessHours(data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["settings", "business-hours"],
      });
      toast.success(formatMessage({ id: "changedSuccessfully" }));
      onSuccess?.();
    },
    onError: (error: any) => {
      onError?.(error);
    },
  });
}


export function useSetBusinessProfileEssential(
  onError?: (error: unknown) => void,
) {
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (data: BusinessProfileEssentialPayload) =>
      settingsService.setBusinessProfileEssential(data),
    onSuccess: () => {
      toast.success(
        formatMessage({ id: "settings.businessProfile.savedSuccessfully" }),
      );
    },
    onError: (err: unknown) => {
      if (onError) {
        onError(err);
        return;
      }
      const msg = getBackendErrorMessage(err);
      toast.error(msg ?? formatMessage({ id: "auth.errorGeneric" }));
    },
  });
}

export function useSetBusinessProfileBrand(onError?: (error: unknown) => void) {
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (data: BusinessProfileBrandPayload) =>
      settingsService.setBusinessProfileBrand(data),
    onSuccess: () => {
      toast.success(
        formatMessage({ id: "settings.businessProfile.savedSuccessfully" }),
      );
    },
    onError: (err: unknown) => {
      if (onError) {
        onError(err);
        return;
      }
      const msg = getBackendErrorMessage(err);
      toast.error(msg ?? formatMessage({ id: "auth.errorGeneric" }));
    },
  });
}

export function useSetBusinessProfileSocial(
  onError?: (error: unknown) => void,
) {
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (data: BusinessProfileSocialPayload) =>
      settingsService.setBusinessProfileSocial(data),
    onSuccess: () => {
      toast.success(
        formatMessage({ id: "settings.businessProfile.savedSuccessfully" }),
      );
    },
    onError: (err: unknown) => {
      if (onError) {
        onError(err);
        return;
      }
      const msg = getBackendErrorMessage(err);
      toast.error(msg ?? formatMessage({ id: "auth.errorGeneric" }));
    },
  });
}

function invalidateSettingsCompanyDetails(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  return queryClient.invalidateQueries({
    queryKey: ["settings", "company-details"],
  });
}

export function useCreateCompanyTaxRate() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: CreateCompanyTaxRateBody & { client_id: string }) => {
      const { client_id, ...body } = vars;
      return settingsService.createCompanyTaxRate(body, client_id);
    },
    onSuccess: () => {
      void invalidateSettingsCompanyDetails(queryClient);
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) ||
          intl.formatMessage({ id: "settings.taxApiSaveFailed" }),
      );
    },
  });
}

export function useUpdateCompanyTaxRate() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      vars: CreateCompanyTaxRateBody & {
        id: string | number;
        client_id: string;
      },
    ) => {
      const { id, client_id, ...body } = vars;
      return settingsService.updateCompanyTaxRate(id, body, client_id);
    },
    onSuccess: () => {
      void invalidateSettingsCompanyDetails(queryClient);
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) ||
          intl.formatMessage({ id: "settings.taxApiSaveFailed" }),
      );
    },
  });
}

export function useDeleteCompanyTaxRate() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string | number) =>
      settingsService.deleteCompanyTaxRate(id),
    onSuccess: () => {
      void invalidateSettingsCompanyDetails(queryClient);
      toast.success(intl.formatMessage({ id: "deletedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) ||
          intl.formatMessage({ id: "settings.taxApiDeleteFailed" }),
      );
    },
  });
}

export function useSetCompanyDefaultTaxRate() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taxRateId: string | number) =>
      settingsService.setCompanyDefaultTaxRate(taxRateId),
    onSuccess: () => {
      void invalidateSettingsCompanyDetails(queryClient);
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) ||
          intl.formatMessage({ id: "settings.taxApiSaveFailed" }),
      );
    },
  });
}

export function useCreateCompanyTaxGroup() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      vars: CreateCompanyTaxGroupBody & {
        rates: CompanyTaxRate[];
        client_id: string;
      },
    ) => {
      const { rates, client_id, ...body } = vars;
      return settingsService.createCompanyTaxGroup(body, rates, client_id);
    },
    onSuccess: () => {
      void invalidateSettingsCompanyDetails(queryClient);
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) ||
          intl.formatMessage({ id: "settings.taxApiSaveFailed" }),
      );
    },
  });
}

export function useUpdateCompanyTaxGroup() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      vars: CreateCompanyTaxGroupBody & {
        id: string | number;
        rates: CompanyTaxRate[];
        client_id: string;
      },
    ) => {
      const { id, rates, client_id, ...body } = vars;
      return settingsService.updateCompanyTaxGroup(id, body, rates, client_id);
    },
    onSuccess: () => {
      void invalidateSettingsCompanyDetails(queryClient);
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) ||
          intl.formatMessage({ id: "settings.taxApiSaveFailed" }),
      );
    },
  });
}

export function useDeleteCompanyTaxGroup() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string | number) =>
      settingsService.deleteCompanyTaxGroup(id),
    onSuccess: () => {
      void invalidateSettingsCompanyDetails(queryClient);
      toast.success(intl.formatMessage({ id: "deletedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) ||
          intl.formatMessage({ id: "settings.taxApiDeleteFailed" }),
      );
    },
  });
}
