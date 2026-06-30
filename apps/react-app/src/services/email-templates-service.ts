import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import { getBackendErrorMessage } from "@/utils/form-errors";

export type EmailTemplateType = "new-invoice" | "new-quote" | "quote-approval";

export interface EmailTemplatePayload {
  subject_en: string;
  subject_ar: string;
  body_en: string;
  body_ar: string;
}

/** Parsed GET response: editable content plus server default for Reset. */
export interface EmailTemplateApiResult {
  /** Custom when present, otherwise default — shown in the editor on open. */
  template: EmailTemplatePayload;
  /** Server `default` block — restored when the user clicks Reset. */
  defaultTemplate: EmailTemplatePayload;
}

const emailTemplateUrl = (type: EmailTemplateType) =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/email-templates/${type}`;

function readEmailTemplateString(raw: unknown): string {
  return raw != null && String(raw).trim() !== "" ? String(raw) : "";
}

/** Unescapes API bodies that store newlines as literal `\\n`. */
export function normalizeEmailTemplateBody(
  raw: string | null | undefined,
): string {
  if (raw == null) return "";
  return String(raw)
    .replace(/\r\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t");
}

function readEmailTemplateContentBlock(raw: unknown): EmailTemplatePayload {
  const record =
    raw != null && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  return {
    subject_en: readEmailTemplateString(record.subject_en),
    subject_ar: readEmailTemplateString(record.subject_ar),
    body_en: normalizeEmailTemplateBody(
      record.body_en != null ? String(record.body_en) : "",
    ),
    body_ar: normalizeEmailTemplateBody(
      record.body_ar != null ? String(record.body_ar) : "",
    ),
  };
}

export function emailTemplateContentHasValues(
  content: EmailTemplatePayload | null | undefined,
): boolean {
  if (content == null) return false;
  return Boolean(
    content.subject_en.trim() ||
      content.subject_ar.trim() ||
      content.body_en.trim() ||
      content.body_ar.trim(),
  );
}

function pickEmailTemplateContentSource(data: {
  default?: unknown;
  custom?: unknown;
}): EmailTemplatePayload {
  const custom = readEmailTemplateContentBlock(data.custom);
  if (emailTemplateContentHasValues(custom)) {
    return custom;
  }
  return readEmailTemplateContentBlock(data.default);
}

/** Parses GET email-template API responses (custom with default fallback). */
export function parseEmailTemplateApiResponse(
  raw: unknown,
): EmailTemplateApiResult {
  const root =
    raw != null && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const inner =
    root.data != null && typeof root.data === "object" && !Array.isArray(root.data)
      ? (root.data as Record<string, unknown>)
      : root;

  if (inner.default != null || inner.custom != null) {
    const defaultTemplate = readEmailTemplateContentBlock(inner.default);
    const template = pickEmailTemplateContentSource({
      default: inner.default,
      custom: inner.custom,
    });
    return { template, defaultTemplate };
  }

  const flat = readEmailTemplateContentBlock(inner);
  return { template: flat, defaultTemplate: flat };
}

/** @deprecated Use parseEmailTemplateApiResponse for default-aware flows. */
export function normalizeEmailTemplatePayload(raw: unknown): EmailTemplatePayload {
  return parseEmailTemplateApiResponse(raw).template;
}

export const emailTemplatesService = {
  async get(type: EmailTemplateType): Promise<EmailTemplateApiResult> {
    const { data } = await instance.get<unknown>(emailTemplateUrl(type));
    return parseEmailTemplateApiResponse(data);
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
