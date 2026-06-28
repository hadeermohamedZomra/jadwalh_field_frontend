import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import { getBackendErrorMessage } from "@/utils/form-errors";

export type EmailTemplateType = "new-invoice";

export interface EmailTemplatePayload {
  subject_en: string;
  subject_ar: string;
  body_en: string;
  body_ar: string;
}

const emailTemplateUrl = (type: EmailTemplateType) =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/email-templates/${type}`;

function normalizeEmailTemplatePayload(raw: unknown): EmailTemplatePayload {
  const r =
    raw != null && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const inner =
    r.data != null && typeof r.data === "object" && !Array.isArray(r.data)
      ? (r.data as Record<string, unknown>)
      : r;

  return {
    subject_en: String(inner.subject_en ?? ""),
    subject_ar: String(inner.subject_ar ?? ""),
    body_en: String(inner.body_en ?? ""),
    body_ar: String(inner.body_ar ?? ""),
  };
}

export const emailTemplatesService = {
  async get(type: EmailTemplateType): Promise<EmailTemplatePayload> {
    const { data } = await instance.get<unknown>(emailTemplateUrl(type));
    return normalizeEmailTemplatePayload(data);
  },

  async update(
    type: EmailTemplateType,
    payload: EmailTemplatePayload,
  ): Promise<void> {
    await instance.put(emailTemplateUrl(type), payload);
  },
};

export function useGetEmailTemplate(
  type: EmailTemplateType,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["settings", "email-template", type],
    queryFn: () => emailTemplatesService.get(type),
    enabled: Boolean(getAuthTenant()) && (options?.enabled ?? true),
  });
}

export function useUpdateEmailTemplate(
  type: EmailTemplateType,
  options?: { onSuccess?: () => void },
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: EmailTemplatePayload) =>
      emailTemplatesService.update(type, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["settings", "email-template", type],
      });
      toast.success(formatMessage({ id: "changedSuccessfully" }));
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      toast.error(
        getBackendErrorMessage(error) ??
          formatMessage({ id: "auth.errorGeneric" }),
      );
    },
  });
}
