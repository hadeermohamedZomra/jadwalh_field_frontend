import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import type {
  TeamMember,
  AddTeamMemberDto,
  EditTeamMemberDto,
  PaginatedResponse,
  ApiScheduleResponse,
  ApiScheduleWrite,
  UpdateScheduleDto,
} from "./types";
import { appendJsonRowValueToFormData } from "@/modules/customFields/form/customFieldFormValues";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";

const usersUrl = () => `${getApiBase()}/${getAuthTenant()}/member/users`;

function appendCustomFieldRowsToFormData(
  formData: FormData,
  rows: AddTeamMemberDto["custom_fields"],
): void {
  (rows ?? []).forEach((row, index) => {
    formData.append(`custom_fields[${index}][id]`, String(row.id));
    appendJsonRowValueToFormData(
      formData,
      `custom_fields[${index}][value]`,
      row.value,
    );
  });
}

function parseUsersListResponse(body: unknown): unknown[] {
  if (Array.isArray(body)) return body;
  if (body == null || typeof body !== "object") return [];

  const record = body as Record<string, unknown>;
  const arrayKeys = ["data", "users", "members", "items", "results"];

  for (const key of arrayKeys) {
    const value = record[key];
    if (Array.isArray(value)) return value;
  }

  const nested = record.data;
  if (nested != null && typeof nested === "object" && !Array.isArray(nested)) {
    const nestedRecord = nested as Record<string, unknown>;
    for (const key of arrayKeys) {
      const value = nestedRecord[key];
      if (Array.isArray(value)) return value;
    }
  }

  return [];
}

export const teamService = {
  async getTeamMembers(params?: {
    page?: number;
    limit?: number;
    search?: string;
  }) {
    const { data } = await instance.get<PaginatedResponse<TeamMember>>(
      usersUrl(),
      { params },
    );
    return data;
  },

  async getAllTeamMembers(showVerifiedOnly: boolean = false) {
    const { data } = !showVerifiedOnly
      ? await instance.get<unknown>(`${usersUrl()}/list`)
      : await instance.get<unknown>(`${usersUrl()}/list?verified=1`);
    return parseUsersListResponse(data);
  },

  async getTeamMembersList() {
    const { data } = await instance.get<unknown>(`${usersUrl()}/list`);
    return parseUsersListResponse(data);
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
    formData.append("survey", String(dto.survey));
    formData.append(
      "reassign_incomplete_invoice_reminders",
      String(dto.reassign_incomplete_invoice_reminders),
    );
    formData.append("invitation_language", dto.invitation_language);
    appendCustomFieldRowsToFormData(formData, dto.custom_fields);

    const { data } = await instance.post(usersUrl(), formData);
    return data;
  },

  async getTeamMember(id: number) {
    const { data } = await instance.get<{ data: TeamMember }>(
      `${usersUrl()}/${id}`,
    );
    return data.data;
  },

  async editTeamMember(id: number, dto: EditTeamMemberDto) {
    const formData = new FormData();
    formData.append("_method", "PUT");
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
    } else if (dto.remove_image) {
      formData.append("remove_image", "1");
    }
    formData.append("survey", String(dto.survey));
    formData.append(
      "reassign_incomplete_invoice_reminders",
      String(dto.reassign_incomplete_invoice_reminders),
    );
    formData.append("invitation_language", dto.invitation_language);
    appendCustomFieldRowsToFormData(formData, dto.custom_fields);

    const { data } = await instance.post(`${usersUrl()}/${id}`, formData);
    return data;
  },

  async deactivateUser(id: number) {
    const { data } = await instance.put(`${usersUrl()}/${id}/deactivate`);
    return data;
  },

  async activateUser(id: number) {
    const { data } = await instance.put(`${usersUrl()}/${id}/activate`);
    return data;
  },

  async resendInvitation(id: number) {
    const { data } = await instance.post(
      `${usersUrl()}/${id}/resend-invitation`,
      { user: id },
    );
    return data;
  },

  /** POST `…/member/users/:id/send-verification-email` — email verification OTP for the signed-in user. */
  async sendVerificationEmail(id: number) {
    const { data } = await instance.post(
      `${usersUrl()}/${encodeURIComponent(String(id))}/send-verification-email`,
      undefined,
      { skipGlobalErrorToast: true },
    );
    return data;
  },

  /** PUT `…/member/users/:id/verify-email` — marks email verified when opened from the inbox link. */
  async verifyEmail(
    userId: number,
    options?: { token?: string; email?: string; tenant?: string },
  ) {
    const tenant = options?.tenant?.trim() || getAuthTenant();
    if (!tenant) {
      throw new Error("Missing tenant");
    }

    const params: Record<string, string> = {
      user: String(userId),
      tenant,
    };
    const token = options?.token?.trim();
    const email = options?.email?.trim();
    if (token) params.token = token;
    if (email) params.email = email;

    const { data } = await instance.put<unknown>(
      `${getApiBase()}/${encodeURIComponent(tenant)}/member/users/${encodeURIComponent(String(userId))}/verify-email`,
      {},
      { params, skipGlobalErrorToast: true },
    );
    return data;
  },

  async getUserSchedule(id: number) {
    const { data } = await instance.get<{ data: ApiScheduleResponse }>(
      `${usersUrl()}/${id}/schedule`,
    );
    return data.data;
  },

  async updateUserSchedule(id: number, schedule: ApiScheduleWrite) {
    const dto: UpdateScheduleDto = { _method: "put", ...schedule };
    const { data } = await instance.put(`${usersUrl()}/${id}/schedule`, dto);
    return data;
  },
};

export function useGetTeamMembers(params?: {
  page?: number;
  limit?: number;
  search?: string;
}) {
  return useQuery({
    queryKey: ["team-members", params],
    queryFn: () => teamService.getTeamMembers(params),
  });
}

export function useAddTeamMember(
  onSuccess?: () => void,
  onError?: (error: any) => void,
) {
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

export function useGetTeamMember(id: number | null) {
  return useQuery({
    queryKey: ["team-members", id],
    queryFn: () => teamService.getTeamMember(id!),
    enabled: !!id,
  });
}

export function useEditTeamMember(
  onSuccess?: () => void,
  onError?: (error: any) => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: EditTeamMemberDto }) =>
      teamService.editTeamMember(id, dto),
    onSuccess: () => {
      toast.success(formatMessage({ id: "editMember.userUpdatedSuccess" }));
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

export function useActivateUser(onSuccess?: () => void) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => teamService.activateUser(id),
    onSuccess: () => {
      toast.success(formatMessage({ id: "settings.userActivated" }));
      queryClient.invalidateQueries({ queryKey: ["team-members"] });
      onSuccess?.();
    },
  });
}

export function useResendInvitation(onSuccess?: () => void) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => teamService.resendInvitation(id),
    onSuccess: () => {
      toast.success(formatMessage({ id: "settings.invitationSent" }));
      queryClient.invalidateQueries({ queryKey: ["team-members"] });
      onSuccess?.();
    },
  });
}

export function useGetUserSchedule(userId: number | null) {
  return useQuery({
    queryKey: ["user-schedule", userId],
    queryFn: () => teamService.getUserSchedule(userId!),
    enabled: !!userId,
  });
}

export function useUpdateUserSchedule(onSuccess?: () => void) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      schedule,
    }: {
      id: number;
      schedule: ApiScheduleWrite;
    }) => teamService.updateUserSchedule(id, schedule),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["user-schedule", variables.id],
      });
      onSuccess?.();
    },
    onError: () => {
      toast.error(formatMessage({ id: "editMember.scheduleUpdateFailed" }));
    },
  });
}

export function useGetAllTeamMembers(options?: { enabled?: boolean, showVerifiedOnly?: boolean }) {
  return useQuery({
    queryKey: ["team-members", "all"],
    queryFn: () => teamService.getAllTeamMembers(options?.showVerifiedOnly ?? false),
    enabled: options?.enabled !== false,
    /** Roster changes rarely; avoids refetch when a nested observer remounts (e.g. visits filter → list remount). */
    staleTime: 2 * 60 * 1000,
  });
}

export function useGetTeamMembersList(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["team-members", "list"],
    queryFn: () => teamService.getTeamMembersList(),
    enabled: options?.enabled !== false,
    staleTime: 2 * 60 * 1000,
  });
}
