import { getAuthTenant } from "@jadwalh-field/utils";
import type { IntlShape } from "react-intl";
import { getApiBase } from "@/lib/axios-instance";
import type { UploadedFile } from "@/components/shared";
import {
  apiDateStringToIsoDate,
  formatDateWithRegionalPattern,
  formatIsoDateWithRegionalPattern,
} from "@/utils/date";
import type {
  ClientViewApi,
  ProfileCurrencyValue,
  ProfileDataApi,
} from "@/services/types";
import { resolveProfileCompanyName } from "@/utils/profile-company";
import type { InvoiceListItem } from "@/modules/invoices/types";
import { formatAmountWithProfileCurrency } from "@/utils/profile-currency";
import { normalizeEmailTemplatePayload } from "@/services/email-templates-service";

export const SEND_INVOICE_EMAIL_MAX_ATTACHMENTS_BYTES = 10 * 1024 * 1024;

export const OPEN_SEND_INVOICE_EMAIL_QUERY_PARAM = "openSendEmail";

const openSendInvoiceEmailSessionKey = (invoiceId: number) =>
  `open-send-invoice-email:${invoiceId}`;

/** Persist send-email intent across navigation (StrictMode-safe). */
export function markOpenSendInvoiceEmailAfterSave(invoiceId: number): void {
  try {
    sessionStorage.setItem(openSendInvoiceEmailSessionKey(invoiceId), "1");
  } catch {
    // sessionStorage may be unavailable
  }
}

export function shouldOpenSendInvoiceEmailForInvoice(invoiceId: number): boolean {
  try {
    return (
      sessionStorage.getItem(openSendInvoiceEmailSessionKey(invoiceId)) === "1"
    );
  } catch {
    return false;
  }
}

export function clearOpenSendInvoiceEmailAfterSave(invoiceId: number): void {
  try {
    sessionStorage.removeItem(openSendInvoiceEmailSessionKey(invoiceId));
  } catch {
    // sessionStorage may be unavailable
  }
}

export function buildInvoiceDetailsOpenSendEmailPath(invoiceId: number): string {
  return `/invoices/${invoiceId}?${OPEN_SEND_INVOICE_EMAIL_QUERY_PARAM}=1`;
}

const INVOICE_SEND_SAVE_PENDING_KEY = "invoice-send-save-pending";
const INVOICE_SEND_SAVE_FALLBACK_ID_KEY = "invoice-send-save-fallback-id";

/** Marks that the current save should redirect to invoice view + send modal. */
export function markInvoiceSendSavePending(fallbackInvoiceId?: number): void {
  try {
    sessionStorage.setItem(INVOICE_SEND_SAVE_PENDING_KEY, "1");
    if (fallbackInvoiceId != null && Number.isFinite(fallbackInvoiceId) && fallbackInvoiceId > 0) {
      sessionStorage.setItem(
        INVOICE_SEND_SAVE_FALLBACK_ID_KEY,
        String(Math.trunc(fallbackInvoiceId)),
      );
    } else {
      sessionStorage.removeItem(INVOICE_SEND_SAVE_FALLBACK_ID_KEY);
    }
  } catch {
    // sessionStorage may be unavailable
  }
}

export function readInvoiceSendSaveFallbackId(): number | null {
  try {
    const raw = sessionStorage.getItem(INVOICE_SEND_SAVE_FALLBACK_ID_KEY);
    if (raw == null || raw.trim() === "") return null;
    const id = Number(raw);
    return Number.isFinite(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

export function isInvoiceSendSavePending(): boolean {
  try {
    return sessionStorage.getItem(INVOICE_SEND_SAVE_PENDING_KEY) === "1";
  } catch {
    return false;
  }
}

export function clearInvoiceSendSavePending(): void {
  try {
    sessionStorage.removeItem(INVOICE_SEND_SAVE_PENDING_KEY);
    sessionStorage.removeItem(INVOICE_SEND_SAVE_FALLBACK_ID_KEY);
  } catch {
    // sessionStorage may be unavailable
  }
}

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
  /** Client invitation language (`1` = Arabic, `2` = English). */
  clientLanguageKey?: number;
  templateVariables?: SendInvoiceEmailTemplateVariables;
  templateContext?: SendInvoiceEmailTemplateContext;
}

/** Company/profile context for resolving send-email template variables. */
export interface SendInvoiceEmailTemplateContext {
  dateFormat?: string;
  currencyCode?: ProfileCurrencyValue;
  companyName?: string;
  companyEmail?: string;
  companyPhoneCountryCode?: string;
  companyPhoneNationalNumber?: string;
  clientView?: ClientViewApi | null;
}

/** Canonical send-email template placeholders (match settings / story). */
export type SendInvoiceEmailTemplateVariableKey =
  | "CURRENT_DATE"
  | "CLIENT_ACCOUNT_BALANCE"
  | "CLIENT_COMPANY_NAME"
  | "CLIENT_NAME"
  | "CLIENT_FIRST_NAME"
  | "CLIENT_LAST_NAME"
  | "CLIENT_TITLE"
  | "COMPANY_NAME"
  | "DEFAULT_EMAIL"
  | "COMPANY_PHONE"
  | "INVOICE_DEPOSIT_AMOUNT"
  | "INVOICE_DISCOUNT_AMOUNT"
  | "INVOICE_DUE_DATE"
  | "INVOICE_NUMBER"
  | "INVOICE_SUBJECT"
  | "INVOICE_TOTAL"
  | "INVOICE_TOTAL_AFTER_DEPOSITS"
  | "INVOICE_BALANCE"
  | "JOB_NUMBER";

export type SendInvoiceEmailTemplateVariableGroupKey =
  | "general"
  | "client"
  | "branding"
  | "invoice"
  | "job";

export interface SendInvoiceEmailTemplateVariableDefinition {
  key: SendInvoiceEmailTemplateVariableKey;
  labelKey: string;
  groupKey: SendInvoiceEmailTemplateVariableGroupKey;
}

export const SEND_INVOICE_EMAIL_TEMPLATE_VARIABLE_GROUPS: ReadonlyArray<{
  groupKey: SendInvoiceEmailTemplateVariableGroupKey;
  labelKey: string;
}> = [
  { groupKey: "general", labelKey: "invoices.sendEmail.variables.groupGeneral" },
  { groupKey: "client", labelKey: "invoices.sendEmail.variables.groupClient" },
  {
    groupKey: "branding",
    labelKey: "invoices.sendEmail.variables.groupBranding",
  },
  { groupKey: "invoice", labelKey: "invoices.sendEmail.variables.groupInvoice" },
  { groupKey: "job", labelKey: "invoices.sendEmail.variables.groupJob" },
];

export const SEND_INVOICE_EMAIL_TEMPLATE_VARIABLES: readonly SendInvoiceEmailTemplateVariableDefinition[] =
  [
    {
      key: "CURRENT_DATE",
      labelKey: "invoices.sendEmail.variables.currentDate",
      groupKey: "general",
    },
    {
      key: "CLIENT_ACCOUNT_BALANCE",
      labelKey: "invoices.sendEmail.variables.clientAccountBalance",
      groupKey: "client",
    },
    {
      key: "CLIENT_COMPANY_NAME",
      labelKey: "invoices.sendEmail.variables.clientCompanyName",
      groupKey: "client",
    },
    {
      key: "CLIENT_NAME",
      labelKey: "invoices.sendEmail.variables.clientName",
      groupKey: "client",
    },
    {
      key: "CLIENT_FIRST_NAME",
      labelKey: "invoices.sendEmail.variables.clientFirstName",
      groupKey: "client",
    },
    {
      key: "CLIENT_LAST_NAME",
      labelKey: "invoices.sendEmail.variables.clientLastName",
      groupKey: "client",
    },
    {
      key: "CLIENT_TITLE",
      labelKey: "invoices.sendEmail.variables.clientTitle",
      groupKey: "client",
    },
    {
      key: "COMPANY_NAME",
      labelKey: "invoices.sendEmail.variables.companyName",
      groupKey: "branding",
    },
    {
      key: "DEFAULT_EMAIL",
      labelKey: "invoices.sendEmail.variables.defaultEmail",
      groupKey: "branding",
    },
    {
      key: "COMPANY_PHONE",
      labelKey: "invoices.sendEmail.variables.companyPhone",
      groupKey: "branding",
    },
    {
      key: "INVOICE_DEPOSIT_AMOUNT",
      labelKey: "invoices.sendEmail.variables.invoiceDepositAmount",
      groupKey: "invoice",
    },
    {
      key: "INVOICE_DISCOUNT_AMOUNT",
      labelKey: "invoices.sendEmail.variables.invoiceDiscountAmount",
      groupKey: "invoice",
    },
    {
      key: "INVOICE_DUE_DATE",
      labelKey: "invoices.sendEmail.variables.invoiceDueDate",
      groupKey: "invoice",
    },
    {
      key: "INVOICE_NUMBER",
      labelKey: "invoices.sendEmail.variables.invoiceNumber",
      groupKey: "invoice",
    },
    {
      key: "INVOICE_SUBJECT",
      labelKey: "invoices.sendEmail.variables.invoiceSubject",
      groupKey: "invoice",
    },
    {
      key: "INVOICE_TOTAL",
      labelKey: "invoices.sendEmail.variables.invoiceTotal",
      groupKey: "invoice",
    },
    {
      key: "INVOICE_TOTAL_AFTER_DEPOSITS",
      labelKey: "invoices.sendEmail.variables.invoiceTotalAfterDeposits",
      groupKey: "invoice",
    },
    {
      key: "INVOICE_BALANCE",
      labelKey: "invoices.sendEmail.variables.invoiceBalance",
      groupKey: "invoice",
    },
    {
      key: "JOB_NUMBER",
      labelKey: "invoices.sendEmail.variables.jobNumber",
      groupKey: "job",
    },
  ];

export function formatSendInvoiceEmailTemplatePlaceholder(
  key: SendInvoiceEmailTemplateVariableKey | string,
): string {
  return `{{${String(key).trim().toUpperCase()}}}`;
}

export function createEmptyInvoiceEmailTemplatesByLanguage(): InvoiceEmailTemplatesByLanguage {
  return {
    en: { subject: "", message: "" },
    ar: { subject: "", message: "" },
  };
}

export function createEmptySendInvoiceEmailDefaultsBundle(): SendInvoiceEmailDefaultsBundle {
  const templatesByLanguage = createEmptyInvoiceEmailTemplatesByLanguage();
  return {
    defaults: {
      to: [],
      cc: [],
      replyTo: undefined,
      language: "en",
      subject: "",
      message: "",
      sendMeCopy: false,
      attachInvoicePdf: false,
      attachments: [],
    },
    templatesByLanguage,
    contactOptions: [],
    replyToOptions: [],
  };
}

/** Settings email template slug for new invoice send popup. */
export const NEW_INVOICE_EMAIL_TEMPLATE_TYPE = "new-invoice";

export interface EmailTemplateContentApi {
  subject_en?: string | null;
  subject_ar?: string | null;
  body_en?: string | null;
  body_ar?: string | null;
}

export interface EmailTemplateApiData {
  type?: string;
  default?: EmailTemplateContentApi | null;
  custom?: EmailTemplateContentApi | null;
  params?: Record<string, string[]>;
}

function readEmailTemplateString(raw: unknown): string {
  return raw != null && String(raw).trim() !== "" ? String(raw).trim() : "";
}

/** Unescapes API bodies that store newlines as literal `\\n`. */
export function normalizeEmailTemplateBody(raw: string | null | undefined): string {
  if (raw == null) return "";
  return String(raw)
    .replace(/\r\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t");
}

function readEmailTemplateContentBlock(raw: unknown): EmailTemplateContentApi {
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
  content: EmailTemplateContentApi | null | undefined,
): boolean {
  if (content == null) return false;
  return Boolean(
    content.subject_en?.trim() ||
      content.subject_ar?.trim() ||
      content.body_en?.trim() ||
      content.body_ar?.trim(),
  );
}

export function pickEmailTemplateContentSource(
  data: Pick<EmailTemplateApiData, "default" | "custom">,
): EmailTemplateContentApi {
  if (emailTemplateContentHasValues(data.custom)) {
    return data.custom!;
  }
  return data.default ?? {};
}

/** Maps GET `…/settings/email-templates/new-invoice` to modal subject/body per language. */
export function mapNewInvoiceEmailTemplatesFromApi(
  body: unknown,
): InvoiceEmailTemplatesByLanguage {
  const source = normalizeEmailTemplatePayload(body);

  return {
    en: {
      subject: source.subject_en.trim(),
      message: source.body_en.trim(),
    },
    ar: {
      subject: source.subject_ar.trim(),
      message: source.body_ar.trim(),
    },
  };
}

export function resolveSendInvoiceEmailDefaultLanguage(
  locale?: string,
): SendInvoiceEmailLanguage {
  return locale?.startsWith("ar") ? "ar" : "en";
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

/** Maps contact `language_key` (`1` = Arabic, `2` = English) to email tab language. */
export function resolveSendInvoiceEmailLanguageFromContact(
  contact:
    | Pick<SendInvoiceEmailContactOption, "languageKey">
    | null
    | undefined,
  fallback: SendInvoiceEmailLanguage = "en",
): SendInvoiceEmailLanguage | undefined {
  if (contact?.languageKey == null || !Number.isFinite(contact.languageKey)) {
    return undefined;
  }
  return parseSendInvoiceEmailLanguage(contact.languageKey, fallback);
}

function readClientLanguageKeyFromRecord(
  record: Record<string, unknown>,
): number | undefined {
  const client = asRecord(record.client);
  for (const source of [record, client, asRecord(record.client_data)]) {
    const raw = source.language_key ?? source.languageKey ?? source.language;
    if (raw != null && Number.isFinite(Number(raw))) {
      return Number(raw);
    }
  }
  return undefined;
}

/**
 * Picks EN/AR tab from To recipients:
 * - Primary client in To, or more than one recipient → main client language
 * - Exactly one non-primary contact → that contact's language
 */
export function resolveSendInvoiceEmailLanguageFromToRecipients(input: {
  toEmails: string[];
  contactOptions: SendInvoiceEmailContactOption[];
  mainClientLanguageKey?: number;
  fallback?: SendInvoiceEmailLanguage;
}): SendInvoiceEmailLanguage | undefined {
  const fallback = input.fallback ?? "en";
  const normalizedTo = input.toEmails
    .map((email) => email.trim().toLowerCase())
    .filter((email) => isValidEmailAddress(email));

  if (normalizedTo.length === 0) return undefined;

  const primaryContact = input.contactOptions.find((contact) => contact.isPrimary);
  const mainClientLanguageKey =
    input.mainClientLanguageKey ?? primaryContact?.languageKey;
  const mainClientLanguage =
    mainClientLanguageKey != null
      ? parseSendInvoiceEmailLanguage(mainClientLanguageKey, fallback)
      : resolveSendInvoiceEmailLanguageFromContact(primaryContact, fallback) ??
        fallback;

  const matchedContacts = normalizedTo
    .map((email) =>
      input.contactOptions.find(
        (contact) => contact.email.toLowerCase() === email,
      ),
    )
    .filter((contact): contact is SendInvoiceEmailContactOption =>
      Boolean(contact),
    );

  const hasPrimaryInTo = matchedContacts.some((contact) => contact.isPrimary);

  if (hasPrimaryInTo || normalizedTo.length > 1) {
    return mainClientLanguage;
  }

  const singleContact = matchedContacts[0];
  if (singleContact && !singleContact.isPrimary) {
    return (
      resolveSendInvoiceEmailLanguageFromContact(singleContact, fallback) ??
      mainClientLanguage
    );
  }

  return mainClientLanguage;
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
    const titleKeyRaw = row.title_key;
    const titleKey =
      titleKeyRaw != null && Number.isFinite(Number(titleKeyRaw))
        ? Number(titleKeyRaw)
        : 0;
    const titlePart =
      titleKey !== 0
        ? row.title_value != null
          ? String(row.title_value).trim()
          : ""
        : "";
    const name = [titlePart, row.first_name, row.last_name, row.name]
      .map((part) => (part != null ? String(part).trim() : ""))
      .filter(Boolean)
      .join(" ");
    const isPrimary = readBoolean(row, "is_primary", "isPrimary");
    const languageKeyRaw = row.language_key ?? row.languageKey;
    const languageKey =
      languageKeyRaw != null && Number.isFinite(Number(languageKeyRaw))
        ? Number(languageKeyRaw)
        : undefined;

    options.push({
      id,
      name: name || email,
      email,
      ...(languageKey != null ? { languageKey } : {}),
      isPrimary,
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

  const clientLanguageKey =
    readClientLanguageKeyFromRecord(record) ??
    contacts.find((contact) => contact.isPrimary)?.languageKey;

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
    clientLanguageKey,
  };
}

export function serializeSendInvoiceEmailLanguageKey(
  language: SendInvoiceEmailLanguage,
): "1" | "2" {
  return language === "ar" ? "1" : "2";
}

export function appendSendInvoiceEmailToFormData(
  formData: FormData,
  email: SendInvoiceEmailPayload,
): void {
  email.to.forEach((address, index) => {
    formData.append(`to[${index}]`, address);
  });
  if (email.cc?.length) {
    email.cc.forEach((address, index) => {
      formData.append(`cc[${index}]`, address);
    });
  }
  const replyTo = email.replyTo?.trim();
  if (replyTo) {
    formData.append("reply_to", replyTo);
  }
  formData.append("language", serializeSendInvoiceEmailLanguageKey(email.language));
  formData.append("subject", email.subject.trim());
  formData.append("message", email.message.trim());
  formData.append("send_me_copy", email.sendMeCopy ? "1" : "0");
  formData.append("attach_invoice_pdf", email.attachInvoicePdf ? "1" : "0");
  email.attachments.forEach((file, index) => {
    formData.append(`attachments[${index}]`, file, file.name);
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
  /** Contact invitation language from API (`1` = Arabic, `2` = English). */
  languageKey?: number;
  /** When true, shown under the primary client section in contact pickers. */
  isPrimary?: boolean;
}

export interface BuildSendInvoiceEmailContactOptionsInput {
  primaryClient?: {
    id?: number | string;
    name: string;
    email?: string | null;
    languageKey?: number;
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
      ...(input.primaryClient?.languageKey != null
        ? { languageKey: input.primaryClient.languageKey }
        : {}),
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
      isPrimary: contact.isPrimary ?? false,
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
  currencyCode: ProfileCurrencyValue | undefined,
  language: SendInvoiceEmailLanguage,
): string {
  if (amount == null || !Number.isFinite(amount)) return "";
  return formatAmountWithProfileCurrency(amount, intl, currencyCode ?? {}, 2, language);
}

function formatSendInvoiceTemplateDate(
  value: string | null | undefined,
  dateFormat: string | undefined,
  language: SendInvoiceEmailLanguage,
): string {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return "";
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(trimmed)) {
    return trimmed;
  }
  const iso = apiDateStringToIsoDate(trimmed);
  if (!iso) return trimmed;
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

function formatSendInvoiceTemplateInvoiceNumber(
  value: string | undefined,
): string {
  const digits = stripInvoiceNumberHash(value);
  return digits ? `#${digits}` : "";
}

function formatSendInvoiceTemplateJobNumber(value: string | undefined): string {
  const parts = String(value ?? "")
    .split(",")
    .map((part) => stripInvoiceNumberHash(part.trim()))
    .filter(Boolean);
  if (parts.length === 0) return "";
  return parts.map((part) => `#${part}`).join(", ");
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

  const companyName =
    business.companyName?.trim() || business.brandingName?.trim() || "";
  const defaultEmail = business.contactEmail?.trim() ?? "";

  const variables: SendInvoiceEmailTemplateVariables = {
    CURRENT_DATE: formatSendInvoiceTemplateCurrentDate(dateFormat, language),
    CLIENT_ACCOUNT_BALANCE: formatSendInvoiceTemplateMoney(
      client.accountBalance,
      intl,
      currencyCode,
      language,
    ),
    CLIENT_COMPANY_NAME: client.companyName?.trim() ?? "",
    CLIENT_NAME: clientName,
    CLIENT_FIRST_NAME: clientFirstName,
    CLIENT_LAST_NAME: clientLastName,
    CLIENT_TITLE: client.title?.trim() ?? "",
    COMPANY_NAME: companyName,
    DEFAULT_EMAIL: defaultEmail,
    COMPANY_PHONE: businessPhone,
    INVOICE_DEPOSIT_AMOUNT: formatSendInvoiceTemplateMoney(
      depositAmount,
      intl,
      currencyCode,
      language,
    ),
    INVOICE_DISCOUNT_AMOUNT: formatSendInvoiceTemplateMoney(
      invoice.discountAmount,
      intl,
      currencyCode,
      language,
    ),
    INVOICE_DUE_DATE: formatSendInvoiceTemplateDate(
      invoice.dueDate,
      dateFormat,
      language,
    ),
    INVOICE_NUMBER: formatSendInvoiceTemplateInvoiceNumber(invoice.number),
    INVOICE_SUBJECT: invoice.subject?.trim() ?? "",
    INVOICE_TOTAL: formatSendInvoiceTemplateMoney(
      invoiceTotal,
      intl,
      currencyCode,
      language,
    ),
    INVOICE_TOTAL_AFTER_DEPOSITS: formatSendInvoiceTemplateMoney(
      totalAfterDeposits,
      intl,
      currencyCode,
      language,
    ),
    INVOICE_BALANCE: formatSendInvoiceTemplateMoney(
      invoice.balance,
      intl,
      currencyCode,
      language,
    ),
    JOB_NUMBER: formatSendInvoiceTemplateJobNumber(job.number),
  };

  return variables;
}

/** Company branding for send-email templates from profile `company` object. */
export function resolveSendInvoiceEmailCompanyFromProfile(
  profileData: ProfileDataApi | null | undefined,
): {
  companyName: string;
  companyEmail: string;
  companyPhoneCountryCode?: string;
  companyPhoneNationalNumber?: string;
} {
  const company = profileData?.company;
  const companyName = resolveProfileCompanyName(profileData);
  const companyEmail = company?.email?.trim() ?? "";
  const companyPhoneCountryCode = company?.phone_country_code?.trim() || undefined;
  const companyPhoneNationalNumber =
    company?.phone_national_number?.trim() || undefined;

  return {
    companyName,
    companyEmail,
    companyPhoneCountryCode,
    companyPhoneNationalNumber,
  };
}

/** Template context for send-email from profile (company, currency, date format). */
export function buildSendInvoiceEmailTemplateContextFromProfile(
  profileData: ProfileDataApi | null | undefined,
  overrides?: Partial<SendInvoiceEmailTemplateContext>,
): SendInvoiceEmailTemplateContext {
  const profileCompany = resolveSendInvoiceEmailCompanyFromProfile(profileData);
  return {
    dateFormat: profileData?.regional_settings?.date_format,
    currencyCode: profileData?.currency,
    companyName: profileCompany.companyName,
    companyEmail: profileCompany.companyEmail,
    companyPhoneCountryCode: profileCompany.companyPhoneCountryCode,
    companyPhoneNationalNumber: profileCompany.companyPhoneNationalNumber,
    ...overrides,
  };
}

/** Builds template variables from GET `…/invoices/view/:id` plus optional client/company context. */
export function buildSendInvoiceEmailTemplateVariablesFromInvoiceView(
  input: {
    invoice: InvoiceListItem;
    language?: SendInvoiceEmailLanguage;
    dateFormat?: string;
    currencyCode?: ProfileCurrencyValue;
    clientView?: ClientViewApi | null;
    companyName?: string;
    companyEmail?: string;
    companyPhoneCountryCode?: string;
    companyPhoneNationalNumber?: string;
  },
  intl: IntlShape,
): SendInvoiceEmailTemplateVariables {
  const { invoice, clientView, language } = input;
  const clientTitleKey = invoice.clientTitleKey ?? 0;
  const clientTitle =
    clientTitleKey !== 0 ? language === "ar" ? invoice.clientArabicTitle?.trim() : invoice.clientTitle?.trim() : undefined;

  const clientFirstName =
    invoice.clientFirstName?.trim() || clientView?.first_name?.trim() || undefined;
  const clientLastName =
    invoice.clientLastName?.trim() || clientView?.last_name?.trim() || undefined;

  const invoiceTotal =
    invoice.totalAmount ?? invoice.invoiceTotalRowAmount ?? null;
  const depositAmount = invoice.depositsAmount ?? null;

  return buildSendInvoiceEmailTemplateVariables(
    {
      language: input.language,
      dateFormat: input.dateFormat,
      currencyCode: input.currencyCode,
      client: {
        firstName: clientFirstName,
        lastName: clientLastName,
        name: invoice.clientName,
        companyName:
          invoice.companyName?.trim() ||
          clientView?.company_name?.trim() ||
          undefined,
        title: clientTitle,
        accountBalance: invoice.accountBalanceAmount,
        phoneCountryCode: clientView?.phone_country_code,
        phoneNationalNumber: clientView?.phone_national_number,
        email: clientView?.email ?? invoice.clientEmail,
      },
      business: {
        brandingName: input.companyName,
        companyName: input.companyName,
        contactEmail: input.companyEmail,
        phoneCountryCode: input.companyPhoneCountryCode,
        phoneNationalNumber: input.companyPhoneNationalNumber,
      },
      invoice: {
        number: invoice.invoiceNumberDisplay,
        subject: invoice.subject ?? invoice.invoiceTitle,
        dueDate: invoice.due_date ?? invoice.dueDate,
        total: invoiceTotal,
        discountAmount: invoice.discountAmount,
        depositAmount,
        balance:
          invoice.invoiceBalanceAmount ??
          invoice.balanceAmount ??
          invoice.paymentConfirmAmount ??
          invoiceTotal,
        totalAfterDeposits:
          invoiceTotal != null && depositAmount != null
            ? Math.max(0, invoiceTotal - depositAmount)
            : invoiceTotal ?? undefined,
      },
      job: {
        number: invoice.jobNumber,
      },
    },
    intl,
  );
}

/** Resolves EN/AR subject and message from templates + invoice view placeholders. */
export function buildSendInvoiceEmailContentByLanguage(
  input: {
    defaultValues: SendInvoiceEmailPayload;
    templatesByLanguage: InvoiceEmailTemplatesByLanguage;
    invoice: InvoiceListItem;
    templateContext?: SendInvoiceEmailTemplateContext;
  },
  intl: IntlShape,
): InvoiceEmailTemplatesByLanguage {
  const languages: SendInvoiceEmailLanguage[] = ["en", "ar"];
  const content = {} as InvoiceEmailTemplatesByLanguage;

  for (const language of languages) {
    const variables = buildSendInvoiceEmailTemplateVariablesFromInvoiceView(
      {
        invoice: input.invoice,
        language,
        dateFormat: input.templateContext?.dateFormat,
        currencyCode: input.templateContext?.currencyCode,
        clientView: input.templateContext?.clientView,
        companyName: input.templateContext?.companyName,
        companyEmail: input.templateContext?.companyEmail,
        companyPhoneCountryCode: input.templateContext?.companyPhoneCountryCode,
        companyPhoneNationalNumber:
          input.templateContext?.companyPhoneNationalNumber,
      },
      intl,
    );
    const resolved = resolveSendInvoiceEmailTemplatePair(
      input.templatesByLanguage[language],
      variables,
    );
    const fallbackSubject =
      input.defaultValues.language === language
        ? replaceSendInvoiceEmailTemplateVariables(
            input.defaultValues.subject,
            variables,
          )
        : "";
    const fallbackMessage =
      input.defaultValues.language === language
        ? replaceSendInvoiceEmailTemplateVariables(
            input.defaultValues.message,
            variables,
          )
        : "";

    content[language] = {
      subject: resolved.subject || fallbackSubject,
      message: resolved.message || fallbackMessage,
    };
  }

  return content;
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

function escapeSendInvoiceTemplateRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Restores resolved template values back to `{{VAR}}` placeholders for API submit. */
export function restoreSendInvoiceEmailTemplateVariables(
  text: string,
  variables: SendInvoiceEmailTemplateVariables,
): string {
  if (!text) return text;

  let result = text;
  const entries = SEND_INVOICE_EMAIL_TEMPLATE_VARIABLES.map(({ key }) => ({
    key,
    value: variables[key]?.trim() ?? "",
  }))
    .filter((entry) => entry.value.length > 0)
    .sort((a, b) => b.value.length - a.value.length);

  for (const { key, value } of entries) {
    const placeholder = formatSendInvoiceEmailTemplatePlaceholder(key);
    if (result.includes(placeholder)) continue;
    result = result.replace(
      new RegExp(escapeSendInvoiceTemplateRegExp(value), "g"),
      placeholder,
    );
  }

  return result;
}

/** Prepares subject/message for POST `…/invoices/:id/send` with resolved variable values. */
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
