import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "@/lib/axios-instance";
import type { IntlShape } from "react-intl";
import {
  buildDefaultSendInvoiceEmailMessage,
  buildDefaultSendInvoiceEmailSubject,
  type SendInvoiceEmailDefaultsInput,
  type SendInvoiceEmailLanguage,
} from "@/modules/invoices/send-invoice-email";
import {
  apiDateStringToIsoDate,
  formatDateWithRegionalPattern,
} from "@/utils/date";
import { formatAmountWithProfileCurrency } from "@/utils/profile-currency";

/** Settings email template key for new invoice notifications. */
export const NEW_INVOICE_EMAIL_TEMPLATE_KEY = "new_invoice";

export interface InvoiceEmailTemplateRecord {
  templateKey: string;
  language: SendInvoiceEmailLanguage;
  subject: string;
  message: string;
}

export type InvoiceEmailTemplatesByLanguage = Record<
  SendInvoiceEmailLanguage,
  { subject: string; message: string }
>;

function asRecord(v: unknown): Record<string, unknown> {
  return v != null && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

function readString(obj: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const raw = obj[key];
    if (typeof raw === "string" && raw.trim()) return raw.trim();
  }
  return "";
}

/** Maps backend language keys (invitation_language_enums) to email locale. */
export function invitationLanguageKeyToEmailLanguage(
  key: unknown,
): SendInvoiceEmailLanguage | null {
  if (key == null) return null;
  const n =
    typeof key === "number"
      ? key
      : typeof key === "string" && key.trim()
        ? Number.parseInt(key.trim(), 10)
        : NaN;
  if (n === 1) return "ar";
  if (n === 2) return "en";
  return null;
}

export function emailLanguageToInvitationKey(
  language: SendInvoiceEmailLanguage,
): string {
  return language === "ar" ? "1" : "2";
}

export function resolveEmailLanguageFromClientRecord(
  record: Record<string, unknown> | null | undefined,
  fallback: SendInvoiceEmailLanguage,
): SendInvoiceEmailLanguage {
  if (!record) return fallback;

  const fromKey = invitationLanguageKeyToEmailLanguage(
    record.default_language_key ??
      record.language_key ??
      record.invitation_language_key,
  );
  if (fromKey) return fromKey;

  const label = readString(
    record,
    "default_language_value",
    "language_value",
    "invitation_language_value",
  );
  if (/arab|عرب/i.test(label)) return "ar";
  if (/english|en/i.test(label)) return "en";

  return fallback;
}

function normalizeTemplateLanguage(
  record: Record<string, unknown>,
): SendInvoiceEmailLanguage | null {
  const fromKey = invitationLanguageKeyToEmailLanguage(
    record.language_key ?? record.invitation_language_key,
  );
  if (fromKey) return fromKey;

  const label = readString(
    record,
    "language_value",
    "invitation_language_value",
    "language",
  ).toLowerCase();
  if (label === "ar" || /arab|عرب/.test(label)) return "ar";
  if (label === "en" || /english/.test(label)) return "en";

  return null;
}

function normalizeEmailTemplateRow(
  raw: unknown,
): InvoiceEmailTemplateRecord | null {
  const row = asRecord(raw);
  const templateKey = readString(
    row,
    "template_key",
    "templateKey",
    "key",
    "type",
    "slug",
    "name",
  )
    .toLowerCase()
    .replace(/\s+/g, "_");
  if (templateKey !== NEW_INVOICE_EMAIL_TEMPLATE_KEY) {
    return null;
  }

  const language = normalizeTemplateLanguage(row);
  if (!language) return null;

  const subject = readString(row, "subject", "email_subject", "title");
  const message = readString(
    row,
    "message",
    "body",
    "email_message",
    "content",
  );
  if (!subject && !message) return null;

  return {
    templateKey: NEW_INVOICE_EMAIL_TEMPLATE_KEY,
    language,
    subject,
    message,
  };
}

function unwrapTemplateList(body: unknown): unknown[] {
  if (Array.isArray(body)) return body;
  const root = asRecord(body);
  const data = root.data;
  if (Array.isArray(data)) return data;
  const nested = asRecord(data);
  if (Array.isArray(nested.data)) return nested.data;
  if (Array.isArray(nested.templates)) return nested.templates;
  if (Array.isArray(nested.emails)) return nested.emails;
  return [];
}

export async function fetchInvoiceEmailTemplatesSafe(): Promise<
  InvoiceEmailTemplateRecord[]
> {
  const url = `${getApiBase()}/${getAuthTenant()}/member/settings/emails`;
  try {
    const { data } = await instance.get<unknown>(url);
    const list = unwrapTemplateList(data);
    const normalized: InvoiceEmailTemplateRecord[] = [];
    for (const item of list) {
      const row = normalizeEmailTemplateRow(item);
      if (row) normalized.push(row);
    }
    return normalized;
  } catch {
    return [];
  }
}

const TEMPLATE_PLACEHOLDER_PATTERN = /\{\{\s*([\w.]+)\s*\}\}|\{([\w.]+)\}/g;

export function applyInvoiceEmailTemplateVariables(
  template: string,
  variables: Record<string, string>,
): string {
  if (!template.trim()) return "";
  return template.replace(TEMPLATE_PLACEHOLDER_PATTERN, (_, g1, g2) => {
    const key = (g1 ?? g2 ?? "").trim();
    return variables[key] ?? "";
  });
}

function buildTemplateVariables(
  intl: IntlShape,
  input: SendInvoiceEmailDefaultsInput,
  language: SendInvoiceEmailLanguage,
): Record<string, string> {
  const localeInput: SendInvoiceEmailDefaultsInput = {
    ...input,
    locale: language,
  };
  const message = buildDefaultSendInvoiceEmailMessage(intl, localeInput);
  const subject = buildDefaultSendInvoiceEmailSubject({
    companyName: input.companyName,
    invoiceSubject: input.invoiceSubject,
  });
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
      language,
    );
  }

  return {
    client_first_name: firstName,
    clientFirstName: firstName,
    company_name: input.companyName.trim() || "Company",
    companyName: input.companyName.trim() || "Company",
    invoice_subject: input.invoiceSubject.trim() || "Invoice",
    invoiceSubject: input.invoiceSubject.trim() || "Invoice",
    invoice_number: input.invoiceNumber.trim(),
    invoiceNumber: input.invoiceNumber.trim(),
    total_amount: totalFormatted,
    totalAmount: totalFormatted,
    due_date: dueDateLabel,
    dueDate: dueDateLabel,
    subject,
    message,
  };
}

function buildFallbackTemplates(
  intl: IntlShape,
  input: SendInvoiceEmailDefaultsInput,
): InvoiceEmailTemplatesByLanguage {
  const enInput: SendInvoiceEmailDefaultsInput = { ...input, locale: "en" };
  const arInput: SendInvoiceEmailDefaultsInput = { ...input, locale: "ar" };

  return {
    en: {
      subject: buildDefaultSendInvoiceEmailSubject({
        companyName: input.companyName,
        invoiceSubject: input.invoiceSubject,
      }),
      message: buildDefaultSendInvoiceEmailMessage(intl, enInput),
    },
    ar: {
      subject: intl.formatMessage(
        { id: "invoices.sendEmail.templateSubjectAr" },
        {
          companyName: input.companyName.trim() || "Company",
          invoiceSubject: input.invoiceSubject.trim() || "فاتورة",
        },
        { locale: "ar" },
      ),
      message: buildDefaultSendInvoiceEmailMessage(intl, arInput),
    },
  };
}

export function buildInvoiceEmailTemplatesByLanguage(
  intl: IntlShape,
  apiTemplates: InvoiceEmailTemplateRecord[],
  input: SendInvoiceEmailDefaultsInput,
): InvoiceEmailTemplatesByLanguage {
  const fallbacks = buildFallbackTemplates(intl, input);
  const result: InvoiceEmailTemplatesByLanguage = { ...fallbacks };

  for (const language of ["en", "ar"] as SendInvoiceEmailLanguage[]) {
    const apiRow = apiTemplates.find((t) => t.language === language);
    if (!apiRow) continue;

    const vars = buildTemplateVariables(intl, input, language);
    const subject = applyInvoiceEmailTemplateVariables(
      apiRow.subject || fallbacks[language].subject,
      vars,
    );
    const message = applyInvoiceEmailTemplateVariables(
      apiRow.message || fallbacks[language].message,
      vars,
    );

    result[language] = {
      subject: subject.trim() || fallbacks[language].subject,
      message: message.trim() || fallbacks[language].message,
    };
  }

  return result;
}
