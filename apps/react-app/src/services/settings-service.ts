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
import { getBackendErrorMessage } from "@/utils/form-errors";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import { useSelector } from "react-redux";
import { getProfileData } from "@/store/profile.slice";

const companyProfileUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/show`;

const businessHoursUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/business-hours`;

const updateCompanyProfileUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/update`;

const businessProfileSectionUrl = (section: "essential-information" | "brand-assets" | "social-networks") =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/${section}`;


const businessProfileIndexUrl = () =>`${getApiBase()}/${getAuthTenant()}/member/settings/business-profile`;

export const settingsService = {
  async getCompanyDetails(): Promise<CompanyDetailsApiResponse> {
    const { data } = await instance.get<{ data: CompanyDetailsApiResponse }>(
      companyProfileUrl(),
    );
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
    const { data: res } = await instance.post(
      `${updateCompanyProfileUrl()}?_method=PUT`,
      data,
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

const BUSINESS_PROFILE_QUERY_KEY = ["settings", "business-profile"] as const;

export function useSetBusinessProfileEssential(
  onError?: (error: unknown) => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BusinessProfileEssentialPayload) =>
      settingsService.setBusinessProfileEssential(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...BUSINESS_PROFILE_QUERY_KEY] });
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
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BusinessProfileBrandPayload) =>
      settingsService.setBusinessProfileBrand(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...BUSINESS_PROFILE_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: ["profile-data"] });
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
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BusinessProfileSocialPayload) =>
      settingsService.setBusinessProfileSocial(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...BUSINESS_PROFILE_QUERY_KEY] });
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
