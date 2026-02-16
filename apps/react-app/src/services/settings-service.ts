import { useMutation, useQuery } from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import type { BusinessHours, CompanyFormData } from "./types";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";

const companyProfileUrl = () =>
  `${getApiBase()}/exampleTenant/client/settings/company-profile`;
const businessHoursUrl = () =>
  `${getApiBase()}/exampleTenant/client/settings/business-hours`;

export const settingsService = {
  async getCompanyDetails() {
    const { data } = await instance.get<{ data: CompanyFormData }>(
      companyProfileUrl(),
    );
    return data.data;
  },

  async setCompanyDetails(
    data: CompanyFormData,
  ): Promise<{ message?: string }> {
    const { data: res } = await instance.post(
      `${companyProfileUrl()}?_method=PUT`,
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
};

export function useGetCompanyDetails() {
  return useQuery({
    queryKey: ["settings", "company-details"],
    queryFn: () => settingsService.getCompanyDetails(),
  });
}

export function useSetCompanyDetails(onError?: (error: any) => void | undefined, onSuccess?: () => void | undefined) {
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (data: CompanyFormData) =>
      settingsService.setCompanyDetails(data),
    onSuccess: () => {
      toast.success(formatMessage({ id: "savedSucceefully" }));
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
    queryFn: () => settingsService.getBusinessHours()
  });
}

export function useSetBusinessHours(onError?: (error: any) => void, onSuccess?: () => void) {
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (data: BusinessHours) => settingsService.setBusinessHours(data),
    onSuccess: () => {
      toast.success(formatMessage({ id: "savedSucceefully" }));
      onSuccess && onSuccess();
    },
    onError: (error: any) => {
      onError && onError(error);
    },
  });
}