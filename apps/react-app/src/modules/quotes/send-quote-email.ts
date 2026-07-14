import type { IntlShape } from "react-intl";
import type { UploadedFile } from "@/components/shared";
import { formatAmountWithProfileCurrency } from "@/utils/profile-currency";
import { resolveProfileCompanyName } from "@/utils/profile-company";
import { normalizeEmailTemplatePayload } from "@/services/email-templates-service";
import type {
  ProfileDataApi,
  ProfileCurrencyValue,
  ClientViewApi,
} from "@/services/types";
import {
  apiDateStringToIsoDate,
  formatDateWithRegionalPattern,
} from "@/utils/date";
import type { QuoteListItem } from "@/modules/quotes/types";

export const SEND_QUOTE_EMAIL_MAX_ATTACHMENTS_BYTES = 10 * 1024 * 1024;

export const SEND_QUOTE_EMAIL_SETTINGS_PATH = "/settings/emails-text-messages";

export const SEND_QUOTE_EMAIL_TEMPLATE_TYPE = "new-quote";

export const SEND_QUOTE_BLOCKED_ATTACHMENT_EXTENSIONS = [".exe", ".app"];

const BLOCKED_ATTACHMENT_EXTENSIONS = new Set(
  SEND_QUOTE_BLOCKED_ATTACHMENT_EXTENSIONS,
);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

export type SendQuoteEmailLanguage = "en" | "ar";

export interface SendQuoteEmailPayload {
  to: string[];
  cc?: string[];
  replyTo?: string;
  language: number;
  subject: string;
  message: string;
  sendMeCopy: boolean;
  attach_quote_pdf: boolean;
  attachments: File[];
}

export type QuoteEmailTemplatesByLanguage = Record<
  SendQuoteEmailLanguage,
  { subject: string; message: string }
>;

export interface SendQuoteEmailDefaultsBundle {
  defaults: Omit<SendQuoteEmailPayload, "attachments"> & {
    attachments: File[];
  };
  templatesByLanguage: QuoteEmailTemplatesByLanguage;
  contactOptions: SendQuoteEmailContactOption[];
  replyToOptions: SendQuoteEmailReplyToOption[];
  defaultReplyTo?: string;
  clientDisplayName?: string;
  clientLanguageKey?: number;
  templateVariables?: SendQuoteEmailTemplateVariables;
  templateContext?: SendQuoteEmailTemplateContext;
}

export interface SendQuoteEmailTemplateContext {
  dateFormat?: string;
  currencyCode?: ProfileCurrencyValue;
  companyName?: string;
  companyEmail?: string;
  companyPhoneCountryCode?: string;
  companyPhoneNationalNumber?: string;
  clientView?: ClientViewApi | null;
}

export type SendQuoteEmailTemplateVariableKey =
  | "CURRENT_DATE"
  | "CLIENT_ACCOUNT_BALANCE"
  | "ACCOUNT_BALANCE"
  | "CLIENT_COMPANY_NAME"
  | "CLIENT_NAME"
  | "NAME"
  | "CLIENT_FIRST_NAME"
  | "FIRST_NAME"
  | "CLIENT_LAST_NAME"
  | "LAST_NAME"
  | "CLIENT_TITLE"
  | "TITLE"
  | "COMPANY_NAME"
  | "DEFAULT_EMAIL"
  | "COMPANY_PHONE"
  | "PHONE_NUMBER"
  | "NUMBER"
  | "QUOTE_TOTAL"
  | "QUOTE_SENT_DATE"
  | "QUOTE_DAYS_AGO_SENT"
  | "QUOTE_LABEL"
  | "DEPOSIT_AMOUNT"
  | "DISCOUNT_AMOUNT"
  | "ADDRESS";

export type SendQuoteEmailTemplateVariableGroupKey =
  | "general"
  | "client"
  | "branding"
  | "quote"
  | "job";

export interface SendQuoteEmailTemplateVariableDefinition {
  key: SendQuoteEmailTemplateVariableKey;
  labelKey: string;
  groupKey: SendQuoteEmailTemplateVariableGroupKey;
}

export const SEND_QUOTE_EMAIL_TEMPLATE_VARIABLE_GROUPS: ReadonlyArray<{
  groupKey: SendQuoteEmailTemplateVariableGroupKey;
  labelKey: string;
}> = [
  {
    groupKey: "general",
    labelKey: "invoices.sendEmail.variables.groupGeneral",
  },
  { groupKey: "client", labelKey: "invoices.sendEmail.variables.groupClient" },
  {
    groupKey: "branding",
    labelKey: "invoices.sendEmail.variables.groupBranding",
  },
  { groupKey: "quote", labelKey: "quotes.sendEmail.variables.groupQuote" },
  { groupKey: "job", labelKey: "invoices.sendEmail.variables.groupJob" },
];

export const SEND_QUOTE_EMAIL_TEMPLATE_VARIABLES: readonly SendQuoteEmailTemplateVariableDefinition[] =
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
      key: "ACCOUNT_BALANCE",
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
      key: "NAME",
      labelKey: "invoices.sendEmail.variables.clientName",
      groupKey: "client",
    },
    {
      key: "CLIENT_FIRST_NAME",
      labelKey: "invoices.sendEmail.variables.clientFirstName",
      groupKey: "client",
    },
    {
      key: "FIRST_NAME",
      labelKey: "invoices.sendEmail.variables.clientFirstName",
      groupKey: "client",
    },
    {
      key: "CLIENT_LAST_NAME",
      labelKey: "invoices.sendEmail.variables.clientLastName",
      groupKey: "client",
    },
    {
      key: "LAST_NAME",
      labelKey: "invoices.sendEmail.variables.clientLastName",
      groupKey: "client",
    },
    {
      key: "CLIENT_TITLE",
      labelKey: "invoices.sendEmail.variables.clientTitle",
      groupKey: "client",
    },
    {
      key: "TITLE",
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
      key: "PHONE_NUMBER",
      labelKey: "invoices.sendEmail.variables.companyPhone",
      groupKey: "branding",
    },
    {
      key: "NUMBER",
      labelKey: "quotes.sendEmail.variables.quoteNumber",
      groupKey: "quote",
    },
    {
      key: "QUOTE_TOTAL",
      labelKey: "quotes.sendEmail.variables.quoteTotal",
      groupKey: "quote",
    },
    {
      key: "QUOTE_SENT_DATE",
      labelKey: "quotes.sendEmail.variables.quoteSentDate",
      groupKey: "quote",
    },
    {
      key: "QUOTE_DAYS_AGO_SENT",
      labelKey: "quotes.sendEmail.variables.quoteDaysAgoSent",
      groupKey: "quote",
    },
    {
      key: "QUOTE_LABEL",
      labelKey: "quotes.sendEmail.variables.quoteLabel",
      groupKey: "quote",
    },
    {
      key: "DEPOSIT_AMOUNT",
      labelKey: "quotes.sendEmail.variables.depositAmount",
      groupKey: "quote",
    },
    {
      key: "DISCOUNT_AMOUNT",
      labelKey: "quotes.sendEmail.variables.discountAmount",
      groupKey: "quote",
    },
    {
      key: "ADDRESS",
      labelKey: "invoices.sendEmail.variables.clientAddress",
      groupKey: "client",
    },
  ];

export function formatSendQuoteEmailTemplatePlaceholder(
  key: SendQuoteEmailTemplateVariableKey | string,
): string {
  return `{{${String(key).trim().toUpperCase()}}}`;
}

export function isValidEmailAddress(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && EMAIL_PATTERN.test(trimmed);
}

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

export function isBlockedSendQuoteAttachment(file: File): boolean {
  const name = file.name.trim().toLowerCase();
  for (const ext of BLOCKED_ATTACHMENT_EXTENSIONS) {
    if (name.endsWith(ext)) return true;
  }
  return false;
}

export function sumSendQuoteAttachmentBytes(files: File[]): number {
  return files.reduce((sum, file) => sum + (file.size || 0), 0);
}

export function filesToUploadedFiles(files: File[]): UploadedFile[] {
  return files.map((file, index) => ({
    id: `send-quote-${index}-${file.name}-${file.size}`,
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

export function createEmptyQuoteEmailTemplatesByLanguage(): QuoteEmailTemplatesByLanguage {
  return {
    en: { subject: "", message: "" },
    ar: { subject: "", message: "" },
  };
}

export function createEmptySendQuoteEmailDefaultsBundle(): SendQuoteEmailDefaultsBundle {
  const templatesByLanguage = createEmptyQuoteEmailTemplatesByLanguage();
  return {
    defaults: {
      to: [],
      cc: [],
      replyTo: undefined,
      language: 2,
      subject: "",
      message: "",
      sendMeCopy: false,
      attach_quote_pdf: false,
      attachments: [],
    },
    templatesByLanguage,
    contactOptions: [],
    replyToOptions: [],
  };
}

export function serializeSendQuoteEmailLanguage(
  language: SendQuoteEmailLanguage,
): number {
  return language === "ar" ? 1 : 2;
}

export function parseSendQuoteEmailLanguage(
  raw: unknown,
  fallback: SendQuoteEmailLanguage = "en",
): SendQuoteEmailLanguage {
  if (raw === "ar" || raw === 1 || raw === "1") return "ar";
  if (raw === "en" || raw === 2 || raw === "2") return "en";
  if (typeof raw === "string") {
    const normalized = raw.trim().toLowerCase();
    if (normalized === "ar" || /arab|عرب/.test(normalized)) return "ar";
    if (normalized === "en" || /english/.test(normalized)) return "en";
  }
  return fallback;
}

export function resolveSendQuoteEmailDefaultLanguage(
  locale?: string,
): SendQuoteEmailLanguage {
  return locale?.startsWith("ar") ? "ar" : "en";
}

export function appendSendQuoteEmailToFormData(
  formData: FormData,
  email: SendQuoteEmailPayload,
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
  formData.append("language", String(email.language));
  formData.append("subject", email.subject.trim());
  formData.append("message", email.message.trim());
  formData.append("send_me_copy", email.sendMeCopy ? "1" : "0");
  formData.append("attach_quote_pdf", email.attach_quote_pdf ? "1" : "0");
  email.attachments.forEach((file, index) => {
    formData.append(`attachments[${index}]`, file, file.name);
  });
}

export function validateSendQuoteEmailPayload(
  payload: SendQuoteEmailPayload,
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
    errors.to = intl.formatMessage({
      id: "invoices.sendEmail.validation.toRequired",
    });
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

  const totalBytes = sumSendQuoteAttachmentBytes(payload.attachments);
  if (totalBytes > SEND_QUOTE_EMAIL_MAX_ATTACHMENTS_BYTES) {
    errors.attachments = intl.formatMessage(
      { id: "invoices.sendEmail.validation.attachmentsSizeLimit" },
      { limitMb: "10.00" },
    );
  }

  return errors;
}

export interface SendQuoteEmailContactOption {
  id: string;
  name: string;
  email: string;
  languageKey?: number;
  isPrimary?: boolean;
}

export interface BuildSendQuoteEmailContactOptionsInput {
  primaryClient?: {
    id?: number | string;
    name: string;
    email?: string | null;
    languageKey?: number;
  } | null;
  contacts?: SendQuoteEmailContactOption[];
}

export function buildSendQuoteEmailContactOptions(
  input: BuildSendQuoteEmailContactOptionsInput,
): SendQuoteEmailContactOption[] {
  const options: SendQuoteEmailContactOption[] = [];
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

export function mergeEmailIntoSendQuoteToList(
  emails: string[],
  email: string,
): string[] {
  const trimmed = email.trim();
  if (!isValidEmailAddress(trimmed)) return emails;
  const key = trimmed.toLowerCase();
  if (emails.some((item) => item.toLowerCase() === key)) return emails;
  return [...emails, key];
}

export type SendQuoteEmailReplyToOption = SendQuoteEmailContactOption;

export function buildSendQuoteReplyToOptionsFromTeamMembers(
  members: unknown[],
): SendQuoteEmailReplyToOption[] {
  if (!Array.isArray(members)) return [];

  const options: SendQuoteEmailReplyToOption[] = [];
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

export type SendQuoteEmailTemplateVariables = Record<string, string>;

function formatSendQuoteTemplatePhone(
  countryCode?: string,
  nationalNumber?: string,
): string {
  const cc = countryCode?.trim() ?? "";
  const num = nationalNumber?.trim() ?? "";
  if (!cc && !num) return "";
  if (cc && num) return `${cc} ${num}`.trim();
  return cc || num;
}

function formatSendQuoteTemplateMoney(
  amount: number | null | undefined,
  intl: IntlShape,
  currencyCode: ProfileCurrencyValue | undefined,
  language: SendQuoteEmailLanguage,
): string {
  if (amount == null || !Number.isFinite(amount)) return "";
  return formatAmountWithProfileCurrency(amount, intl, currencyCode ?? {}, 2, language);
}

function formatSendQuoteTemplateCurrentDate(
  dateFormat: string | undefined,
  language: SendQuoteEmailLanguage,
): string {
  return formatDateWithRegionalPattern(new Date(), dateFormat, language);
}

function stripQuoteNumberHash(value: string | undefined): string {
  return String(value ?? "")
    .trim()
    .replace(/^#+\s*/, "");
}

function formatSendQuoteTemplateQuoteNumber(value: string | undefined): string {
  const digits = stripQuoteNumberHash(value);
  return digits ? `#${digits}` : "";
}

export function buildSendQuoteEmailTemplateVariables(
  quote: QuoteListItem,
  intl: IntlShape,
  options?: {
    language?: SendQuoteEmailLanguage;
    dateFormat?: string;
    currencyCode?: ProfileCurrencyValue;
    clientView?: ClientViewApi | null;
    companyName?: string;
    companyEmail?: string;
    companyPhoneCountryCode?: string;
    companyPhoneNationalNumber?: string;
  },
): SendQuoteEmailTemplateVariables {
  const language = options?.language ?? "en";
  const dateFormat = options?.dateFormat;
  const currencyCode = options?.currencyCode;

  const clientFirstName = quote.clientFirstName ?? "";
  const clientLastName = quote.clientLastName ?? "";

  const businessPhone = formatSendQuoteTemplatePhone(
    options?.companyPhoneCountryCode,
    options?.companyPhoneNationalNumber,
  );
  const companyName = options?.companyName?.trim() || "";
  const defaultEmail = options?.companyEmail?.trim() ?? "";

  const quoteNumber = formatSendQuoteTemplateQuoteNumber(quote.quoteNumber);
  const quoteTotal = formatSendQuoteTemplateMoney(
    quote.totalAmount,
    intl,
    currencyCode,
    language,
  );
  const depositAmount =
    quote.payment_schedule?.payment_schedule_mode === "1"
      ? `${quote.payment_schedule?.payment_schedule_value} %`
      : formatSendQuoteTemplateMoney(
          quote.payment_schedule?.monetary_value,
          intl,
          currencyCode,
          language,
        );
  const discountAmount = formatSendQuoteTemplateMoney(
    quote.discountAmount,
    intl,
    currencyCode,
    language,
  );
  const accountBalance = formatSendQuoteTemplateMoney(
    quote.balanceAmount,
    intl,
    currencyCode,
    language,
  );

  const daysAgo = (() => {
    const rawDate = quote.sentDate ?? quote.createdDate;
    if (!rawDate) return "";
    let iso = apiDateStringToIsoDate(rawDate);
    if (!iso) return "";

    // The API sometimes returns YYYY-DD-MM instead of standard YYYY-MM-DD.
    // If the middle segment > 12 it cannot be a month — swap it with the last
    // segment. If it is ≤ 12 but the naive parse lands in the future, also swap
    // (e.g. "2026-09-07" parsed as Sep 7 is future; swapped to "2026-07-09" = Jul 9).
    const parts = iso.split("-");
    if (parts.length === 3) {
      const [y, mid, last] = parts;
      const midNum = Number(mid);
      const lastNum = Number(last);
      const needsSwap =
        midNum > 12 ||
        (lastNum <= 12 && new Date(iso).getTime() > Date.now());
      if (needsSwap) {
        iso = `${y}-${last}-${mid}`;
      }
    }

    // Compare at UTC-midnight granularity so timezone offset never causes a
    // negative diff for quotes sent today.
    const todayUtcMs = new Date(new Date().toISOString().slice(0, 10)).getTime();
    const sentUtcMs = new Date(iso).getTime();
    const days = Math.floor((todayUtcMs - sentUtcMs) / (1000 * 60 * 60 * 24));
    return String(Math.max(0, days));
  })();

  const quoteLabel = quote.quoteTitle?.trim() || "";
  return {
    CURRENT_DATE: formatSendQuoteTemplateCurrentDate(dateFormat, language),
    CLIENT_ACCOUNT_BALANCE: accountBalance,
    ACCOUNT_BALANCE: accountBalance,
    CLIENT_COMPANY_NAME: quote.clientCompanyName ?? "",
    CLIENT_NAME: quote.clientName,
    NAME: quote.clientName,
    QUOTE_ADDRESS: quote.addressLines?.join(", ") ?? "",
    CLIENT_FIRST_NAME: clientFirstName,
    FIRST_NAME: clientFirstName,
    CLIENT_LAST_NAME: clientLastName,
    LAST_NAME: clientLastName,
    CLIENT_TITLE: quote.clientTitleKey !== 0 ? language === "ar" ? quote.clientArabicTitle ?? "" : quote.clientEnglishTitle ?? "" : "",
    TITLE: quote.clientTitleKey !== 0 ? language === "ar" ? quote.clientArabicTitle ?? "" : quote.clientEnglishTitle ?? "" : "",
    COMPANY_NAME: companyName,
    DEFAULT_EMAIL: defaultEmail,
    COMPANY_PHONE: businessPhone,
    PHONE_NUMBER: businessPhone,
    QUOTE_NUMBER: quoteNumber,
    NUMBER: quoteNumber,
    QUOTE_TOTAL: quoteTotal,
    QUOTE_SENT_DATE: quote.sentDate ?? "",
    QUOTE_DAYS_AGO_SENT: daysAgo,
    QUOTE_LABEL: `${quoteLabel}`,
    QUOTE_DEPOSIT_AMOUNT: `${depositAmount}`,
    QUOTE_DISCOUNT_AMOUNT: `${discountAmount}`,
  };
}

export function resolveSendQuoteEmailCompanyFromProfile(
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
  const companyPhoneCountryCode =
    company?.phone_country_code?.trim() || undefined;
  const companyPhoneNationalNumber =
    company?.phone_national_number?.trim() || undefined;
  return {
    companyName,
    companyEmail,
    companyPhoneCountryCode,
    companyPhoneNationalNumber,
  };
}

export function buildSendQuoteEmailTemplateContextFromProfile(
  profileData: ProfileDataApi | null | undefined,
  overrides?: Partial<SendQuoteEmailTemplateContext>,
): SendQuoteEmailTemplateContext {
  const profileCompany = resolveSendQuoteEmailCompanyFromProfile(profileData);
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

export function buildSendQuoteEmailDefaultsBundle(options: {
  emailTemplatesRaw: unknown;
  quote: QuoteListItem;
  profileData: ProfileDataApi | null | undefined;
  intl: IntlShape;
}): SendQuoteEmailDefaultsBundle {
  const { emailTemplatesRaw, quote, profileData, intl } = options;

  const templateContext =
    buildSendQuoteEmailTemplateContextFromProfile(profileData);

  const language = resolveSendQuoteEmailDefaultLanguage(intl.locale);
  const normalized = normalizeEmailTemplatePayload(emailTemplatesRaw);

  const templatesByLanguage: QuoteEmailTemplatesByLanguage = {
    en: {
      subject: normalized.subject_en?.trim() ?? "",
      message: normalized.body_en?.trim() ?? "",
    },
    ar: {
      subject: normalized.subject_ar?.trim() ?? "",
      message: normalized.body_ar?.trim() ?? "",
    },
  };

  const templateVariables = buildSendQuoteEmailTemplateVariables(quote, intl, {
    language,
    dateFormat: templateContext.dateFormat,
    currencyCode: templateContext.currencyCode,
    companyName: templateContext.companyName,
    companyEmail: templateContext.companyEmail,
    companyPhoneCountryCode: templateContext.companyPhoneCountryCode,
    companyPhoneNationalNumber: templateContext.companyPhoneNationalNumber,
  });

  const resolvedSubject = replaceSendQuoteEmailTemplateVariables(
    templatesByLanguage[language].subject ||
      intl.formatMessage({ id: "quotes.sendEmail.subject" }),
    templateVariables,
  );
  const resolvedMessage = replaceSendQuoteEmailTemplateVariables(
    templatesByLanguage[language].message ||
      intl.formatMessage({ id: "quotes.sendEmail.message" }),
    templateVariables,
  );

  const clientEmail = quote.clientEmail?.trim();
  const to =
    clientEmail && isValidEmailAddress(clientEmail) ? [clientEmail] : [];

  return {
    defaults: {
      to,
      cc: [],
      replyTo: undefined,
      language: serializeSendQuoteEmailLanguage(language),
      subject: resolvedSubject,
      message: resolvedMessage,
      sendMeCopy: false,
      attach_quote_pdf: false,
      attachments: [],
    },
    templatesByLanguage,
    contactOptions: [],
    replyToOptions: [],
    clientDisplayName: quote.clientName,
    clientLanguageKey: undefined,
    templateVariables,
    templateContext,
  };
}

export function buildQuotePdfFileName(quoteNumber: string | undefined): string {
  const num = (quoteNumber ?? "").trim().replace(/^#+/, "");
  return num ? `quote_${num}.pdf` : "quote.pdf";
}

export function replaceSendQuoteEmailTemplateVariables(
  text: string,
  variables: SendQuoteEmailTemplateVariables,
): string {
  if (!text) return text;
  return text.replace(
    /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g,
    (match, rawKey: string) => {
      const key = rawKey.toUpperCase();
      if (Object.prototype.hasOwnProperty.call(variables, key)) {
        return variables[key] ?? "";
      }
      return match;
    },
  );
}

export function resolveSendQuoteEmailTemplates(
  templates: QuoteEmailTemplatesByLanguage,
  variables: SendQuoteEmailTemplateVariables,
): QuoteEmailTemplatesByLanguage {
  return {
    en: {
      subject: replaceSendQuoteEmailTemplateVariables(
        templates.en.subject,
        variables,
      ),
      message: replaceSendQuoteEmailTemplateVariables(
        templates.en.message,
        variables,
      ),
    },
    ar: {
      subject: replaceSendQuoteEmailTemplateVariables(
        templates.ar.subject,
        variables,
      ),
      message: replaceSendQuoteEmailTemplateVariables(
        templates.ar.message,
        variables,
      ),
    },
  };
}

export function prepareSendQuoteEmailPayloadForSubmit(
  payload: SendQuoteEmailPayload,
  templateVariables?: SendQuoteEmailTemplateVariables,
): SendQuoteEmailPayload {
  if (!templateVariables) return payload;
  return {
    ...payload,
    subject: replaceSendQuoteEmailTemplateVariables(
      payload.subject,
      templateVariables,
    ),
    message: replaceSendQuoteEmailTemplateVariables(
      payload.message,
      templateVariables,
    ),
  };
}

export function mapSendQuoteContactOptionsFromList(
  raw: unknown,
): SendQuoteEmailContactOption[] {
  if (!Array.isArray(raw)) return [];
  const options: SendQuoteEmailContactOption[] = [];
  const seenEmails = new Set<string>();

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const email = String(row.email ?? "").trim();
    if (!isValidEmailAddress(email)) continue;
    const key = email.toLowerCase();
    if (seenEmails.has(key)) continue;
    seenEmails.add(key);

    const idRaw = row.id ?? row.contact_id;
    const id = idRaw != null ? `contact-${String(idRaw)}` : `contact-${key}`;
    const name = String(row.name ?? row.first_name ?? "").trim() || email;
    const isPrimary = row.is_primary === true || row.isPrimary === true;
    const languageKeyRaw = row.language_key ?? row.languageKey;
    const languageKey =
      languageKeyRaw != null && Number.isFinite(Number(languageKeyRaw))
        ? Number(languageKeyRaw)
        : undefined;

    options.push({
      id,
      name,
      email,
      ...(languageKey != null ? { languageKey } : {}),
      isPrimary,
    });
  }

  return options;
}

export function resolveSendQuoteEmailTemplatePair(
  template: { subject: string; message: string },
  variables: SendQuoteEmailTemplateVariables,
): { subject: string; message: string } {
  return {
    subject: replaceSendQuoteEmailTemplateVariables(
      template.subject,
      variables,
    ),
    message: replaceSendQuoteEmailTemplateVariables(
      template.message,
      variables,
    ),
  };
}

export function buildSendQuoteEmailContentByLanguage(
  input: {
    defaultValues: SendQuoteEmailPayload;
    templatesByLanguage: QuoteEmailTemplatesByLanguage;
    quote: QuoteListItem;
    templateContext?: SendQuoteEmailTemplateContext;
  },
  intl: IntlShape,
): QuoteEmailTemplatesByLanguage {
  const languages: SendQuoteEmailLanguage[] = ["en", "ar"];
  const content = {} as QuoteEmailTemplatesByLanguage;

  for (const language of languages) {
    const variables = buildSendQuoteEmailTemplateVariables(input.quote, intl, {
      language,
      dateFormat: input.templateContext?.dateFormat,
      currencyCode: input.templateContext?.currencyCode,
      companyName: input.templateContext?.companyName,
      companyEmail: input.templateContext?.companyEmail,
      companyPhoneCountryCode: input.templateContext?.companyPhoneCountryCode,
      companyPhoneNationalNumber:
        input.templateContext?.companyPhoneNationalNumber,
    });
    const resolved = resolveSendQuoteEmailTemplatePair(
      input.templatesByLanguage[language],
      variables,
    );
    const fallbackSubject =
      serializeSendQuoteEmailLanguage(language) === input.defaultValues.language
        ? replaceSendQuoteEmailTemplateVariables(
            input.defaultValues.subject,
            variables,
          )
        : "";
    const fallbackMessage =
      serializeSendQuoteEmailLanguage(language) === input.defaultValues.language
        ? replaceSendQuoteEmailTemplateVariables(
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
