import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import type {
  BusinessHours,
  CompanyFormData,
  CompanyDetailsApiResponse,
} from "./types";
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

export const settingsService = {
  async getCompanyDetails(): Promise<CompanyDetailsApiResponse> {
    const { data } = await instance.get<{ data: CompanyDetailsApiResponse }>(
      companyProfileUrl(),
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
};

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
      onSuccess && onSuccess();
    },
    onError: (error: any) => {
      onError && onError(error);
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
      onSuccess && onSuccess();
    },
    onError: (error: any) => {
      onError && onError(error);
    },
  });
}
