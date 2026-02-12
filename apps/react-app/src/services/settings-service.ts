import instance from '../lib/axios-instance'
import type {
  BusinessHours,
  CompanyFormData,
} from "@/modules/settings/types";

export const settingsService = {
  async getCompanyDetails() {
    const { data } = await instance.get<CompanyFormData[]>(
      "exampleTenant/client/settings/company-profile"
    );
    return data;
  },

  async setCompanyDetails(
    data: CompanyFormData[]
  ): Promise<{ message?: string }> {
    const { data: res } = await instance.post(
      "/exampleTenant/client/settings/company-profile",
      data
    );
    return res;
  },

  async getBusinessHours() {
    const { data } = await instance.get<BusinessHours[]>(
      "exampleTenant/client/settings/business-hours"
    );
    return data;
  },

  /** Register with email (creates user, sends OTP) - POST */
  async setBusinessHours(data: BusinessHours[]): Promise<{ message?: string }> {
    const { data: res } = await instance.post(
      "exampleTenant/client/settings/business-hours",
      data
    );
    return res;
  },
};
