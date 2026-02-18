import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import type { TeamMember, AddTeamMemberDto, PaginatedResponse } from "./types";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";

const usersUrl = () => `${getApiBase()}/${getAuthTenant()}/client/users`;

export const teamService = {
  async getTeamMembers(params?: { page?: number; limit?: number; search?: string }) {
    const { data } = await instance.get<PaginatedResponse<TeamMember>>(
      usersUrl(),
      { params },
    );
    return data;
  },

  async addTeamMember(dto: AddTeamMemberDto) {
    const formData = new FormData();
    formData.append("first_name", dto.first_name);
    formData.append("last_name", dto.last_name);
    formData.append("email", dto.email);
    formData.append("phone_country_code", dto.phone_country_code);
    formData.append("phone_national_number", dto.phone_national_number);
    formData.append("role", dto.role);
    formData.append("street_1", dto.street_1);
    formData.append("city", dto.city);
    formData.append("province", dto.province);
    formData.append("short_address", dto.short_address);
    if (dto.image) {
      formData.append("image", dto.image);
    }

    const { data } = await instance.post(usersUrl(), formData);
    return data;
  },

  async deactivateUser(id: number) {
    const { data } = await instance.put(`${usersUrl()}/${id}/deactivate`);
    return data;
  },

  async resendInvitation(id: number) {
    const { data } = await instance.post(`${usersUrl()}/${id}/resend-invitation`, { user: id });
    return data;
  },
};

export function useGetTeamMembers(params?: { page?: number; limit?: number; search?: string }) {
  return useQuery({
    queryKey: ["team-members", params],
    queryFn: () => teamService.getTeamMembers(params),
  });
}

export function useAddTeamMember(onSuccess?: () => void, onError?: (error: any) => void) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: AddTeamMemberDto) => teamService.addTeamMember(dto),
    onSuccess: () => {
      toast.success(formatMessage({ id: "settings.userAdded" }));
      queryClient.invalidateQueries({ queryKey: ["team-members"] });
      onSuccess?.();
    },
    onError: (error: any) => {
      onError?.(error);
    },
  });
}

export function useDeactivateUser(onSuccess?: () => void) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => teamService.deactivateUser(id),
    onSuccess: () => {
      toast.success(formatMessage({ id: "settings.userDeactivated" }));
      queryClient.invalidateQueries({ queryKey: ["team-members"] });
      onSuccess?.();
    },
  });
}

export function useResendInvitation(onSuccess?: () => void) {
  const { formatMessage } = useIntl();

  return useMutation({
    mutationFn: (id: number) => teamService.resendInvitation(id),
    onSuccess: () => {
      toast.success(formatMessage({ id: "settings.invitationSent" }));
      onSuccess?.();
    },
  });
}
