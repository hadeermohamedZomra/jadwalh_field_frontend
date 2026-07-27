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
  FinanceAccountApi,
  AccountApiResponse,
  AccountCreatePayload,
  AccountUpdatePayload,
} from "./types";
import type { FinanceAccount } from "@/modules/settings/types";
import type { CompanyTaxGroup, CompanyTaxRate } from "@/modules/settings/types";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import { useSelector } from "react-redux";
import { getProfileData } from "@/store/profile.slice";
import {
  formatTaxRatePercentStorage,
  normalizeTaxRatePercentFloat,
  mapCompanyProfileSaveToWirePayload,
  memberTaxIdsFromApiRecord,
  parseTaxCatalogFromApiList,
  parseTaxesApiBlockFromCompanyDetails,
  resolveTaxGroupMemberClientIds,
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

const clientHubSettingsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/client-hub`;

const emailTemplateUrl = (type: string) =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/email-templates/${encodeURIComponent(type)}`;

const taxRatesListUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/taxes`;

const taxRateItemUrl = (id: string | number) =>
  `${taxRatesListUrl()}/${encodeURIComponent(String(id))}`;

const financeAccountsListUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/accounts`;

const financeAccountItemUrl = (id: string | number) =>
  `${financeAccountsListUrl()}/${encodeURIComponent(String(id))}`;

const accountsListUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/accounts`;

const accountsItemUrl = (id: string | number) =>
  `${accountsListUrl()}/${encodeURIComponent(String(id))}`;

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
  const rateRaw = inner.rate_percent ?? inner.rate ?? 0;
  return {
    client_id: clientId,
    ...(id !== undefined ? { id } : {}),
    name: String(inner.name ?? ""),
    rate_percent: formatTaxRatePercentStorage(
      typeof rateRaw === "number" || typeof rateRaw === "string"
        ? rateRaw
        : 0,
    ),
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
  const member_tax_ids = memberTaxIdsFromApiRecord(inner);
  const member_client_ids = resolveTaxGroupMemberClientIds(
    { member_client_ids: [], member_tax_ids },
    rates,
  );
  return {
    client_id: clientId,
    ...(id !== undefined ? { id } : {}),
    name: String(inner.name ?? ""),
    internal_description: String(
      inner.internal_description ?? inner.description ?? "",
    ),
    member_client_ids,
    ...(member_tax_ids.length > 0 ? { member_tax_ids } : {}),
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
  is_default?: boolean;
}

export type CompanyTaxSaveInput =
  | (CreateCompanyTaxRateBody & { is_group?: false })
  | (CreateCompanyTaxGroupBody & { is_group: true; rates: CompanyTaxRate[] });

/** Wire body for POST/PUT taxes API (matches Laravel-style field names). */
function taxRatePercentToApiRate(ratePercent: string): number {
  return normalizeTaxRatePercentFloat(ratePercent);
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
  return normalizeTaxRatePercentFloat(sum);
}

type CompanyTaxWirePayload = Record<string, string | number | number[]>;

function boolToApiFlag(value: boolean): number {
  return value ? 1 : 0;
}

function buildCompanyTaxWirePayload(
  input: CompanyTaxSaveInput,
  options?: { forUpdate?: boolean },
): CompanyTaxWirePayload {
  const omitIsGroup = options?.forUpdate === true;
  if (input.is_group) {
    const wire: CompanyTaxWirePayload = {
      name: input.name,
      rate: combinedRateForMemberTaxIds(input.tax_rate_ids, input.rates),
      description: input.internal_description ?? "",
      member_tax_ids: [...input.tax_rate_ids],
    };
    if (!omitIsGroup) wire.is_group = 1;
    wire.is_default = boolToApiFlag(Boolean(input.is_default));
    return wire;
  }
  const wire: CompanyTaxWirePayload = {
    name: input.name,
    rate: taxRatePercentToApiRate(input.rate_percent),
    description: input.internal_description ?? "",
    is_default: boolToApiFlag(Boolean(input.is_default)),
  };
  if (!omitIsGroup) wire.is_group = 0;
  return wire;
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

    const financeAccountsRaw = r.finance_accounts;
    const result: CompanyDetailsApiResponse = {
      company_profile,
      regional_settings,
      tax: parsed.taxSummary,
    };
    if (Array.isArray(financeAccountsRaw)) {
      result.finance_accounts = financeAccountsRaw as FinanceAccountApi[];
    }
    return result;
  }

  const financeAccountsRaw = r.finance_accounts;
  const result: CompanyDetailsApiResponse = {
    company_profile,
    regional_settings,
    tax: r.tax as CompanyDetailsApiResponse["tax"],
  };
  if (Array.isArray(financeAccountsRaw)) {
    result.finance_accounts = financeAccountsRaw as FinanceAccountApi[];
  }
  return result;
}

export const settingsService = {
  async getCompanyDetails(): Promise<CompanyDetailsApiResponse> {
    const { data } = await instance.get<{ data: unknown }>(companyProfileUrl());
    return normalizeCompanyDetailsResponse(data.data);
  },

  /** GET `…/member/settings/email-templates/:type` (e.g. `new-invoice`). */
  async getEmailTemplate(type: string): Promise<unknown> {
    const { data } = await instance.get<{ data: unknown }>(emailTemplateUrl(type));
    return data.data;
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

  async getTaxCatalog(): Promise<{
    rates: CompanyTaxRate[];
    groups: CompanyTaxGroup[];
  }> {
    const { data } = await instance.get<unknown>(taxRatesListUrl());
    const raw =
      data != null &&
      typeof data === "object" &&
      "data" in data &&
      (data as { data: unknown }).data != null
        ? (data as { data: unknown }).data
        : data;
    return parseTaxCatalogFromApiList(raw);
  },

  async getTaxRates(): Promise<CompanyTaxRate[]> {
    const { rates } = await this.getTaxCatalog();
    return rates;
  },

  async createCompanyTax(
    input: CompanyTaxSaveInput & { client_id: string },
  ): Promise<CompanyTaxRate | CompanyTaxGroup> {
    const { client_id, ...body } = input;
    const wire = buildCompanyTaxWirePayload(body);
    const { data } = await instance.post<unknown>(taxRatesListUrl(), wire);
    const inner = taxUnwrapPayload(data);
    if (body.is_group) {
      return mapApiTaxGroupToFormRow(inner, client_id, body.rates);
    }
    return mapApiTaxRateToFormRow(inner, client_id);
  },

  async updateCompanyTax(
    id: string | number,
    input: CompanyTaxSaveInput & { client_id: string },
  ): Promise<CompanyTaxRate | CompanyTaxGroup> {
    const { client_id, ...body } = input;
    const wire = buildCompanyTaxWirePayload(body, { forUpdate: true });
    const { data } = await instance.put<unknown>(taxRateItemUrl(id), wire);
    const inner = taxUnwrapPayload(data);
    if (body.is_group) {
      return mapApiTaxGroupToFormRow(inner, client_id, body.rates);
    }
    return mapApiTaxRateToFormRow(inner, client_id);
  },

  async deleteCompanyTax(id: string | number): Promise<void> {
    await instance.delete(taxRateItemUrl(id));
  },

  async getFinanceAccounts(): Promise<FinanceAccount[]> {
    const { data } = await instance.get<{ data: unknown }>(financeAccountsListUrl());
    const raw = (data?.data ?? data) as unknown;
    const list = Array.isArray(raw) ? raw : [];
    return list.map((item: unknown) => {
      const r = item as Record<string, unknown>;
      return {
        client_id: String(r.id ?? crypto.randomUUID()),
        id: typeof r.id === "number" ? r.id : Number(r.id) || undefined,
        title_en: String(r.title_en ?? ""),
        title_ar: String(r.title_ar ?? ""),
        account_type: (r.account_type === "cash" ? "cash" : "bank") as "bank" | "cash",
        is_system: Boolean(r.is_system),
      } satisfies FinanceAccount;
    });
  },

  async createFinanceAccount(
    input: Omit<FinanceAccount, "client_id" | "id" | "is_system">,
  ): Promise<FinanceAccount> {
    const { data } = await instance.post<{ data: unknown }>(
      financeAccountsListUrl(),
      {
        title_en: input.title_en,
        title_ar: input.title_ar,
        account_type: input.account_type,
      },
    );
    const inner = (data?.data ?? data) as Record<string, unknown>;
    return {
      client_id: String(inner.id ?? crypto.randomUUID()),
      id: typeof inner.id === "number" ? inner.id : Number(inner.id) || undefined,
      title_en: String(inner.title_en ?? input.title_en),
      title_ar: String(inner.title_ar ?? input.title_ar),
      account_type: (inner.account_type === "cash" ? "cash" : "bank") as "bank" | "cash",
      is_system: Boolean(inner.is_system),
    };
  },

  async updateFinanceAccount(
    id: string | number,
    input: Omit<FinanceAccount, "client_id" | "id" | "is_system">,
  ): Promise<FinanceAccount> {
    const { data } = await instance.put<{ data: unknown }>(
      financeAccountItemUrl(id),
      {
        title_en: input.title_en,
        title_ar: input.title_ar,
        account_type: input.account_type,
      },
    );
    const inner = (data?.data ?? data) as Record<string, unknown>;
    return {
      client_id: String(inner.id ?? id),
      id: typeof inner.id === "number" ? inner.id : Number(inner.id) || undefined,
      title_en: String(inner.title_en ?? input.title_en),
      title_ar: String(inner.title_ar ?? input.title_ar),
      account_type: (inner.account_type === "cash" ? "cash" : "bank") as "bank" | "cash",
      is_system: Boolean(inner.is_system),
    };
  },

  async deleteFinanceAccount(id: string | number): Promise<void> {
    await instance.delete(financeAccountItemUrl(id));
  },

  async getAccounts(): Promise<AccountApiResponse[]> {
    const { data } = await instance.get<{ data: unknown }>(accountsListUrl());
    const raw = (data?.data ?? data) as unknown;
    return Array.isArray(raw) ? (raw as AccountApiResponse[]) : [];
  },

  async createAccount(
    input: AccountCreatePayload,
  ): Promise<AccountApiResponse> {
    const { data } = await instance.post<{ data: unknown }>(
      accountsListUrl(),
      input,
    );
    return (data?.data ?? data) as AccountApiResponse;
  },

  async updateAccount(
    id: string | number,
    input: AccountUpdatePayload,
  ): Promise<AccountApiResponse> {
    const { data } = await instance.put<{ data: unknown }>(
      accountsItemUrl(id),
      input,
    );
    return (data?.data ?? data) as AccountApiResponse;
  },

  async deleteAccount(id: string | number): Promise<void> {
    await instance.delete(accountsItemUrl(id));
  },
};

export function useGetBusinessProfile() {
  return useQuery({
    queryKey: ["settings", "business-profile"],
    queryFn: () => settingsService.getBusinessProfile(),
    enabled: !!getAuthTenant(),
  });
}

export function useGetTaxRates() {
  return useQuery({
    queryKey: ["settings", "tax-rates"],
    queryFn: () => settingsService.getTaxRates(),
  });
}

export function useGetTaxCatalog() {
  return useQuery({
    queryKey: ["settings", "tax-catalog"],
    queryFn: () => settingsService.getTaxCatalog(),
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

export type CreateCompanyTaxVars = CompanyTaxSaveInput & { client_id: string };

export type UpdateCompanyTaxVars = CompanyTaxSaveInput & {
  id: string | number;
  client_id: string;
};

export function useCreateCompanyTax(options?: { showErrorToast?: boolean }) {
  const intl = useIntl();
  const queryClient = useQueryClient();
  const showErrorToast = options?.showErrorToast !== false;
  return useMutation({
    mutationFn: (vars: CreateCompanyTaxVars) =>
      settingsService.createCompanyTax(vars),
    onSuccess: () => {
      void invalidateSettingsCompanyDetails(queryClient);
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      if (!showErrorToast) return;
      toast.error(
        getBackendErrorMessage(error) ||
          intl.formatMessage({ id: "settings.taxApiSaveFailed" }),
      );
    },
  });
}

export function useUpdateCompanyTax(options?: { showErrorToast?: boolean }) {
  const intl = useIntl();
  const queryClient = useQueryClient();
  const showErrorToast = options?.showErrorToast !== false;
  return useMutation({
    mutationFn: (vars: UpdateCompanyTaxVars) => {
      const { id, ...input } = vars;
      return settingsService.updateCompanyTax(id, input);
    },
    onSuccess: () => {
      void invalidateSettingsCompanyDetails(queryClient);
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      if (!showErrorToast) return;
      toast.error(
        getBackendErrorMessage(error) ||
          intl.formatMessage({ id: "settings.taxApiSaveFailed" }),
      );
    },
  });
}

export function useDeleteCompanyTax() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string | number) => settingsService.deleteCompanyTax(id),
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

export function useGetFinanceAccounts() {
  return useQuery({
    queryKey: ["settings", "finance-accounts"],
    queryFn: () => settingsService.getFinanceAccounts(),
  });
}

export function useCreateFinanceAccount() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: Omit<FinanceAccount, "client_id" | "id" | "is_system">) =>
      settingsService.createFinanceAccount(vars),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["settings", "finance-accounts"] });
      void queryClient.invalidateQueries({ queryKey: ["settings", "company-details"] });
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) ||
          intl.formatMessage({ id: "auth.errorGeneric" }),
      );
    },
  });
}

export function useUpdateFinanceAccount() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...input
    }: { id: string | number } & Omit<FinanceAccount, "client_id" | "id" | "is_system">) =>
      settingsService.updateFinanceAccount(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["settings", "finance-accounts"] });
      void queryClient.invalidateQueries({ queryKey: ["settings", "company-details"] });
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) ||
          intl.formatMessage({ id: "auth.errorGeneric" }),
      );
    },
  });
}

export function useDeleteFinanceAccount() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string | number) => settingsService.deleteFinanceAccount(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["settings", "finance-accounts"] });
      void queryClient.invalidateQueries({ queryKey: ["settings", "company-details"] });
      toast.success(intl.formatMessage({ id: "deletedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) ||
          intl.formatMessage({ id: "auth.errorGeneric" }),
      );
    },
  });
}

export function useGetAccounts() {
  return useQuery({
    queryKey: ["settings", "accounts"],
    queryFn: () => settingsService.getAccounts(),
  });
}

export function useCreateAccount() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: AccountCreatePayload) =>
      settingsService.createAccount(vars),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["settings", "accounts"] });
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) ||
          intl.formatMessage({ id: "auth.errorGeneric" }),
      );
    },
  });
}

export function useUpdateAccount() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...input
    }: { id: string | number } & AccountUpdatePayload) =>
      settingsService.updateAccount(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["settings", "accounts"] });
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) ||
          intl.formatMessage({ id: "auth.errorGeneric" }),
      );
    },
  });
}

export function useDeleteAccount() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string | number) => settingsService.deleteAccount(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["settings", "accounts"] });
      toast.success(intl.formatMessage({ id: "deletedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) ||
          intl.formatMessage({ id: "auth.errorGeneric" }),
      );
    },
  });
}

export interface ClientHubSettingsData {
  show_quotes_invoices_menu: boolean;
  require_signature_on_approval: boolean;
  allow_request_changes_on_quote: boolean;
  show_scheduled_appointment: boolean;
  request_form_id: number | null;
  booking_form_id: number | null;
  primary_button: "requests" | "bookings";
  clients_can_refer: boolean;
  client_hub_login_url: string;
}

/** GET `…/member/settings/client-hub` */
export function useGetClientHubSettings() {
  return useQuery({
    queryKey: ["settings", "client-hub"],
    queryFn: async (): Promise<ClientHubSettingsData> => {
      const { data } = await instance.get<unknown>(clientHubSettingsUrl());
      let payload: unknown = data;
      if (
        payload != null &&
        typeof payload === "object" &&
        "data" in (payload as Record<string, unknown>)
      ) {
        payload = (payload as Record<string, unknown>).data;
      }
      const raw = (payload ?? {}) as Record<string, unknown>;
      return {
        show_quotes_invoices_menu:
          raw.show_quotes_invoices_menu === true || raw.show_quotes_invoices_menu === 1,
        require_signature_on_approval:
          raw.require_signature_on_approval === true || raw.require_signature_on_approval === 1,
        allow_request_changes_on_quote:
          raw.allow_request_changes_on_quote === true || raw.allow_request_changes_on_quote === 1,
        show_scheduled_appointment:
          raw.show_scheduled_appointment === true || raw.show_scheduled_appointment === 1,
        request_form_id:
          raw.request_form_id != null ? Number(raw.request_form_id) || null : null,
        booking_form_id:
          raw.booking_form_id != null ? Number(raw.booking_form_id) || null : null,
        primary_button:
          raw.primary_button === "bookings" ? "bookings" : "requests",
        clients_can_refer:
          raw.clients_can_refer === true || raw.clients_can_refer === 1,
        client_hub_login_url: String(raw.client_hub_login_url ?? raw.client_hub_url ?? raw.clientHubUrl ?? ""),
      };
    },
    enabled: !!getAuthTenant(),
  });
}

/** PUT `…/member/settings/client-hub` */
export function useUpdateClientHubSettings() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: ClientHubSettingsData) => {
      const { ...payload } = values;
      await instance.put(clientHubSettingsUrl(), payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["settings", "client-hub"],
      });
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(getBackendErrorMessage(error));
    },
  });
}

