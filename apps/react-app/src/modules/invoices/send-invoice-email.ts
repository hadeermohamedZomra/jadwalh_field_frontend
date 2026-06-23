import { getAuthTenant } from "@jadwalh-field/utils";
import type { IntlShape } from "react-intl";
import { getApiBase } from "@/lib/axios-instance";
import type { UploadedFile } from "@/components/shared";
import {
  formatDateWithRegionalPattern,
  formatIsoDateWithRegionalPattern,
} from "@/utils/date";
import type { ProfileCurrencyValue } from "@/services/types";
import { formatAmountWithProfileCurrency } from "@/utils/profile-currency";

export const SEND_INVOICE_EMAIL_MAX_ATTACHMENTS_BYTES = 10 * 1024 * 1024;

/** Set to `true` when POST `…/invoices/send-email-defaults` is available on the backend. */
export const SEND_INVOICE_EMAIL_DEFAULTS_API_ENABLED = false;

export const SEND_INVOICE_BLOCKED_ATTACHMENT_EXTENSIONS = [".exe", ".app"];

const BLOCKED_ATTACHMENT_EXTENSIONS = new Set(
  SEND_INVOICE_BLOCKED_ATTACHMENT_EXTENSIONS,
);

const EMAIL_PATTERN =
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

export interface SendInvoiceEmailPayload {
  to: string[];
  cc?: string[];
  replyTo?: string;
  language: SendInvoiceEmailLanguage;
  subject: string;
  message: string;
  sendMeCopy: boolean;
  attachInvoicePdf: boolean;
  attachments: File[];
}

export type SendInvoiceEmailLanguage = "en" | "ar";

export type InvoiceEmailTemplatesByLanguage = Record<
  SendInvoiceEmailLanguage,
  { subject: string; message: string }
>;

export type SendInvoiceEmailReplyToOption = SendInvoiceEmailContactOption;

export interface SendInvoiceEmailDefaultsBundle {
  defaults: Omit<SendInvoiceEmailPayload, "attachments"> & { attachments: File[] };
  templatesByLanguage: InvoiceEmailTemplatesByLanguage;
  contactOptions: SendInvoiceEmailContactOption[];
  replyToOptions: SendInvoiceEmailReplyToOption[];
  defaultReplyTo?: string;
  clientDisplayName?: string;
  invoicePdfUrl?: string;
  templateVariables?: SendInvoiceEmailTemplateVariables;
}

/** Dev/test templates with `{{VAR}}` placeholders when the defaults API is off. */
export const SEND_INVOICE_EMAIL_DUMMY_TEMPLATES: InvoiceEmailTemplatesByLanguage = {
  en: {
    subject: "Invoice {{INVOICE_NUMBER}} from {{YOUR_BRANDING}}",
    message: [
      "Dear {{CLIENT_FIRST_NAME}} {{CLIENT_LAST_NAME}},",
      "",
      "Date: {{CURRENT_DATE}}",
      "",
      "Client: {{CLIENT_NAME}}",
      "Company: {{CLIENT_COMPANY_NAME}}",
      "Title: {{CLIENT_TITLE}}",
      "Account balance: {{CLIENT_ACCOUNT_BALANCE}}",
      "",
      "From {{COMPANY_NAME}} ({{YOUR_BRANDING}})",
      "Contact: {{CONTACT_EMAIL}} | {{PHONE_NUMBER}}",
      "",
      "Invoice #{{INVOICE_NUMBER}} — {{INVOICE_SUBJECT}}",
      "Due date: {{INVOICE_DUE_DATE}}",
      "Total: {{INVOICE_TOTAL}}",
      "Discount: {{INVOICE_DISCOUNT_AMOUNT}}",
      "Deposit: {{INVOICE_DEPOSIT_AMOUNT}}",
      "Total after deposits: {{INVOICE_TOTAL_AFTER_DEPOSITS}}",
      "Balance: {{INVOICE_BALANCE}}",
      "",
      "Job #{{JOB_NUMBER}}",
      "",
      "Thank you,",
      "{{YOUR_BRANDING}}",
    ].join("\n"),
  },
  ar: {
    subject: "فاتورة {{INVOICE_NUMBER}} من {{YOUR_BRANDING}}",
    message: [
      "عزيزي {{CLIENT_FIRST_NAME}} {{CLIENT_LAST_NAME}}،",
      "",
      "التاريخ: {{CURRENT_DATE}}",
      "",
      "العميل: {{CLIENT_NAME}}",
      "الشركة: {{CLIENT_COMPANY_NAME}}",
      "المسمى الوظيفي: {{CLIENT_TITLE}}",
      "رصيد الحساب: {{CLIENT_ACCOUNT_BALANCE}}",
      "",
      "من {{COMPANY_NAME}} ({{YOUR_BRANDING}})",
      "التواصل: {{CONTACT_EMAIL}} | {{PHONE_NUMBER}}",
      "",
      "فاتورة #{{INVOICE_NUMBER}} — {{INVOICE_SUBJECT}}",
      "تاريخ الاستحقاق: {{INVOICE_DUE_DATE}}",
      "الإجمالي: {{INVOICE_TOTAL}}",
      "الخصم: {{INVOICE_DISCOUNT_AMOUNT}}",
      "العربون: {{INVOICE_DEPOSIT_AMOUNT}}",
      "الإجمالي بعد الدفعات: {{INVOICE_TOTAL_AFTER_DEPOSITS}}",
      "الرصيد: {{INVOICE_BALANCE}}",
      "",
      "العمل #{{JOB_NUMBER}}",
      "",
      "مع التحية،",
      "{{YOUR_BRANDING}}",
    ].join("\n"),
  },
};

export function createEmptySendInvoiceEmailDefaultsBundle(): SendInvoiceEmailDefaultsBundle {
  return {
    defaults: {
      to: [],
      cc: [],
      replyTo: undefined,
      language: "en",
      subject: SEND_INVOICE_EMAIL_DUMMY_TEMPLATES.en.subject,
      message: SEND_INVOICE_EMAIL_DUMMY_TEMPLATES.en.message,
      sendMeCopy: false,
      attachInvoicePdf: true,
      attachments: [],
    },
    templatesByLanguage: {
      en: { ...SEND_INVOICE_EMAIL_DUMMY_TEMPLATES.en },
      ar: { ...SEND_INVOICE_EMAIL_DUMMY_TEMPLATES.ar },
    },
    contactOptions: [],
    replyToOptions: [],
  };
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

function asRecord(value: unknown): Record<string, unknown> {
  return value != null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function readString(
  record: Record<string, unknown>,
  ...keys: string[]
): string {
  for (const key of keys) {
    const raw = record[key];
    if (typeof raw === "string" && raw.trim()) return raw.trim();
  }
  return "";
}

function readBoolean(record: Record<string, unknown>, ...keys: string[]): boolean {
  for (const key of keys) {
    const raw = record[key];
    if (raw === true || raw === 1 || raw === "1") return true;
    if (raw === false || raw === 0 || raw === "0") return false;
  }
  return false;
}

function unwrapApiData(body: unknown): Record<string, unknown> {
  const root = asRecord(body);
  const data = root.data;
  if (data != null && typeof data === "object" && !Array.isArray(data)) {
    return asRecord(data);
  }
  return root;
}

export function parseSendInvoiceEmailLanguage(
  raw: unknown,
  fallback: SendInvoiceEmailLanguage = "en",
): SendInvoiceEmailLanguage {
  if (raw === "ar" || raw === 1 || raw === "1") return "ar";
  if (raw === "en" || raw === 2 || raw === "2") return "en";
  if (typeof raw === "string") {
    const normalized = raw.trim().toLowerCase();
    if (normalized === "ar" || /arab|عرب/.test(normalized)) return "ar";
    if (normalized === "en" || /english/.test(normalized)) return "en";
  }
  return fallback;
}

function parseSendInvoiceEmailToList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    const merged: string[] = [];
    for (const item of raw) {
      if (typeof item === "string") {
        merged.push(...parseEmailAddressesFromText(item));
      }
    }
    return [...new Set(merged)];
  }
  if (typeof raw === "string") {
    return parseEmailAddressesFromText(raw);
  }
  return [];
}

function readTemplatePair(
  record: Record<string, unknown> | undefined,
): { subject: string; message: string } {
  if (!record) return { subject: "", message: "" };
  return {
    subject: readString(record, "subject", "email_subject", "title"),
    message: readString(record, "message", "email_message", "body", "content"),
  };
}

function extractTemplatesByLanguage(
  record: Record<string, unknown>,
  selectedLanguage: SendInvoiceEmailLanguage,
): InvoiceEmailTemplatesByLanguage {
  const empty: InvoiceEmailTemplatesByLanguage = {
    en: { subject: "", message: "" },
    ar: { subject: "", message: "" },
  };

  const templatesRoot =
    record.language_templates ??
    record.templates ??
    record.email_templates ??
    record.template;

  if (templatesRoot != null && typeof templatesRoot === "object") {
    const templates = asRecord(templatesRoot);
    const en = readTemplatePair(
      asRecord(templates.en ?? templates.english ?? templates["2"]),
    );
    const ar = readTemplatePair(
      asRecord(templates.ar ?? templates.arabic ?? templates["1"]),
    );
    if (en.subject || en.message || ar.subject || ar.message) {
      return { en, ar };
    }
  }

  const currentSubject = readString(
    record,
    "email_subject",
    "subject",
    "default_subject",
  );
  const currentMessage = readString(
    record,
    "email_message",
    "message",
    "default_message",
    "body",
  );
  empty[selectedLanguage] = {
    subject: currentSubject,
    message: currentMessage,
  };
  return empty;
}

function mapSendInvoiceContactOptionsFromApi(raw: unknown): SendInvoiceEmailContactOption[] {
  const list = Array.isArray(raw) ? raw : [];
  const options: SendInvoiceEmailContactOption[] = [];
  const seenEmails = new Set<string>();

  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const email = readString(row, "email", "email_address");
    if (!isValidEmailAddress(email)) continue;
    const key = email.toLowerCase();
    if (seenEmails.has(key)) continue;
    seenEmails.add(key);

    const idRaw = row.id ?? row.contact_id;
    const id =
      idRaw != null && String(idRaw).trim()
        ? `contact-${String(idRaw)}`
        : `contact-${key}`;
    const name = [
      row.title_value,
      row.first_name,
      row.last_name,
      row.name,
    ]
      .map((part) => (part != null ? String(part).trim() : ""))
      .filter(Boolean)
      .join(" ");

    options.push({
      id,
      name: name || email,
      email,
    });
  }

  return options;
}

/** Maps POST `…/member/invoices/send-email-defaults` (or `…/:id/send-email-defaults`). */
export function mapSendInvoiceEmailDefaultsBundleFromApi(
  body: unknown,
): SendInvoiceEmailDefaultsBundle {
  const record = unwrapApiData(body);
  const emailBlock = asRecord(
    record.email ?? record.send_email ?? record.email_defaults ?? record,
  );

  const language = parseSendInvoiceEmailLanguage(
    emailBlock.email_language ??
      emailBlock.language ??
      emailBlock.email_language_key ??
      emailBlock.language_key,
  );

  const templatesByLanguage = extractTemplatesByLanguage(emailBlock, language);
  const activeTemplate = templatesByLanguage[language];

  const replyToRaw = readString(
    emailBlock,
    "reply_to",
    "email_reply_to",
    "reply_to_email",
  );
  const defaultReplyToRaw = readString(
    emailBlock,
    "default_reply_to",
    "reply_to_default",
    "email_default_reply_to",
  );

  const defaults: SendInvoiceEmailDefaultsBundle["defaults"] = {
    to: parseSendInvoiceEmailToList(
      emailBlock.email_to ?? emailBlock.to ?? emailBlock.recipients,
    ),
    cc: parseSendInvoiceEmailToList(
      emailBlock.email_cc ?? emailBlock.cc ?? emailBlock.cc_recipients,
    ),
    replyTo: isValidEmailAddress(replyToRaw) ? replyToRaw : undefined,
    language,
    subject:
      readString(emailBlock, "email_subject", "subject") ||
      activeTemplate.subject,
    message:
      readString(emailBlock, "email_message", "message", "body") ||
      activeTemplate.message,
    sendMeCopy: readBoolean(
      emailBlock,
      "send_me_copy",
      "send_me_a_copy",
      "email_send_me_copy",
    ),
    attachInvoicePdf: readBoolean(
      emailBlock,
      "attach_invoice_pdf",
      "attach_pdf",
      "email_attach_invoice_pdf",
    ),
    attachments: [],
  };

  const contacts = mapSendInvoiceContactOptionsFromApi(
    emailBlock.contacts ?? record.contacts,
  );

  const replyToOptions = mapSendInvoiceContactOptionsFromApi(
    emailBlock.verified_users ??
      emailBlock.reply_to_options ??
      emailBlock.verified_user_emails ??
      record.verified_users,
  );

  const defaultReplyTo = isValidEmailAddress(defaultReplyToRaw)
    ? defaultReplyToRaw
    : replyToOptions.some(
          (option) =>
            option.email.toLowerCase() === replyToRaw.toLowerCase(),
        )
      ? replyToRaw
      : undefined;

  const clientDisplayName = readString(
    record,
    "client_name",
    "client_display_name",
    "clientName",
  );

  const invoicePdfUrl = readString(
    emailBlock,
    "pdf_url",
    "invoice_pdf_url",
    "pdf_file_url",
  );

  return {
    defaults,
    templatesByLanguage,
    contactOptions: contacts,
    replyToOptions,
    defaultReplyTo,
    clientDisplayName: clientDisplayName || undefined,
    invoicePdfUrl: invoicePdfUrl || undefined,
  };
}

export function appendSendInvoiceEmailToFormData(
  formData: FormData,
  email: SendInvoiceEmailPayload,
): void {
  email.to.forEach((address, index) => {
    formData.append(`email_to[${index}]`, address);
  });
  if (email.cc?.length) {
    email.cc.forEach((address, index) => {
      formData.append(`email_cc[${index}]`, address);
    });
  }
  const replyTo = email.replyTo?.trim();
  if (replyTo) {
    formData.append("email_reply_to", replyTo);
    formData.append("reply_to", replyTo);
  }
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
): Partial<
  Record<
    "to" | "cc" | "replyTo" | "subject" | "message" | "attachments",
    string
  >
> {
  const errors: Partial<
    Record<
      "to" | "cc" | "replyTo" | "subject" | "message" | "attachments",
      string
    >
  > = {};

  if (!payload.to.length) {
    errors.to = intl.formatMessage({ id: "invoices.sendEmail.validation.toRequired" });
  } else if (payload.to.some((email) => !isValidEmailAddress(email))) {
    errors.to = intl.formatMessage({ id: "emailInvalidFormat" });
  }

  if (payload.cc?.length) {
    if (payload.cc.some((email) => !isValidEmailAddress(email))) {
      errors.cc = intl.formatMessage({ id: "emailInvalidFormat" });
    }
  }

  const replyTo = payload.replyTo?.trim();
  if (replyTo && !isValidEmailAddress(replyTo)) {
    errors.replyTo = intl.formatMessage({ id: "emailInvalidFormat" });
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

export interface SendInvoiceEmailContactOption {
  id: string;
  name: string;
  email: string;
  /** When true, shown under the primary client section in contact pickers. */
  isPrimary?: boolean;
}

export interface BuildSendInvoiceEmailContactOptionsInput {
  primaryClient?: {
    id?: number | string;
    name: string;
    email?: string | null;
  } | null;
  contacts?: SendInvoiceEmailContactOption[];
}

/** Merges primary client email with additional contacts for To/CC pickers. */
export function buildSendInvoiceEmailContactOptions(
  input: BuildSendInvoiceEmailContactOptionsInput,
): SendInvoiceEmailContactOption[] {
  const options: SendInvoiceEmailContactOption[] = [];
  const seenEmails = new Set<string>();

  const primaryEmail = input.primaryClient?.email?.trim();
  if (primaryEmail && isValidEmailAddress(primaryEmail)) {
    const key = primaryEmail.toLowerCase();
    seenEmails.add(key);
    const name = input.primaryClient?.name.trim() || primaryEmail;
    options.push({
      id: `primary-client-${input.primaryClient?.id ?? key}`,
      name,
      email: primaryEmail,
      isPrimary: true,
    });
  }

  for (const contact of input.contacts ?? []) {
    const email = contact.email.trim();
    if (!isValidEmailAddress(email)) continue;
    const key = email.toLowerCase();
    if (seenEmails.has(key)) continue;
    seenEmails.add(key);
    options.push({
      ...contact,
      email,
      isPrimary: false,
    });
  }

  return options;
}

export function mapSendInvoiceContactOptionsFromList(
  raw: unknown,
): SendInvoiceEmailContactOption[] {
  return mapSendInvoiceContactOptionsFromApi(raw);
}

export function mergeEmailIntoSendInvoiceToList(
  emails: string[],
  email: string,
): string[] {
  const trimmed = email.trim();
  if (!isValidEmailAddress(trimmed)) return emails;
  const key = trimmed.toLowerCase();
  if (emails.some((item) => item.toLowerCase() === key)) return emails;
  return [...emails, key];
}

/** Maps GET `…/member/users/list` rows to reply-to dropdown options (`id`, `name`, `email`). */
export function buildSendInvoiceReplyToOptionsFromTeamMembers(
  members: unknown[],
): SendInvoiceEmailReplyToOption[] {
  if (!Array.isArray(members)) return [];

  const options: SendInvoiceEmailReplyToOption[] = [];
  const seenIds = new Set<string>();

  for (const item of members) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;

    const idRaw = row.id;
    if (idRaw == null || String(idRaw).trim() === "") continue;
    const id = String(idRaw);
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const first = String(row.first_name ?? "").trim();
    const last = String(row.last_name ?? "").trim();
    const fromFirstLast = `${first} ${last}`.trim();
    const name =
      String(row.name ?? "").trim() ||
      String(row.full_name ?? "").trim() ||
      fromFirstLast ||
      String(row.email ?? "").trim() ||
      id;
    const email = String(row.email ?? row.email_address ?? "").trim();

    options.push({ id, name, email });
  }

  return options.sort((a, b) => a.name.localeCompare(b.name));
}

/** Placeholder keys returned by send-email template APIs (`{{CURRENT_DATE}}`, etc.). */
export type SendInvoiceEmailTemplateVariables = Record<string, string>;

export interface BuildSendInvoiceEmailTemplateVariablesInput {
  language?: SendInvoiceEmailLanguage;
  dateFormat?: string;
  currencyCode?: ProfileCurrencyValue;
  client?: {
    firstName?: string;
    lastName?: string;
    name?: string;
    companyName?: string;
    title?: string;
    accountBalance?: number | null;
    phoneCountryCode?: string;
    phoneNationalNumber?: string;
    email?: string;
  };
  business?: {
    brandingName?: string;
    companyName?: string;
    contactEmail?: string;
    phoneCountryCode?: string;
    phoneNationalNumber?: string;
  };
  invoice?: {
    number?: string;
    subject?: string;
    dueDate?: string | null;
    total?: number | null;
    discountAmount?: number | null;
    depositAmount?: number | null;
    balance?: number | null;
    totalAfterDeposits?: number | null;
  };
  job?: {
    number?: string;
  };
}

function formatSendInvoiceTemplatePhone(
  countryCode?: string,
  nationalNumber?: string,
): string {
  const cc = countryCode?.trim() ?? "";
  const num = nationalNumber?.trim() ?? "";
  if (!cc && !num) return "";
  if (cc && num) return `${cc} ${num}`.trim();
  return cc || num;
}

function formatSendInvoiceTemplateMoney(
  amount: number | null | undefined,
  intl: IntlShape,
  currencyCode?: ProfileCurrencyValue,
): string {
  if (amount == null || !Number.isFinite(amount)) return "";
  return formatAmountWithProfileCurrency(amount, intl, currencyCode ?? "");
}

function formatSendInvoiceTemplateDate(
  value: string | null | undefined,
  dateFormat: string | undefined,
  language: SendInvoiceEmailLanguage,
): string {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return "";
  return formatIsoDateWithRegionalPattern(trimmed, dateFormat, language);
}

function formatSendInvoiceTemplateCurrentDate(
  dateFormat: string | undefined,
  language: SendInvoiceEmailLanguage,
): string {
  return formatDateWithRegionalPattern(new Date(), dateFormat, language);
}

function stripInvoiceNumberHash(value: string | undefined): string {
  return String(value ?? "").trim().replace(/^#+\s*/, "");
}

/** Builds `{{VAR}}` replacement map for invoice send-email subject/body templates. */
export function buildSendInvoiceEmailTemplateVariables(
  input: BuildSendInvoiceEmailTemplateVariablesInput,
  intl: IntlShape,
): SendInvoiceEmailTemplateVariables {
  const language = input.language ?? "en";
  const dateFormat = input.dateFormat;
  const currencyCode = input.currencyCode;

  const client = input.client ?? {};
  const business = input.business ?? {};
  const invoice = input.invoice ?? {};
  const job = input.job ?? {};

  const clientFirstName = client.firstName?.trim() ?? "";
  const clientLastName = client.lastName?.trim() ?? "";
  const clientNameFromParts = [clientFirstName, clientLastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  const clientName = client.name?.trim() || clientNameFromParts;

  const invoiceTotal =
    invoice.total != null && Number.isFinite(invoice.total) ? invoice.total : null;
  const depositAmount =
    invoice.depositAmount != null && Number.isFinite(invoice.depositAmount)
      ? invoice.depositAmount
      : null;
  const totalAfterDeposits =
    invoice.totalAfterDeposits != null &&
    Number.isFinite(invoice.totalAfterDeposits)
      ? invoice.totalAfterDeposits
      : invoiceTotal != null && depositAmount != null
        ? Math.max(0, invoiceTotal - depositAmount)
        : invoiceTotal;

  const businessPhone = formatSendInvoiceTemplatePhone(
    business.phoneCountryCode,
    business.phoneNationalNumber,
  );
  const clientPhone = formatSendInvoiceTemplatePhone(
    client.phoneCountryCode,
    client.phoneNationalNumber,
  );

  const brandingName =
    business.brandingName?.trim() || business.companyName?.trim() || "";

  return {
    CURRENT_DATE: formatSendInvoiceTemplateCurrentDate(dateFormat, language),
    CLIENT_ACCOUNT_BALANCE: formatSendInvoiceTemplateMoney(
      client.accountBalance,
      intl,
      currencyCode,
    ),
    CLIENT_COMPANY_NAME: client.companyName?.trim() ?? "",
    CLIENT_NAME: clientName,
    CLIENT_FIRST_NAME: clientFirstName,
    CLIENT_LAST_NAME: clientLastName,
    CLIENT_TITLE: client.title?.trim() ?? "",
    YOUR_BRANDING: brandingName,
    CONTACT_EMAIL: business.contactEmail?.trim() ?? "",
    COMPANY_NAME: business.companyName?.trim() ?? brandingName,
    PHONE_NUMBER: businessPhone || clientPhone,
    INVOICE_DEPOSIT_AMOUNT: formatSendInvoiceTemplateMoney(
      depositAmount,
      intl,
      currencyCode,
    ),
    INVOICE_DISCOUNT_AMOUNT: formatSendInvoiceTemplateMoney(
      invoice.discountAmount,
      intl,
      currencyCode,
    ),
    INVOICE_DUE_DATE: formatSendInvoiceTemplateDate(
      invoice.dueDate,
      dateFormat,
      language,
    ),
    INVOICE_NUMBER: stripInvoiceNumberHash(invoice.number),
    INVOICE_SUBJECT: invoice.subject?.trim() ?? "",
    INVOICE_TOTAL: formatSendInvoiceTemplateMoney(
      invoiceTotal,
      intl,
      currencyCode,
    ),
    INVOICE_TOTAL_AFTER_DEPOSITS: formatSendInvoiceTemplateMoney(
      totalAfterDeposits,
      intl,
      currencyCode,
    ),
    INVOICE_BALANCE: formatSendInvoiceTemplateMoney(
      invoice.balance,
      intl,
      currencyCode,
    ),
    JOB_NUMBER: stripInvoiceNumberHash(job.number),
  };
}

/** Replaces `{{VARIABLE}}` tokens in send-email template text (case-insensitive keys). */
export function replaceSendInvoiceEmailTemplateVariables(
  text: string,
  variables: SendInvoiceEmailTemplateVariables,
): string {
  if (!text) return text;
  return text.replace(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g, (match, rawKey: string) => {
    const key = rawKey.toUpperCase();
    if (Object.prototype.hasOwnProperty.call(variables, key)) {
      return variables[key] ?? "";
    }
    return match;
  });
}

/** Resolves remaining `{{VAR}}` tokens before POST `…/invoices/:id/send`. */
export function prepareSendInvoiceEmailPayloadForSubmit(
  payload: SendInvoiceEmailPayload,
  templateVariables?: SendInvoiceEmailTemplateVariables,
): SendInvoiceEmailPayload {
  if (!templateVariables) return payload;
  return {
    ...payload,
    subject: replaceSendInvoiceEmailTemplateVariables(
      payload.subject,
      templateVariables,
    ),
    message: replaceSendInvoiceEmailTemplateVariables(
      payload.message,
      templateVariables,
    ),
  };
}

export function resolveSendInvoiceEmailTemplatePair(
  template: { subject: string; message: string },
  variables: SendInvoiceEmailTemplateVariables,
): { subject: string; message: string } {
  return {
    subject: replaceSendInvoiceEmailTemplateVariables(template.subject, variables),
    message: replaceSendInvoiceEmailTemplateVariables(template.message, variables),
  };
}

export function resolveSendInvoiceEmailTemplates(
  templates: InvoiceEmailTemplatesByLanguage,
  variables: SendInvoiceEmailTemplateVariables,
): InvoiceEmailTemplatesByLanguage {
  return {
    en: resolveSendInvoiceEmailTemplatePair(templates.en, variables),
    ar: resolveSendInvoiceEmailTemplatePair(templates.ar, variables),
  };
}

export const SEND_INVOICE_EMAIL_SETTINGS_PATH = "/settings/emails-text-messages";
