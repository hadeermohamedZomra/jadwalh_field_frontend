import { useMutation, useQuery } from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import type {
  BusinessHours,
  CompanyFormData,
  CompanyDetailsApiResponse,
} from "./types";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";

//const tenant = getAuthTenant()
const tenant = "exampleTenant";
if (!tenant) {
  throw new Error("No tenant found. Complete verify OTP first.");
}
const companyProfileUrl = () =>
  `${getApiBase()}/${tenant}/client/settings/show`;
const businessHoursUrl = () =>
  `${getApiBase()}/${tenant}/client/settings/business-hours`;

const updateCompanyProfileUrl = () =>
  `${getApiBase()}/${tenant}/client/settings/update`;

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
      `${getApiBase()}/${tenant}/client/settings/validate-short-address`,
      { short_address: address },
    );
    return data ?? { valid: false };
  },
};

export function useGetCompanyDetails() {
  return useQuery({
    queryKey: ["settings", "company-details"],
    queryFn: () => settingsService.getCompanyDetails(),
  });
}

export function useSetCompanyDetails(
  onError?: (error: any) => void | undefined,
  onSuccess?: () => void | undefined,
) {
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (data: CompanyFormData) =>
      settingsService.setCompanyDetails(data),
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
  });
}

export function useSetBusinessHours(
  onError?: (error: any) => void,
  onSuccess?: () => void,
) {
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (data: BusinessHours) => settingsService.setBusinessHours(data),
    onSuccess: () => {
      toast.success(formatMessage({ id: "changedSuccessfully" }));
      onSuccess && onSuccess();
    },
    onError: (error: any) => {
      onError && onError(error);
    },
  });
}
