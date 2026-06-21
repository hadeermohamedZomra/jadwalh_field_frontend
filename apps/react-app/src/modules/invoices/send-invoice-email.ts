import { getAuthTenant } from "@jadwalh-field/utils";
import { getApiBase } from "@/lib/axios-instance";
import type { UploadedFile } from "@/components/shared";
import type { IntlShape } from "react-intl";
import {
  apiDateStringToIsoDate,
  formatDateWithRegionalPattern,
} from "@/utils/date";
import { formatAmountWithProfileCurrency } from "@/utils/profile-currency";

export const SEND_INVOICE_EMAIL_MAX_ATTACHMENTS_BYTES = 10 * 1024 * 1024;

export const SEND_INVOICE_BLOCKED_ATTACHMENT_EXTENSIONS = [".exe", ".app"];

const BLOCKED_ATTACHMENT_EXTENSIONS = new Set(
  SEND_INVOICE_BLOCKED_ATTACHMENT_EXTENSIONS,
);

const EMAIL_PATTERN =
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

export interface SendInvoiceEmailPayload {
  to: string[];
  language: SendInvoiceEmailLanguage;
  subject: string;
  message: string;
  sendMeCopy: boolean;
  attachInvoicePdf: boolean;
  attachments: File[];
}

export type SendInvoiceEmailLanguage = "en" | "ar";

export interface SendInvoiceEmailDefaultsInput {
  clientEmail?: string | null;
  clientDisplayName: string;
  clientFirstName?: string | null;
  companyName: string;
  invoiceSubject: string;
  invoiceNumber: string;
  totalAmount: number;
  dueDateIso?: string | null;
  currencyCode?: string;
  dateFormat?: string;
  locale: "en" | "ar";
}

export function isValidEmailAddress(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && EMAIL_PATTERN.test(trimmed);
}

/** Split on commas/semicolons when present; otherwise on whitespace. */
export function parseEmailAddressesFromText(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const parts =
    trimmed.includes(",") || trimmed.includes(";")
      ? trimmed.split(/[,;]+/)
      : trimmed.split(/\s+/);

  const unique = new Set<string>();
  for (const part of parts) {
    const candidate = part.trim();
    if (isValidEmailAddress(candidate)) {
      unique.add(candidate.toLowerCase());
    }
  }
  return [...unique];
}

export function isBlockedSendInvoiceAttachment(file: File): boolean {
  const name = file.name.trim().toLowerCase();
  for (const ext of BLOCKED_ATTACHMENT_EXTENSIONS) {
    if (name.endsWith(ext)) return true;
  }
  return false;
}

export function sumSendInvoiceAttachmentBytes(files: File[]): number {
  return files.reduce((sum, file) => sum + (file.size || 0), 0);
}

export function filesToUploadedFiles(files: File[]): UploadedFile[] {
  return files.map((file, index) => ({
    id: `send-invoice-${index}-${file.name}-${file.size}`,
    url: URL.createObjectURL(file),
    name: file.name,
    size: file.size,
    file,
  }));
}

export function extractFilesFromUploadedFiles(files: UploadedFile[]): File[] {
  return files
    .map((item) => item.file)
    .filter((file): file is File => file instanceof File);
}

export function sumUploadedFileBytes(files: UploadedFile[]): number {
  return files.reduce((sum, file) => {
    if (typeof file.size === "number") return sum + file.size;
    return sum + (file.file?.size ?? 0);
  }, 0);
}

export function buildInvoicePdfFileName(invoiceNumber: string): string {
  const num = invoiceNumber.trim().replace(/^#+/, "");
  return num ? `invoice_${num}.pdf` : "invoice.pdf";
}

export function buildInvoicePdfPreviewUrl(
  invoiceId: number | null | undefined,
): string | undefined {
  if (invoiceId == null || !Number.isFinite(invoiceId) || invoiceId <= 0) {
    return undefined;
  }
  return `${getApiBase()}/${getAuthTenant()}/member/invoices/${encodeURIComponent(String(invoiceId))}/pdf`;
}

export function buildDefaultSendInvoiceEmailSubject(input: {
  companyName: string;
  invoiceSubject: string;
}): string {
  const company = input.companyName.trim() || "Company";
  const title = input.invoiceSubject.trim() || "Invoice";
  return `Invoice from ${company} - ${title}`;
}

export function buildDefaultSendInvoiceEmailMessage(
  intl: IntlShape,
  input: SendInvoiceEmailDefaultsInput,
): string {
  const firstName =
    input.clientFirstName?.trim() ||
    input.clientDisplayName.trim().split(/\s+/)[0] ||
    input.clientDisplayName.trim() ||
    "";

  const totalFormatted = formatAmountWithProfileCurrency(
    input.totalAmount,
    intl,
    input.currencyCode ?? "",
  );

  let dueDateLabel = "";
  const dueIso = input.dueDateIso?.trim();
  if (dueIso) {
    const parsed = apiDateStringToIsoDate(dueIso) ?? dueIso;
    dueDateLabel = formatDateWithRegionalPattern(
      new Date(`${parsed}T12:00:00`),
      input.dateFormat,
      input.locale,
    );
  }

  return intl.formatMessage(
    { id: "invoices.sendEmail.defaultMessage" },
    {
      clientFirstName: firstName,
      companyName: input.companyName.trim() || "Company",
      totalAmount: totalFormatted,
      dueDate: dueDateLabel,
    },
    { locale: input.locale },
  );
}

export function buildSendInvoiceEmailDefaults(
  input: SendInvoiceEmailDefaultsInput,
  templatesByLanguage: Record<
    SendInvoiceEmailLanguage,
    { subject: string; message: string }
  >,
  language: SendInvoiceEmailLanguage,
): Omit<SendInvoiceEmailPayload, "attachments"> & { attachments: File[] } {
  const defaultTo = input.clientEmail?.trim()
    ? parseEmailAddressesFromText(input.clientEmail)
    : [];

  const template = templatesByLanguage[language];

  return {
    to: defaultTo,
    language,
    subject: template.subject,
    message: template.message,
    sendMeCopy: false,
    attachInvoicePdf: false,
    attachments: [],
  };
}

export function appendSendInvoiceEmailToFormData(
  formData: FormData,
  email: SendInvoiceEmailPayload,
): void {
  email.to.forEach((address, index) => {
    formData.append(`email_to[${index}]`, address);
  });
  formData.append("email_subject", email.subject.trim());
  formData.append("email_message", email.message.trim());
  formData.append("email_language", email.language);
  formData.append(
    "email_language_key",
    email.language === "ar" ? "1" : "2",
  );
  formData.append("send_me_copy", email.sendMeCopy ? "1" : "0");
  formData.append("attach_invoice_pdf", email.attachInvoicePdf ? "1" : "0");
  email.attachments.forEach((file, index) => {
    formData.append(`email_attachments[${index}]`, file, file.name);
  });
}

export function validateSendInvoiceEmailPayload(
  payload: SendInvoiceEmailPayload,
  intl: IntlShape,
): Partial<Record<"to" | "subject" | "message" | "attachments", string>> {
  const errors: Partial<
    Record<"to" | "subject" | "message" | "attachments", string>
  > = {};

  if (!payload.to.length) {
    errors.to = intl.formatMessage({ id: "invoices.sendEmail.validation.toRequired" });
  } else if (payload.to.some((email) => !isValidEmailAddress(email))) {
    errors.to = intl.formatMessage({ id: "emailInvalidFormat" });
  }

  if (!payload.subject.trim()) {
    errors.subject = intl.formatMessage({
      id: "invoices.sendEmail.validation.subjectRequired",
    });
  }

  if (!payload.message.trim()) {
    errors.message = intl.formatMessage({
      id: "invoices.sendEmail.validation.messageRequired",
    });
  }

  const totalBytes = sumSendInvoiceAttachmentBytes(payload.attachments);
  if (totalBytes > SEND_INVOICE_EMAIL_MAX_ATTACHMENTS_BYTES) {
    errors.attachments = intl.formatMessage(
      { id: "invoices.sendEmail.validation.attachmentsSizeLimit" },
      { limitMb: "10.00" },
    );
  }

  return errors;
}
