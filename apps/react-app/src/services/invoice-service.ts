/**
 * Invoices list API — GET `…/member/invoices` with search, due/issued date filters, and `status[n]`.
 */

import { useRef } from "react";
import { useInfiniteQuery, useMutation, useQuery, type InfiniteData } from "@tanstack/react-query";
import { getAuthTenant, getAuthToken } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import { parseMemberPaginatedList, readMemberListStatsRaw } from "./member-list-parse";
import type { ServiceRequestsListResponse } from "./types";
import type { InvoiceListItem, InvoicesListOverviewStats } from "@/modules/invoices/types";
import { InvoiceListFilterStatusId } from "@/modules/invoices/invoice-list-filters";
import { resolveInvoiceStatus } from "@/modules/invoices/invoice-status";
import {
  parseClientHubVisibilityFromRaw,
  type ClientViewVisibility,
} from "@/modules/invoices/clientHubVisibility";
import {
  formatServiceRequestClientDisplayName,
  mapNoteApiToNote,
} from "./request-service";
import type { NoteApi } from "./types";
import type { Note } from "@/modules/requests/components/note/types";
import {
  clientBadgeStatus,
  parseClientCustomFieldViewRows,
} from "@/modules/clients/utils/clientListMapper";
import type {
  CreateInvoicePayload,
  InvoiceCreatedRecord,
  InvoiceSaveResult,
} from "@/modules/invoices/invoice-create-payload";
import { unwrapCreatedInvoice, extractCreatedInvoiceId } from "@/modules/invoices/invoice-create-payload";
import { formatPropertyAddressCardLine } from "@/utils/propertyAddressSelect";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { toast } from "react-toastify";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import { queryClient } from "@/lib/query-client";
import {
  appendSendInvoiceEmailToFormData,
  createEmptySendInvoiceEmailDefaultsBundle,
  mapSendInvoiceEmailDefaultsBundleFromApi,
  SEND_INVOICE_EMAIL_DEFAULTS_API_ENABLED,
  type SendInvoiceEmailDefaultsBundle,
  type SendInvoiceEmailPayload,
} from "@/modules/invoices/send-invoice-email";
import {
  getInvoiceActionSuccessMessageId,
  type InvoiceDetailActionKeyValue,
} from "@/modules/invoices/invoice-detail-actions";
import {
  extractInvoiceDeleteImpact,
  type InvoiceDeleteImpact,
} from "@/modules/invoices/utils/invoiceDeleteImpact";

const invoicesListUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/invoices`;

export interface GetInvoicesParams {
  page?: number;
  limit?: number;
  search?: string;
  due_date?: string;
  due_date_start?: string;
  due_date_end?: string;
  issue_date?: string;
  issue_date_start?: string;
  issue_date_end?: string;
  status?: number[];
  /** Narrow list to a client. */
  client?: number;
  /** Narrow list to an address. */
  address?: number;
  /** Narrow list to a job. */
  job?: number;
}

function numInvoiceStat(v: unknown): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const x = Number.parseInt(v, 10);
    return Number.isNaN(x) ? 0 : x;
  }
  return 0;
}

/**
 * Reads `stats` from list payload: top-level `stats`, or `data.stats` when nested.
 */
export function extractInvoicesListStats(
  body: unknown,
): InvoicesListOverviewStats | undefined {
  const raw = readMemberListStatsRaw(body);
  if (!raw) return undefined;

  const pick = (...keys: (string | number)[]): number => {
    for (const key of keys) {
      const v = raw[String(key)];
      if (v != null) return numInvoiceStat(v);
    }
    return 0;
  };

  return {
    past_due: pick(
      "past_due",
      "pastDue",
      "overdue",
      "overdue_count",
      "awaiting_past_due",
      InvoiceListFilterStatusId.AwaitingPastDue,
    ),
    sent_not_due: pick(
      "sent_not_due",
      "sentNotDue",
      "sent_but_not_due",
      "sentButNotDue",
      "awaiting_not_due",
      InvoiceListFilterStatusId.AwaitingNotDue,
    ),
    draft: pick(
      "draft",
      "draft_count",
      InvoiceListFilterStatusId.Draft,
    ),
    awaiting_all: pick(
      "awaiting_all",
      "awaitingAll",
      "sent_awaiting",
      "sentAwaiting",
    ),
    paid: pick("paid", "paid_count", InvoiceListFilterStatusId.Paid),
    bad_debt: pick(
      "bad_debt",
      "badDebt",
      "bad_debt_count",
      InvoiceListFilterStatusId.BadDebt,
    ),
    verified: pick(
      "verified",
      "verified_count",
      InvoiceListFilterStatusId.Verified,
    ),
    partially_paid: pick(
      "partially_paid",
      "partiallyPaid",
      "partially_paid_count",
      InvoiceListFilterStatusId.PartiallyPaid,
    ),
    canceled: pick(
      "canceled",
      "cancelled",
      "canceled_count",
      InvoiceListFilterStatusId.Canceled,
    ),
  };
}

const ZERO_INVOICE_STATS: InvoicesListOverviewStats = {
  past_due: 0,
  sent_not_due: 0,
  draft: 0,
  awaiting_all: 0,
  paid: 0,
  bad_debt: 0,
  verified: 0,
  partially_paid: 0,
  canceled: 0,
};

export function mergeInvoiceListStats(
  extracted: InvoicesListOverviewStats | undefined,
): InvoicesListOverviewStats {
  if (!extracted) return { ...ZERO_INVOICE_STATS };
  return {
    past_due: extracted.past_due,
    sent_not_due: extracted.sent_not_due,
    draft: extracted.draft,
    awaiting_all: extracted.awaiting_all,
    paid: extracted.paid,
    bad_debt: extracted.bad_debt,
    verified: extracted.verified,
    partially_paid: extracted.partially_paid,
    canceled: extracted.canceled,
  };
}

function pickString(
  raw: Record<string, unknown>,
  keys: string[],
): string | undefined {
  for (const k of keys) {
    const v = raw[k];
    if (v != null && String(v).trim() !== "") return String(v).trim();
  }
  return undefined;
}

/** Parses numeric amounts or formatted currency strings (e.g. `£10.00`). */
export function parseInvoiceAmount(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const trimmed = v.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return null;
    const cleaned = trimmed.replace(/[^\d.,-]/g, "").replace(/,/g, "");
    if (cleaned === "") return null;
    const n = parseFloat(cleaned);
    return Number.isNaN(n) ? null : n;
  }
  return null;
}

function pickNumeric(raw: Record<string, unknown>, keys: string[]): number | null {
  for (const k of keys) {
    const n = parseInvoiceAmount(raw[k]);
    if (n != null) return n;
  }
  return null;
}

function normalizeInvoiceListRow(
  raw: Record<string, unknown>,
): Record<string, unknown> {
  const attrs = raw.attributes;
  if (attrs && typeof attrs === "object" && !Array.isArray(attrs)) {
    const rest = { ...raw };
    delete rest.attributes;
    return { ...rest, ...(attrs as object) };
  }
  return raw;
}

function formatInvoiceAddressLine(addr: unknown): string {
  if (typeof addr === "string") return addr.trim();
  if (addr == null || typeof addr !== "object") return "";
  const a = addr as Record<string, unknown>;
  const read = (key: string): string | undefined => {
    const v = a[key];
    if (v == null) return undefined;
    const s = String(v).trim();
    return s || undefined;
  };
  return (
    formatPropertyAddressCardLine({
      street: read("street") ?? "",
      city: read("city") ?? "",
      province: read("province") ?? "",
      short_address:
        read("short_address") ?? read("shortAddress") ?? read("location"),
      title: read("title") ?? "",
    }) || ""
  );
}

function resolveInvoiceNestedProperty(
  flat: Record<string, unknown>,
): Record<string, unknown> | undefined {
  for (const key of ["property", "service_property"]) {
    const v = flat[key];
    if (v != null && typeof v === "object" && !Array.isArray(v)) {
      return v as Record<string, unknown>;
    }
  }
  return undefined;
}

function resolveInvoiceAddressLines(flat: Record<string, unknown>): string[] {
  const addresses = flat.addresses;
  if (Array.isArray(addresses) && addresses.length > 0) {
    const lines = addresses
      .map((row) => formatInvoiceAddressLine(row))
      .filter(Boolean);
    if (lines.length > 0) return lines;
  }

  const property = resolveInvoiceNestedProperty(flat);

  if (property) {
    const nestedAddresses = property.addresses;
    if (Array.isArray(nestedAddresses) && nestedAddresses.length > 0) {
      const lines = nestedAddresses
        .map((row) => formatInvoiceAddressLine(row))
        .filter(Boolean);
      if (lines.length > 0) return lines;
    }

    const nestedAddress =
      property.address ?? property.service_address ?? property.billing_address;
    const nestedLine = formatInvoiceAddressLine(nestedAddress);
    if (nestedLine) return [nestedLine];

    const directLine = formatInvoiceAddressLine(property);
    if (directLine) return [directLine];
  }

  const address = flat.address ?? flat.service_address ?? flat.billing_address;
  const single = formatInvoiceAddressLine(address);
  return single ? [single] : [];
}

function resolvePropertyLine(flat: Record<string, unknown>): string {
  const lines = resolveInvoiceAddressLines(flat);
  return lines[0] ?? "";
}

function pickPropertyAddressId(addr: unknown): number | undefined {
  if (addr == null || typeof addr !== "object") return undefined;
  const a = addr as Record<string, unknown>;
  const raw = a.id ?? a.address_id ?? a.property_address_id;
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) return raw;
  if (typeof raw === "string" && raw.trim() !== "") {
    const n = Number(raw);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return undefined;
}

function stripLeadingHash(s: string): string {
  return s.replace(/^#+\s*/, "").trim();
}

function formatInvoiceNumberDisplay(
  o: Record<string, unknown>,
  id: number,
): string {
  for (const key of [
    "invoice_number",
    "number",
    "invoiceNumber",
    "reference",
    "invoice_id",
  ]) {
    const v = o[key];
    if (v == null) continue;
    if (typeof v === "number" && Number.isFinite(v)) {
      const n = Math.trunc(v);
      return `#${n > 0 ? n : id}`;
    }
    const digits = stripLeadingHash(String(v).trim());
    if (digits) return `#${digits}`;
  }
  return `#${id}`;
}

function parseClientHubVisibilityFromApi(
  flat: Record<string, unknown>,
): ClientViewVisibility | undefined {
  const bag = flat.client_view ?? flat.clientHubVisibility;
  return parseClientHubVisibilityFromRaw(bag) ?? undefined;
}

function mapInvoiceSalesPerson(
  flat: Record<string, unknown>,
): string | undefined {
  const spRaw = flat.sales_person ?? flat.salesPerson;
  if (spRaw != null && typeof spRaw === "object" && !Array.isArray(spRaw)) {
    const sp = spRaw as Record<string, unknown>;
    const first = String(sp.first_name ?? sp.firstName ?? "").trim();
    const last = String(sp.last_name ?? sp.lastName ?? "").trim();
    const combined = [first, last].filter(Boolean).join(" ");
    if (combined) return combined;
    const name = String(sp.name ?? sp.full_name ?? sp.fullName ?? "").trim();
    if (name) return name;
  }
  return (
    pickString(flat, [
      "sales_person_name",
      "salesperson_name",
      "sales_person",
      "salesPerson",
    ]) ?? undefined
  );
}

function resolveInvoiceNestedClient(
  flat: Record<string, unknown>,
): Record<string, unknown> | undefined {
  for (const key of ["client", "customer", "client_info"]) {
    const v = flat[key];
    if (v != null && typeof v === "object" && !Array.isArray(v)) {
      return v as Record<string, unknown>;
    }
  }
  return undefined;
}

function readInvoiceClientField(
  client: Record<string, unknown> | undefined,
  flat: Record<string, unknown>,
  nestedKey: string,
  flatKeys: string[],
): unknown {
  if (client && nestedKey in client) {
    return client[nestedKey];
  }
  for (const fk of flatKeys) {
    if (fk in flat) return flat[fk];
  }
  return undefined;
}

function parseInvoiceClientTitleKey(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return Math.trunc(raw);
  if (typeof raw === "string" && raw.trim() !== "") {
    const n = Number(raw);
    return Number.isFinite(n) ? Math.trunc(n) : 0;
  }
  return 0;
}

function pickInvoiceJobNumberFromRow(
  row: Record<string, unknown>,
): string | undefined {
  for (const key of ["number", "job_number", "jobNumber"]) {
    const value = row[key];
    if (value != null && String(value).trim() !== "") {
      return String(value).trim().replace(/^#+\s*/, "");
    }
  }
  const id = row.id ?? row.job_id;
  if (id != null && String(id).trim() !== "") {
    return String(id).trim();
  }
  return undefined;
}

function unwrapInvoiceJobsList(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (raw != null && typeof raw === "object" && !Array.isArray(raw)) {
    const data = (raw as Record<string, unknown>).data;
    if (Array.isArray(data)) return data;
  }
  return [];
}

function resolveInvoiceJobNumbers(flat: Record<string, unknown>): string[] {
  const numbers: string[] = [];
  const seen = new Set<string>();

  const add = (raw: string | undefined) => {
    const digits = raw?.trim().replace(/^#+\s*/, "");
    if (!digits || seen.has(digits)) return;
    seen.add(digits);
    numbers.push(digits);
  };

  const addFromRow = (row: Record<string, unknown>) => {
    const nested = row.job;
    if (nested != null && typeof nested === "object" && !Array.isArray(nested)) {
      add(pickInvoiceJobNumberFromRow(nested as Record<string, unknown>));
    }
    add(pickInvoiceJobNumberFromRow(row));
  };

  const jobsList = unwrapInvoiceJobsList(
    flat.jobs ?? flat.linked_jobs ?? flat.jobs_with_visits,
  );
  if (jobsList.length > 0) {
    for (const item of jobsList) {
      if (item != null && typeof item === "object" && !Array.isArray(item)) {
        addFromRow(item as Record<string, unknown>);
      }
    }
  }

  if (numbers.length === 0) {
    const nestedJob = flat.job ?? flat.linked_job ?? flat.primary_job;
    if (nestedJob != null && typeof nestedJob === "object" && !Array.isArray(nestedJob)) {
      add(pickInvoiceJobNumberFromRow(nestedJob as Record<string, unknown>));
    }
    const fallback = pickString(flat, ["job_number", "jobNumber", "linked_job_number"]);
    if (fallback) add(fallback.replace(/^#+\s*/, ""));
  }

  return numbers;
}

function resolveInvoiceJobNumber(flat: Record<string, unknown>): string | undefined {
  const numbers = resolveInvoiceJobNumbers(flat);
  if (numbers.length === 0) return undefined;
  return numbers.join(", ");
}

function mapInvoicePdfFromApi(
  flat: Record<string, unknown>,
): InvoiceListItem["pdf"] {
  const pdfRaw = flat.pdf;
  if (pdfRaw != null && typeof pdfRaw === "object" && !Array.isArray(pdfRaw)) {
    const pdfRecord = pdfRaw as Record<string, unknown>;
    const url = pickString(pdfRecord, ["url"]);
    const size = pickString(pdfRecord, ["size"]);
    if (url) {
      return size ? { url, size } : { url };
    }
  }

  const fallbackUrl = pickString(flat, [
    "pdf_url",
    "invoice_pdf_url",
    "pdf_file_url",
  ]);
  if (!fallbackUrl) return undefined;
  const fallbackSize = pickString(flat, ["pdf_size", "invoice_pdf_size"]);
  return fallbackSize ? { url: fallbackUrl, size: fallbackSize } : { url: fallbackUrl };
}

export function mapApiToInvoiceListItem(raw: unknown): InvoiceListItem {
  const flat = normalizeInvoiceListRow(
    (typeof raw === "object" && raw != null ? raw : {}) as Record<
      string,
      unknown
    >,
  );
  

  const id = Number(flat.id ?? flat.invoice_id) || 0;
  const invStatus = resolveInvoiceStatus({
    status_key: flat.status_key ?? flat.invoice_status_key,
    status_value: flat.status_value ?? flat.invoice_status_value,
    status:
      flat.status ??
      flat.invoice_status ??
      flat.status_value ??
      flat.invoice_status_value,
  });

  const client = resolveInvoiceNestedClient(flat);

  const clientNameFromFlat = pickString(flat, [
    "client_name",
    "clientName",
    "customer_name",
    "customerName",
  ]);

  const clientNameFromNested = client
    ? (
        formatServiceRequestClientDisplayName(
          client as Parameters<typeof formatServiceRequestClientDisplayName>[0],
        ) || pickString(client, ["name"])
      )?.trim()
    : undefined;

  const clientName = (clientNameFromNested ?? clientNameFromFlat ?? "").trim();

  const titleKeyRaw = readInvoiceClientField(client, flat, "title_key", [
    "client_title_key",
    "title_key",
  ]);
  const title_key = parseInvoiceClientTitleKey(titleKeyRaw);
  const titleValueRaw = readInvoiceClientField(client, flat, "title_en", [
    "client_title_value",
    "title_value",
  ]);
  const titleArabicRaw = readInvoiceClientField(client, flat, "title_ar", [
    "title_ar",
  ]);

  const titleEnglishRaw = readInvoiceClientField(client, flat, "title_en", [
    "title_en",
  ]);
  const title_value =
    titleValueRaw != null ? String(titleValueRaw).trim() : "";

  const titleArabic = titleArabicRaw != null ? String(titleArabicRaw).trim() : "";

  const titleEnglish = titleEnglishRaw != null ? String(titleEnglishRaw).trim() : "";

  const clientTitle =
    title_key !== 0 && title_value !== "" ? title_value : undefined;

  const clientArabicTitle = titleArabic != null ? titleArabic : undefined;
  const clientEnglishTitle = titleEnglish != null ? titleEnglish : undefined;

  const clientStatusKeyRaw = readInvoiceClientField(client, flat, "status_key", [
    "client_status_key",
  ]);
  const clientStatusKey = parseInvoiceClientTitleKey(clientStatusKeyRaw);
  const clientStatusLabel =
    String(
      readInvoiceClientField(client, flat, "status_value", [
        "client_status_value",
      ]) ?? "",
    ).trim() || "—";

  const invoiceTitle = pickString(flat, ["title"]);

  const clientIdRaw = client?.id ?? flat.client_id ?? flat.customer_id;
  const clientIdNum = Number(clientIdRaw);
  const clientId =
    Number.isFinite(clientIdNum) && clientIdNum > 0 ? clientIdNum : undefined;

  const property = resolveInvoiceNestedProperty(flat);
  const propertyLine = resolvePropertyLine(flat);
  const addressLines = resolveInvoiceAddressLines(flat);
  const propertyAddressId =
    pickPropertyAddressId(property) ??
    pickPropertyAddressId(
      flat.address ?? flat.service_address ?? flat.billing_address,
    );

  const companyName =
    pickString(flat, ["company_name", "companyName"]) ??
    (client?.company_name != null
      ? String(client.company_name).trim()
      : undefined);

  const clientEmailRaw = readInvoiceClientField(client, flat, "email", [
    "client_email",
    "clientEmail",
  ]);
  const clientEmail =
    clientEmailRaw != null && String(clientEmailRaw).trim() !== ""
      ? String(clientEmailRaw).trim()
      : undefined;

  const clientFirstName = client
    ? pickString(client, ["first_name", "firstName"])
    : undefined;
  const clientLastName = client
    ? pickString(client, ["last_name", "lastName"])
    : undefined;

  const issue_date = pickString(flat, ["issue_date"]) ?? null;
  const due_date =
    pickString(flat, [
      "due_date",
      "dueDate",
      "payment_due_date",
      "paymentDueDate",
    ]) ?? null;
  const payment_name = pickString(flat, ["payment_name"]) ?? null;

  const issueDate =
    issue_date ??
    pickString(flat, [
      "issueDate",
      "issued_date",
      "issued_at",
      "created_at",
      "createdAt",
    ]) ??
    "";

  const balanceRaw = flat.balance ?? flat.invoice_balance;
  const balanceDisplay =
    typeof balanceRaw === "string" && balanceRaw.trim() !== ""
      ? balanceRaw.trim()
      : undefined;
  const balanceAmount = parseInvoiceAmount(balanceRaw);

  const totalRaw =
    flat.total ??
    flat.total_amount ??
    flat.grand_total ??
    flat.invoice_total;
  const totalDisplay =
    typeof totalRaw === "string" && totalRaw.trim() !== ""
      ? totalRaw.trim()
      : undefined;
  const totalAmount =
    parseInvoiceAmount(totalRaw) ??
    pickNumeric(flat, ["total_amount", "grand_total", "invoice_total"]);

  const subject = pickString(flat, ["subject", "title"]);

  const subtotalAmount = pickNumeric(flat, ["sub_total", "subtotal"]);
  const discountAmount = pickNumeric(flat, [
    "total_discount",
    "discount",
    "discount_amount",
  ]);
  const vatAmount = pickNumeric(flat, ["total_tax", "tax_amount", "tax"]);
  const depositsAmount = pickNumeric(flat, [
    "deposit",
    "deposits",
    "deposit_amount",
    "total_deposits",
    "deposits_total",
    "paid_amount",
    "amount_paid",
  ]);
  const invoiceBalanceAmount =
    balanceAmount ?? pickNumeric(flat, ["balance", "invoice_balance"]);

  const accountBalanceAmount =
    pickNumeric(flat, ["account_balance", "accountBalance"]) ??
    (client ? pickNumeric(client, ["account_balance", "accountBalance"]) : null);
  const jobNumber = resolveInvoiceJobNumber(flat);
  const paidAt =
    pickString(flat, ["paid_at", "paidAt", "payment_date", "paid_date"]) ??
    null;
  const confirmPaymentDateLabel =
    pickString(flat, [
      "confirm_payment_date",
      "confirmPaymentDate",
      "payment_date_label",
    ]) ?? null;
  const paymentConfirmAmount = pickNumeric(flat, [
    "payment_confirm_amount",
    "paymentConfirmAmount",
    "amount_due",
  ]);
  const invoiceTotalRowAmount = pickNumeric(flat, [
    "invoice_total",
    "invoiceTotal",
    "total_amount",
    "total",
    "grand_total",
  ]);

  const salesPerson = mapInvoiceSalesPerson(flat);

  const clientMessage = pickString(flat, ["client_message", "clientMessage"]);
  const contractDisclaimerText = pickString(flat, [
    "contract_disclaimer",
    "contractDisclaimer",
    "terms",
  ]);

  const lineItems = mapInvoiceProductLines(flat);

  const customFields = parseClientCustomFieldViewRows(flat.custom_fields);
  const clientHubVisibility = parseClientHubVisibilityFromApi(flat);
  const notes = mapInvoiceShowNotes(flat);
  const pdf = mapInvoicePdfFromApi(flat);
  const hasReceiptVouchersRaw = flat.has_receipt_vouchers;
  const hasReceiptVouchers =
    typeof hasReceiptVouchersRaw === "boolean"
      ? hasReceiptVouchersRaw
      : undefined;

  return {
    id,
    status: invStatus.status,
    statusKey: invStatus.statusKey,
    statusLabel: invStatus.statusLabel,
    clientName,
    ...(clientFirstName ? { clientFirstName } : {}),
    ...(clientLastName ? { clientLastName } : {}),
    clientTitle,
    ...(clientArabicTitle ? { clientArabicTitle } : {}),
    ...(clientEnglishTitle ? { clientEnglishTitle } : {}),
    clientTitleKey: title_key,
    clientId,
    companyName: companyName?.trim() || undefined,
    clientStatus: clientBadgeStatus(clientStatusKey, clientStatusLabel),
    clientStatusKey,
    clientStatusLabel,
    propertyLine,
    ...(invoiceTitle ? { invoiceTitle } : {}),
    ...(addressLines.length > 0 ? { addressLines } : {}),
    ...(propertyAddressId != null ? { propertyAddressId } : {}),
    invoiceNumberDisplay: formatInvoiceNumberDisplay(flat, id),
    ...(subject ? { subject } : {}),
    createdAt: issueDate,
    ...(issue_date ? { issue_date, issueDate: issue_date } : {}),
    totalAmount,
    ...(totalDisplay ? { totalDisplay } : {}),
    ...(balanceAmount != null ? { balanceAmount } : {}),
    ...(balanceDisplay ? { balanceDisplay } : {}),
    ...(clientEmail ? { clientEmail } : {}),
    ...(due_date ? { due_date, dueDate: due_date } : {}),
    ...(payment_name ? { payment_name, paymentTerms: payment_name } : {}),
    ...(subtotalAmount != null ? { subtotalAmount } : {}),
    ...(discountAmount != null ? { discountAmount } : {}),
    ...(vatAmount != null ? { vatAmount } : {}),
    ...(depositsAmount != null ? { depositsAmount } : {}),
    ...(invoiceBalanceAmount != null ? { invoiceBalanceAmount } : {}),
    ...(accountBalanceAmount != null ? { accountBalanceAmount } : {}),
    ...(jobNumber ? { jobNumber } : {}),
    ...(paidAt ? { paidAt } : {}),
    ...(confirmPaymentDateLabel ? { confirmPaymentDateLabel } : {}),
    ...(paymentConfirmAmount != null ? { paymentConfirmAmount } : {}),
    ...(invoiceTotalRowAmount != null ? { invoiceTotalRowAmount } : {}),
    ...(salesPerson ? { salesPerson } : {}),
    ...(clientMessage ? { clientMessage } : {}),
    ...(contractDisclaimerText ? { contractDisclaimerText } : {}),
    ...(lineItems != null && lineItems.length > 0 ? { lineItems } : {}),
    ...(customFields.length ? { customFields } : {}),
    ...(clientHubVisibility != null ? { clientHubVisibility } : {}),
    ...(notes.length ? { notes } : {}),
    ...(pdf ? { pdf } : {}),
    ...(hasReceiptVouchers !== undefined ? { hasReceiptVouchers } : {}),
  };
}

/** Maps show/detail `notes[]` to UI notes (read-only on invoice detail). */
export function mapInvoiceShowNotes(raw: Record<string, unknown>): Note[] {
  const notesRaw = raw.notes;
  if (!Array.isArray(notesRaw)) return [];
  const out: Note[] = [];
  for (const row of notesRaw) {
    if (row == null || typeof row !== "object") continue;
    try {
      out.push(mapNoteApiToNote(row as NoteApi));
    } catch {
      /* skip malformed row */
    }
  }
  return out;
}

function mapInvoiceProductLines(
  flat: Record<string, unknown>,
): InvoiceListItem["lineItems"] {
  const itemsRaw = flat.items ?? flat.products ?? flat.line_items;
  if (!Array.isArray(itemsRaw)) return [];
  return itemsRaw
    .map((row) => {
      const line =
        row != null && typeof row === "object" && !Array.isArray(row)
          ? (row as Record<string, unknown>)
          : {};
      const qty = Number(line.quantity ?? line.qty) || 0;
      const unitPrice =
        parseInvoiceAmount(line.unit_price ?? line.unitPrice) ?? 0;
      const lineTotal =
        parseInvoiceAmount(
          line.total ?? line.amount ?? line.line_item_totals ?? line.lineTotal,
        ) ??
        qty * unitPrice;
      const title = String(line.name ?? line.title ?? "").trim();
      const description = String(line.description ?? "").trim();
      const serviceDate = pickString(line, [
        "service_date",
        "serviceDate",
        "date",
      ]);
      if (!title && !description) return null;
      return {
        title: title || description,
        description,
        quantity: qty,
        unitPrice,
        lineTotal,
        ...(serviceDate ? { serviceDate } : {}),
      };
    })
    .filter((row): row is NonNullable<typeof row> => row != null);
}

/** Maps GET `…/member/invoices/:id` payload to list/detail view model. */
export function mapShowBundleToInvoiceListItem(
  raw: Record<string, unknown>,
): InvoiceListItem {
  return mapApiToInvoiceListItem(raw);
}

export interface InvoiceShowBundle {
  /** Invoice record from GET `…/member/invoices/:id` (API payload, attributes merged). */
  raw: Record<string, unknown>;
}

function unwrapInvoiceShowBody(body: unknown): Record<string, unknown> {
  let payload = body;
  if (
    payload != null &&
    typeof payload === "object" &&
    "data" in payload &&
    (payload as { data: unknown }).data != null
  ) {
    payload = (payload as { data: unknown }).data;
  }
  return normalizeInvoiceListRow(
    (typeof payload === "object" && payload != null ? payload : {}) as Record<
      string,
      unknown
    >,
  );
}

/** Edit form hydrate — GET `…/member/invoices/:id`. */
export async function fetchInvoiceShowBundle(
  invoiceId: number,
): Promise<InvoiceShowBundle> {
  const { data: body } = await instance.get<unknown>(
    `${invoicesListUrl()}/${encodeURIComponent(String(invoiceId))}`,
  );
  return { raw: unwrapInvoiceShowBody(body) };
}

/** Query string: `page`, `limit`, date filters, indexed `status[n]=…`. */
function invoicesListQueryParams(params?: GetInvoicesParams): URLSearchParams {
  const sp = new URLSearchParams();
  const p = params ?? {};
  sp.set("page", String(p.page ?? 1));
  sp.set("limit", String(p.limit ?? 6));
  if (p.search) sp.set("search", p.search);
  if (p.due_date) sp.set("due_date", p.due_date);
  if (p.due_date_start) sp.set("due_date_start", p.due_date_start);
  if (p.due_date_end) sp.set("due_date_end", p.due_date_end);
  if (p.issue_date) sp.set("issue_date", p.issue_date);
  if (p.issue_date_start) sp.set("issue_date_start", p.issue_date_start);
  if (p.issue_date_end) sp.set("issue_date_end", p.issue_date_end);
  (p.status ?? []).forEach((statusId, index) => {
    if (Number.isFinite(statusId)) {
      sp.set(`status[${index}]`, String(statusId));
    }
  });
  if (p.client != null && Number.isFinite(p.client)) {
    sp.set("client", String(p.client));
  }
  if (p.address != null && Number.isFinite(p.address)) {
    sp.set("address", String(p.address));
  }
  if (p.job != null && Number.isFinite(p.job)) {
    sp.set("job", String(p.job));
  }
  return sp;
}

async function fetchInvoicesPaginated(params?: GetInvoicesParams): Promise<{
  rows: unknown[];
  meta: ServiceRequestsListResponse["meta"];
  stats?: InvoicesListOverviewStats;
}> {
  const listParams = { page: 1, ...params };
  const sp = invoicesListQueryParams(listParams);
  const { data: body } = await instance.get<unknown>(
    `${invoicesListUrl()}?${sp.toString()}`,
  );
  const parsed = parseMemberPaginatedList<unknown>(body, "invoices");
  const stats = extractInvoicesListStats(body);
  return { ...parsed, stats };
}

export async function getInvoices(params?: GetInvoicesParams): Promise<{
  data: InvoiceListItem[];
  meta: ServiceRequestsListResponse["meta"];
  stats?: InvoicesListOverviewStats;
}> {
  const { rows, meta, stats } = await fetchInvoicesPaginated(params);
  return {
    data: rows.map((row) => mapApiToInvoiceListItem(row)),
    meta,
    stats,
  };
}

export function useInfiniteInvoices(
  params: Omit<GetInvoicesParams, "page"> | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false;
  return useInfiniteQuery({
    queryKey: ["invoices", "infinite", params],

    queryFn: ({ pageParam }) =>
      getInvoices({
        ...params,
        page: pageParam as number,
      }),
    enabled: enabled && params != null,
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const m = lastPage.meta;
      if (m == null) return undefined;
      const current = Number(m.current_page);
      const last = Number(m.last_page);
      if (!Number.isFinite(current) || !Number.isFinite(last) || last < 1) {
        return undefined;
      }
      if (current >= last) return undefined;
      return current + 1;
    },
  });
}

/**
 * Resolves an invoice row from the paginated list API (no dedicated detail endpoint yet).
 */
export async function fetchInvoiceListItemById(
  id: number,
  options?: { signal?: AbortSignal },
): Promise<InvoiceListItem | null> {
  let page = 1;
  let lastPage = 1;
  const maxPages = 100;
  do {
    if (options?.signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }
    const { data, meta } = await getInvoices({ page });
    const hit = data.find((row) => row.id === id);
    if (hit) return hit;
    const lp = meta != null ? Number(meta.last_page) : NaN;
    lastPage = Number.isFinite(lp) && lp >= 1 ? lp : page;
    if (page >= lastPage || page >= maxPages) break;
    page += 1;
  } while (page <= maxPages);
  return null;
}

export async function createInvoice(
  payload: CreateInvoicePayload | FormData,
): Promise<InvoiceSaveResult> {
  const response = await instance.post<unknown>(
    `${invoicesListUrl()}`,
    payload,
  );
  const responseBody = response.data;
  const record = unwrapCreatedInvoice(responseBody);
  const idFromBody =
    extractCreatedInvoiceId(responseBody) ||
    extractCreatedInvoiceId(record) ||
    (record.id > 0 ? record.id : 0);

  let resolvedId = idFromBody;

  if (resolvedId <= 0) {
    const location = response.headers?.location ?? response.headers?.Location;
    if (typeof location === "string") {
      const match = location.match(/\/(\d+)\/?$/);
      const idFromLocation = match ? Number(match[1]) : NaN;
      if (Number.isFinite(idFromLocation) && idFromLocation > 0) {
        resolvedId = idFromLocation;
      }
    }
  }

  const invoice =
    resolvedId > 0 ? { ...record, id: resolvedId } : record;

  return { invoice, responseBody };
}

/** POST `…/member/invoices/send-email-defaults` — prefilled send-email popup values. */
export async function fetchSendInvoiceEmailDefaultsBundle(
  formData: FormData,
  invoiceId?: number,
): Promise<SendInvoiceEmailDefaultsBundle> {
  if (!SEND_INVOICE_EMAIL_DEFAULTS_API_ENABLED) {
    return createEmptySendInvoiceEmailDefaultsBundle();
  }

  const hasInvoiceId =
    invoiceId != null && Number.isFinite(invoiceId) && invoiceId > 0;
  const url = hasInvoiceId
    ? `${invoicesListUrl()}/${encodeURIComponent(String(invoiceId))}/send-email-defaults`
    : `${invoicesListUrl()}/send-email-defaults`;

  const { data } = await instance.post<unknown>(url, formData, {
    headers: { Accept: "application/json" },
  });
  return mapSendInvoiceEmailDefaultsBundleFromApi(data);
}

export async function updateInvoice(
  invoiceId: number,
  payload: CreateInvoicePayload | FormData,
): Promise<InvoiceSaveResult> {
  const { data: responseBody } = await instance.put<unknown>(
    `${invoicesListUrl()}/${encodeURIComponent(String(invoiceId))}`,
    payload,
  );
  const record = unwrapCreatedInvoice(responseBody);
  const idFromBody =
    extractCreatedInvoiceId(responseBody) ||
    extractCreatedInvoiceId(record) ||
    (record.id > 0 ? record.id : 0);
  const resolvedId =
    idFromBody > 0
      ? idFromBody
      : Number.isFinite(invoiceId) && invoiceId > 0
        ? invoiceId
        : 0;
  return {
    invoice: { ...record, id: resolvedId },
    responseBody,
  };
}

/** Lookup invoice id after create when the save response omits it. */
export async function findInvoiceIdByInvoiceNumber(
  invoiceNumber: string,
  clientId?: number,
): Promise<number | null> {
  const normalized = invoiceNumber.trim();
  if (!normalized) return null;

  const searchParams = {
    search: normalized,
    page: 1,
    limit: 10,
    ...(clientId != null && clientId > 0 ? { client: clientId } : {}),
  };

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { data } = await getInvoices(searchParams);

    const exact = data.find(
      (row) =>
        row.invoiceNumberDisplay?.trim() === normalized ||
        String(row.id) === normalized,
    );
    if (exact?.id != null && exact.id > 0) return exact.id;

    const first = data[0];
    if (first?.id != null && first.id > 0) return first.id;

    if (attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }

  return null;
}

export async function deleteInvoice(invoiceId: number): Promise<void> {
  const { data } = await instance.delete<{ data: unknown }>(`${invoicesListUrl()}/${invoiceId}`);
  return data as unknown as void;
}

export function cancelInvoiceViewQuery(invoiceId: number): void {
  void queryClient.cancelQueries({ queryKey: ["invoices", "view", invoiceId] });
}

/** Clears delete-check query only (safe while invoice detail is still on screen). */
export function purgeInvoiceDeleteCheckQuery(invoiceId: number): void {
  void queryClient.cancelQueries({
    queryKey: ["invoices", "delete-check", invoiceId],
  });
  queryClient.removeQueries({
    queryKey: ["invoices", "delete-check", invoiceId],
  });
}

type InvoicesInfiniteListPage = {
  data: InvoiceListItem[];
  meta: ServiceRequestsListResponse["meta"];
  stats?: InvoicesListOverviewStats;
};

function removeInvoiceFromInfiniteListCache(invoiceId: number): void {
  queryClient.setQueriesData<InfiniteData<InvoicesInfiniteListPage>>(
    { queryKey: ["invoices", "infinite"] },
    (old) => {
      if (!old?.pages?.length) return old;
      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          data: page.data.filter((row) => row.id !== invoiceId),
        })),
      };
    },
  );
}

/** Clears per-invoice queries and refreshes list data without refetching delete-check `/jobs`. */
export function purgeInvoiceQueriesAfterDelete(
  invoiceId: number,
  options?: { skipView?: boolean },
): void {
  purgeInvoiceDeleteCheckQuery(invoiceId);
  if (!options?.skipView) {
    void queryClient.cancelQueries({ queryKey: ["invoices", "view", invoiceId] });
    queryClient.removeQueries({ queryKey: ["invoices", "view", invoiceId] });
  }
  void queryClient.cancelQueries({ queryKey: ["invoices", "show", invoiceId] });
  queryClient.removeQueries({ queryKey: ["invoices", "show", invoiceId] });
  void queryClient.cancelQueries({ queryKey: ["invoices", "detail", invoiceId] });
  queryClient.removeQueries({ queryKey: ["invoices", "detail", invoiceId] });
  removeInvoiceFromInfiniteListCache(invoiceId);
  void queryClient.invalidateQueries({ queryKey: ["invoices", "infinite"] });
}

/** GET `…/invoices/:id/jobs` — linked jobs for delete confirmation. */
export async function fetchInvoiceDeleteCheck(
  invoiceId: number,
  options?: { signal?: AbortSignal },
): Promise<InvoiceDeleteImpact | null> {
  try {
    const { data } = await instance.get<{ data: { id: number; number: number }[] }>(
      `${invoicesListUrl()}/${encodeURIComponent(String(invoiceId))}/jobs`,
      {
        headers: { Accept: "application/json" },
        signal: options?.signal,
        skipGlobalErrorToast: true,
      },
    );
    return extractInvoiceDeleteImpact(data);
  } catch (error: unknown) {
    if (
      options?.signal?.aborted ||
      (error instanceof DOMException && error.name === "AbortError") ||
      (typeof error === "object" &&
        error != null &&
        "code" in error &&
        (error as { code?: string }).code === "ERR_CANCELED")
    ) {
      return null;
    }
    return null;
  }
}

export function useGetInvoiceDeleteCheck(
  invoiceId: number | null | undefined,
  options?: { enabled?: boolean },
) {
  const enabled =
    options?.enabled !== false &&
    invoiceId != null &&
    Number.isFinite(invoiceId) &&
    invoiceId > 0;

  return useQuery({
    queryKey: ["invoices", "delete-check", invoiceId],
    queryFn: () => fetchInvoiceDeleteCheck(invoiceId!),
    enabled,
  });
}

export async function sendInvoiceById(
  invoiceId: number | undefined,
  email?: SendInvoiceEmailPayload,
): Promise<void> {
  if (email) {
    const formData = new FormData();
    appendSendInvoiceEmailToFormData(formData, email);
    const { data } = await instance.post<unknown>(
      `${invoicesListUrl()}/${encodeURIComponent(String(invoiceId))}/send`,
      formData,
    );
    return data as unknown as void;
  }

  const { data } = await instance.post<unknown>(
    `${invoicesListUrl()}/${encodeURIComponent(String(invoiceId))}/send`,
  );
  return data as unknown as void;
}

export async function performInvoiceDetailAction(
  invoiceId: number,
  action: InvoiceDetailActionKeyValue,
): Promise<void> {
  const { data } = await instance.post<unknown>(
    `${invoicesListUrl()}/${encodeURIComponent(String(invoiceId))}/action`,
    { action },
    { headers: { Accept: "application/json" } },
  );
  return data as unknown as void;
}

function invalidateInvoiceDetailQueries(invoiceId: number | undefined): void {
  if (invoiceId == null || !Number.isFinite(invoiceId) || invoiceId <= 0) return;
  void queryClient.invalidateQueries({ queryKey: ["invoices", "view", invoiceId] });
  void queryClient.invalidateQueries({ queryKey: ["invoices", "show", invoiceId] });
  void queryClient.invalidateQueries({ queryKey: ["invoices", "infinite"] });
}

export async function showInvoiceById(
  invoiceId: number,
): Promise<InvoiceShowBundle> {
  return fetchInvoiceShowBundle(invoiceId);
}

export async function viewInvoiceById(
  invoiceId: number,
  options?: { signal?: AbortSignal },
): Promise<InvoiceListItem> {
  const { data: body } = await instance.get<unknown>(
    `${invoicesListUrl()}/view/${encodeURIComponent(String(invoiceId))}`,
    { signal: options?.signal },
  );
  let payload: unknown = body;
  if (
    payload != null &&
    typeof payload === "object" &&
    "data" in payload &&
    (payload as { data: unknown }).data != null
  ) {
    payload = (payload as { data: unknown }).data;
  }
  return mapApiToInvoiceListItem(payload);
}

export function useDeleteInvoice(onSuccess?: () => void, onError?: (error: unknown) => void) {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  
  return useMutation<void, Error, number>({
    mutationFn: (invoiceId: number) => deleteInvoice(invoiceId),
    onMutate: (invoiceId) => {
      purgeInvoiceDeleteCheckQuery(invoiceId);
      cancelInvoiceViewQuery(invoiceId);
    },
    onSuccess: (_data, invoiceId) => {
      toast.success(formatMessage({ id: "invoices.form.deleteSuccess" }));
      purgeInvoiceQueriesAfterDelete(invoiceId, { skipView: true });
      navigate("/invoices", { replace: true });
      onSuccess?.();
    },
    onError: (error: unknown) => {
      const msg = getBackendErrorMessage(error);
      if (msg) toast.error(msg);
      onError?.(error);
    },
  });
}

export function useInvoiceListItem(
  invoiceId: number | undefined,
  placeholderData?: InvoiceListItem,
) {
  return useQuery({
    queryKey: ["invoices", "detail", invoiceId],
    queryFn: ({ signal }) =>
      invoiceId != null && invoiceId > 0
        ? fetchInvoiceListItemById(invoiceId, { signal })
        : Promise.resolve(null),
    enabled: invoiceId != null && invoiceId > 0,
    placeholderData:
      placeholderData != null && placeholderData.id === invoiceId
        ? placeholderData
        : undefined,
  });
}

export interface InvoiceMutationHookOptions {
  onSuccess?: (invoice: InvoiceCreatedRecord) => void;
  onError?: (error: unknown) => void;
  getSuccessMessageId?: () => string;
  getSuccessNavigation?: (
    invoice: InvoiceCreatedRecord,
  ) => { to: string; state?: unknown } | undefined;
  /** When false, skip redirect to `/invoices` if no custom navigation is returned. */
  navigateToListByDefault?: () => boolean;
  /** When true, skip all hook navigation (use mutate `onSuccess` instead). */
  skipNavigationOnSuccess?: () => boolean;
}

export function useCreateInvoice(options?: InvoiceMutationHookOptions) {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const onError = options?.onError;
  const getSuccessMessageIdRef = useRef(options?.getSuccessMessageId);
  getSuccessMessageIdRef.current = options?.getSuccessMessageId;
  const getSuccessNavigationRef = useRef(options?.getSuccessNavigation);
  getSuccessNavigationRef.current = options?.getSuccessNavigation;
  const navigateToListByDefaultRef = useRef(options?.navigateToListByDefault);
  navigateToListByDefaultRef.current = options?.navigateToListByDefault;
  const skipNavigationOnSuccessRef = useRef(options?.skipNavigationOnSuccess);
  skipNavigationOnSuccessRef.current = options?.skipNavigationOnSuccess;
  const onSuccessRef = useRef(options?.onSuccess);
  onSuccessRef.current = options?.onSuccess;

  return useMutation<InvoiceCreatedRecord, Error, CreateInvoicePayload | FormData>({
    mutationFn: (payload) => createInvoice(payload).then((result) => result.invoice),
    onSuccess: (invoice) => {
      toast.success(
        formatMessage({
          id: getSuccessMessageIdRef.current?.() ?? "invoices.form.saveSuccess",
        }),
      );
      const customNavigation = getSuccessNavigationRef.current?.(invoice);
      if (customNavigation?.to) {
        navigate(customNavigation.to, { state: customNavigation.state });
        onSuccessRef.current?.(invoice);
        return;
      }
      if (skipNavigationOnSuccessRef.current?.()) {
        onSuccessRef.current?.(invoice);
        return;
      }
      if (navigateToListByDefaultRef.current?.() !== false) {
        navigate("/invoices");
      }
      onSuccessRef.current?.(invoice);
    },
    onError: (error: unknown) => {
      onError?.(error);
    },
  });
}

export function useUpdateInvoice(options?: InvoiceMutationHookOptions) {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const onError = options?.onError;
  const getSuccessMessageIdRef = useRef(options?.getSuccessMessageId);
  getSuccessMessageIdRef.current = options?.getSuccessMessageId;
  const getSuccessNavigationRef = useRef(options?.getSuccessNavigation);
  getSuccessNavigationRef.current = options?.getSuccessNavigation;
  const navigateToListByDefaultRef = useRef(options?.navigateToListByDefault);
  navigateToListByDefaultRef.current = options?.navigateToListByDefault;
  const skipNavigationOnSuccessRef = useRef(options?.skipNavigationOnSuccess);
  skipNavigationOnSuccessRef.current = options?.skipNavigationOnSuccess;
  const onSuccessRef = useRef(options?.onSuccess);
  onSuccessRef.current = options?.onSuccess;

  return useMutation<
    InvoiceCreatedRecord,
    Error,
    { invoiceId: number; payload: CreateInvoicePayload | FormData }
  >({
    mutationFn: ({ invoiceId, payload }) =>
      updateInvoice(invoiceId, payload).then((result) => result.invoice),
    onSuccess: (invoice) => {
      toast.success(
        formatMessage({
          id: getSuccessMessageIdRef.current?.() ?? "invoices.form.updateSuccess",
        }),
      );
      const customNavigation = getSuccessNavigationRef.current?.(invoice);
      if (customNavigation?.to) {
        navigate(customNavigation.to, { state: customNavigation.state });
        onSuccessRef.current?.(invoice);
        return;
      }
      if (skipNavigationOnSuccessRef.current?.()) {
        onSuccessRef.current?.(invoice);
        return;
      }
      if (navigateToListByDefaultRef.current?.() !== false) {
        navigate("/invoices");
      }
      onSuccessRef.current?.(invoice);
    },
    onError: (error: unknown) => {
      onError?.(error);
    },
  });
} 


export function useShowInvoiceById(invoiceId: number | undefined) {
  return useQuery({
    queryKey: ["invoices", "show", invoiceId],
    queryFn: () =>
      invoiceId != null && invoiceId > 0
        ? fetchInvoiceShowBundle(invoiceId)
        : Promise.resolve(null),
    enabled: invoiceId != null && invoiceId > 0,
  });
}

export function useViewInvoiceById(invoiceId: number | undefined) {
  return useQuery({
    queryKey: ["invoices", "view", invoiceId],
    queryFn: ({ signal }) =>
      invoiceId != null && invoiceId > 0
        ? viewInvoiceById(invoiceId, { signal })
        : Promise.resolve(null),
    enabled: invoiceId != null && invoiceId > 0,
  });
}

export function useSendInvoiceById(
  invoiceId: number | undefined,
  onSuccess?: () => void,
  onError?: (error: unknown) => void,
) {
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (email?: SendInvoiceEmailPayload) => sendInvoiceById(invoiceId, email),
    onSuccess: () => {
      toast.success(formatMessage({ id: "invoices.form.sendSuccess" }));
      invalidateInvoiceDetailQueries(invoiceId);
      onSuccess?.();
    },
    onError: (error: unknown) => {
      const msg = getBackendErrorMessage(error);
      if (msg) toast.error(msg);
      onError?.(error);
    },
  });
}

export interface InvoiceDetailActionMutationOptions {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
  successMessageId?: string;
}

export function useInvoiceDetailAction(
  invoiceId: number | undefined,
  options?: InvoiceDetailActionMutationOptions,
) {
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (action: InvoiceDetailActionKeyValue) => {
      if (invoiceId == null || !Number.isFinite(invoiceId) || invoiceId <= 0) {
        return Promise.reject(new Error("Invalid invoice id"));
      }
      return performInvoiceDetailAction(invoiceId, action);
    },
    onSuccess: (_data, action) => {
      toast.success(
        formatMessage({
          id:
            options?.successMessageId ??
            getInvoiceActionSuccessMessageId(action),
        }),
      );
      invalidateInvoiceDetailQueries(invoiceId);
      options?.onSuccess?.();
    },
    onError: (error: unknown) => {
      const msg = getBackendErrorMessage(error);
      if (msg) toast.error(msg);
      options?.onError?.(error);
    },
  });
}

function extractNextNumberDigitsFromPayload(payload: unknown): string | null {
  if (payload == null) return null;
  if (typeof payload === "number" && Number.isFinite(payload)) {
    return String(Math.trunc(payload));
  }
  if (typeof payload === "string") {
    const digits = payload.replace(/\D/g, "");
    return digits.length > 0 ? digits : null;
  }
  if (typeof payload === "object") {
    const o = payload as Record<string, unknown>;
    for (const k of ["number", "next_number", "invoice_number", "value"]) {
      if (k in o) {
        const inner = extractNextNumberDigitsFromPayload(o[k]);
        if (inner != null) return inner;
      }
    }
  }
  return null;
}

/**
 * GET `.../member/next-number?module=invoice` — suggested next invoice number (digits only).
 * Same fetch/redirect pattern as {@link fetchNextJobNumber} in `jobs-service`.
 */
export async function fetchNextInvoiceNumber(): Promise<string> {
  const tenant = getAuthTenant();
  if (!tenant) {
    throw new Error("No tenant");
  }
  const token = getAuthToken();
  const urlObj = new URL(`${getApiBase()}/${tenant}/member/next-number`);
  urlObj.searchParams.set("module", "invoice");
  const url = urlObj.toString();
  const lang =
    localStorage.getItem("lang") ??
    document.documentElement?.getAttribute?.("lang") ??
    "ar";

  const res = await fetch(url, {
    method: "GET",
    redirect: "error",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "Accept-Language": lang,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!res.ok) {
    throw new Error(`next-number request failed (${res.status})`);
  }

  let data: unknown = await res.json();
  if (data && typeof data === "object" && "data" in data) {
    data = (data as { data: unknown }).data;
  }
  const digits = extractNextNumberDigitsFromPayload(data);
  if (digits == null || digits === "") {
    throw new Error("Invalid next-number response");
  }
  return digits;
}
