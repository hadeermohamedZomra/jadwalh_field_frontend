/**
 * Quotes API — list/create/update quotes and quote templates.
 */

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { getAuthTenant, getAuthToken } from "@jadwalh-field/utils";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import instance, { getApiBase } from "../lib/axios-instance";
import {
  parseMemberPaginatedList,
  readMemberListStatsRaw,
} from "./member-list-parse";
import type { ServiceRequestsListResponse } from "./types";
import type {
  QuoteListItem,
  QuotesListMetrics,
  QuotesListOverviewStats,
} from "@/modules/quotes/types";
import type {
  QuoteTemplateDetail,
  QuoteTemplateListItem,
} from "@/modules/quotes/quote-template-types";
import { QUOTE_TEMPLATES_MAX_COUNT } from "@/modules/quotes/quote-template-types";
import {
  resolveQuoteStatus,
  QUOTE_RECORD_STATUS_KEY,
} from "@/modules/quotes/quote-status";
import {
  appendSendQuoteEmailToFormData,
  type SendQuoteEmailPayload,
} from "@/modules/quotes/send-quote-email";
import { formatServiceRequestClientDisplayName } from "./request-service";
import {
  clientBadgeStatus,
  parseClientCustomFieldViewRows,
} from "@/modules/clients/utils/clientListMapper";
import { parseQuoteClientViewVisibilityFromRaw } from "@/modules/quotes/quoteClientViewVisibility";
import { formatPropertyAddressCardLine } from "@/utils/propertyAddressSelect";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { parseInvoiceAmount } from "./invoice-service";
import { queryClient } from "@/lib/query-client";

export type {
  QuoteTemplateListItem,
  QuoteTemplateDetail,
  UpdateQuoteTemplatePayload,
} from "@/modules/quotes/quote-template-types";

export { QUOTE_TEMPLATES_MAX_COUNT } from "@/modules/quotes/quote-template-types";

const quotesListUrl = () => `${getApiBase()}/${getAuthTenant()}/member/quotes`;

const quoteTemplatesUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/quote-templates`;

const quoteTemplateItemUrl = (id: number | string) =>
  `${quoteTemplatesUrl()}/${encodeURIComponent(String(id))}`;

export interface GetQuotesParams {
  page?: number;
  limit?: number;
  search?: string;
  created_date?: string;
  created_date_start?: string;
  created_date_end?: string;
  status?: number[];
  salesperson?: number;
  client?: number;
  address?: number;
  job?: number;
}

function numQuoteStat(v: unknown): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const x = Number.parseInt(v, 10);
    return Number.isNaN(x) ? 0 : x;
  }
  return 0;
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

function normalizeQuoteListRow(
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

function formatQuoteAddressLine(addr: unknown): string {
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
      city: read("city") ?? "",
      province: read("province") ?? "",
      street: read("street") ?? "",
      short_address:
        read("short_address") ?? read("shortAddress") ?? read("location"),
      title: read("title") ?? "",
    }) || ""
  );
}

function resolveQuoteAddressLines(flat: Record<string, unknown>): string[] {
  const addresses = flat.addresses;
  if (Array.isArray(addresses) && addresses.length > 0) {
    const lines = addresses
      .map((row) => formatQuoteAddressLine(row))
      .filter(Boolean);
    if (lines.length > 0) return lines;
  }

  for (const key of ["property", "service_property"]) {
    const property = flat[key];
    if (
      property != null &&
      typeof property === "object" &&
      !Array.isArray(property)
    ) {
      const p = property as Record<string, unknown>;
      const nestedAddresses = p.addresses;
      if (Array.isArray(nestedAddresses) && nestedAddresses.length > 0) {
        const lines = nestedAddresses
          .map((row) => formatQuoteAddressLine(row))
          .filter(Boolean);
        if (lines.length > 0) return lines;
      }
      const nestedLine = formatQuoteAddressLine(
        p.address ?? p.service_address ?? p.billing_address ?? p,
      );
      if (nestedLine) return [nestedLine];
    }
  }

  const address = flat.address ?? flat.service_address ?? flat.billing_address;
  const single = formatQuoteAddressLine(address);
  return single ? [single] : [];
}

function resolveQuoteNestedClient(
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

function readQuoteClientField(
  client: Record<string, unknown> | undefined,
  flat: Record<string, unknown>,
  nestedKey: string,
  flatKeys: string[],
): unknown {
  if (client && nestedKey in client) return client[nestedKey];
  for (const fk of flatKeys) {
    if (fk in flat) return flat[fk];
  }
  return undefined;
}

function parseClientTitleKey(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return Math.trunc(raw);
  if (typeof raw === "string" && raw.trim() !== "") {
    const n = Number(raw);
    return Number.isFinite(n) ? Math.trunc(n) : 0;
  }
  return 0;
}

export function mapApiToQuoteListItem(
  raw: unknown,
  page?: number,
  index?: number,
): QuoteListItem {
  const flat = normalizeQuoteListRow(
    (typeof raw === "object" && raw != null ? raw : {}) as Record<
      string,
      unknown
    >,
  );
  const id = Number(flat.id ?? flat.quote_id) || 0;
  const uuid =
    flat.uuid != null && String(flat.uuid).trim() !== ""
      ? String(flat.uuid).trim()
      : page != null && index != null
        ? `quote-missing-${page}-${index}`
        : undefined;
  const quoteStatus = resolveQuoteStatus({
    status_key: flat.status_key,
    status_value: flat.status_value,
    status: flat.status_value,
  });

  const payment_schedule = flat.payment_schedule;

  const client = resolveQuoteNestedClient(flat);

  const clientNameFromFlat = pickString(flat, [
    "client_name",
    "clientName",
    "customer_name",
  ]);
  const clientFirstName = client?.first_name ?? "";
  const clientLastName = client?.last_name ?? "";

  const clientNameFromNested = client
    ? (
        formatServiceRequestClientDisplayName(
          client as Parameters<typeof formatServiceRequestClientDisplayName>[0],
        ) || pickString(client, ["name"])
      )?.trim()
    : undefined;

  const clientName = (clientNameFromNested ?? clientNameFromFlat ?? "").trim();

  const clientCompanyName = client?.company_name ?? undefined;
  const clientEmail = client?.email ?? "";

  const titleKeyRaw = readQuoteClientField(client, flat, "title_key", [
    "client_title_key",
    "title_key",
  ]);
  const title_key = parseClientTitleKey(titleKeyRaw);
  const titleValueRaw = readQuoteClientField(client, flat, "title_value", [
    "client_title_value",
    "title_value",
  ]);
  const title_value = titleValueRaw != null ? String(titleValueRaw).trim() : "";

  const titleEnglishRaw = readQuoteClientField(client, flat, "title_en", [
    "title_en",
  ]);
  const clientEnglishTitle = titleEnglishRaw != null ? String(titleEnglishRaw).trim() : "";


  const titleArabicRaw = readQuoteClientField(client, flat, "title_ar", [
    "title_ar",
  ]);
  const clientArabicTitle = titleArabicRaw != null ? String(titleArabicRaw).trim() : "";

  const clientTitle =
    title_key !== 0 && title_value !== "" ? title_value : undefined;

  const clientStatusKeyRaw = readQuoteClientField(client, flat, "status_key", [
    "client_status_key",
  ]);
  const clientStatusKey = parseClientTitleKey(clientStatusKeyRaw);
  const clientStatusLabel =
    String(
      readQuoteClientField(client, flat, "status_value", [
        "client_status_value",
      ]) ?? "",
    ).trim() || "—";

  const quoteTitleRaw = pickString(flat, [
    "title",
    "subject",
    "name",
    "quote_title",
    "quoteTitle",
  ]);
  const quoteNumberRaw = pickString(flat, [
    "number",
    "quote_number",
    "quoteNumber",
  ]);
  const quoteTitle = quoteTitleRaw ?? "";
  const quoteNumber = quoteNumberRaw ? `${quoteNumberRaw}` : undefined;

  const clientIdRaw = client?.id ?? flat.client_id ?? flat.customer_id;
  const clientIdNum = Number(clientIdRaw);
  const clientId =
    Number.isFinite(clientIdNum) && clientIdNum > 0 ? clientIdNum : undefined;

  const addressLines = resolveQuoteAddressLines(flat);
  const propertyLine = addressLines[0] ?? "";

  const createdDate =
    pickString(flat, [
      "created_date",
      "createdDate",
      "created_at",
      "createdAt",
    ]) ?? "";

  const totalAmount = pickString(flat, ["total", "total_amount", "amount", "grand_total"]) ?? null;
  
  const totalDisplay = pickString(flat, [
    "total_display",
    "totalDisplay",
    "formatted_total",
  ]);

  const subtotalAmount = parseInvoiceAmount(
    flat.subtotal ?? flat.subtotal_amount ?? flat.subTotal,
  );

  const discountAmount = parseInvoiceAmount(
    flat.total_discount ?? flat.discount_amount ?? flat.discount,
  );

  const vatAmount = parseInvoiceAmount(
    flat.total_tax ?? flat.vat_amount ?? flat.tax,
  );

  const depositAmount = parseInvoiceAmount(flat.deposit ?? flat.deposit_amount);
  const balanceRaw = flat.balance ?? flat.quote_balance;
  const balanceDisplay =
    typeof balanceRaw === "string" && balanceRaw.trim() !== ""
      ? balanceRaw.trim()
      : pickString(flat, ["balance_display", "balanceDisplay"]);
  const balanceAmount = parseInvoiceAmount(balanceRaw);

  const salesPersonRaw =
    flat.sales_person ?? flat.salesPerson ?? flat.salesperson;
  let salesPerson: string | undefined;
  let salesPersonId: number | undefined;
  if (
    salesPersonRaw != null &&
    typeof salesPersonRaw === "object" &&
    !Array.isArray(salesPersonRaw)
  ) {
    const sp = salesPersonRaw as Record<string, unknown>;
    const first = String(sp.first_name ?? sp.firstName ?? "").trim();
    const last = String(sp.last_name ?? sp.lastName ?? "").trim();
    salesPerson = [first, last].filter(Boolean).join(" ") || undefined;
    const spId = Number(sp.id ?? sp.user_id);
    if (Number.isFinite(spId) && spId > 0) salesPersonId = spId;
  } else {
    salesPerson = pickString(flat, ["sales_person_name", "salesperson_name"]);
    const spId = Number(flat.salesperson_id ?? flat.sales_person_id);
    if (Number.isFinite(spId) && spId > 0) salesPersonId = spId;
  }

  const customFields = parseClientCustomFieldViewRows(flat.custom_fields);

  const clientView = parseQuoteClientViewVisibilityFromRaw(flat.client_view);

  const requestChangeAt = pickString(flat, [
    "request_change_at",
    "requestChangeAt",
  ]);
  const requestDetails = pickString(flat, [
    "request_details",
    "requestDetails",
  ]);

  const isDepositRequired =
    flat.is_deposit_required === true ||
    flat.is_deposit_required === "true" ||
    flat.is_deposit_required === 1;
  const paymentSchedule =
    flat.payment_schedule_mode != null
      ? {
          mode: String(flat.payment_schedule_mode ?? ""),
          value_type: String(flat.payment_schedule_value_type ?? ""),
          value: Number(flat.payment_schedule_value) || 0,
          monetary_value: Number(flat.monetary_value) || 0,
          description:
            flat.payment_schedule_description != null
              ? String(flat.payment_schedule_description)
              : null,
          is_deposit_required: isDepositRequired,
          rows: Array.isArray(flat.payment_schedule_rows)
            ? (
                flat.payment_schedule_rows as Array<Record<string, unknown>>
              ).map((row: Record<string, unknown>) => ({
                description:
                  row.description != null ? String(row.description) : null,
                value: Number(row.value) || 0,
                monetary_value: Number(row.monetary_value) || 0,
              }))
            : [],
        }
      : undefined;

  return {
    id,
    ...(uuid ? { uuid } : {}),
    status: quoteStatus.status,
    statusKey: quoteStatus.statusKey,
    statusLabel: quoteStatus.statusLabel,
    ...(quoteTitle ? { quoteTitle } : {}),
    ...(quoteNumber ? { quoteNumber } : {}),
    ...(clientCompanyName != null ? { clientCompanyName } : undefined),
    clientName,
    clientTitle,
    ...(clientArabicTitle ? { clientArabicTitle } : {}),
    ...(clientEnglishTitle ? { clientEnglishTitle } : {}),
    ...(clientFirstName ? { clientFirstName } : {}),
    ...(clientLastName ? { clientLastName } : {}),
    ...(payment_schedule ? { payment_schedule: payment_schedule } : {}),
    clientTitleKey: title_key,
    clientId,
    sentDate: flat.sent_at != null ? String(flat.sent_at) : null,
    clientStatus: clientBadgeStatus(clientStatusKey, clientStatusLabel),
    clientStatusKey,
    clientStatusLabel,
    propertyLine,
    ...(addressLines.length > 0 ? { addressLines } : {}),
    createdAt: createdDate,
    ...(createdDate ? { createdDate } : {}),
    totalAmount: totalAmount,
    ...(totalDisplay ? { totalDisplay } : {}),
    ...(subtotalAmount != null ? { subtotalAmount } : {}),
    ...(discountAmount != null ? { discountAmount } : {}),
    ...(vatAmount != null ? { vatAmount } : {}),
    ...(depositAmount != null ? { depositAmount } : {}),
    ...(balanceAmount != null ? { balanceAmount } : {}),
    ...(balanceDisplay ? { balanceDisplay } : {}),
    ...(clientEmail ? { clientEmail } : {}),
    ...(salesPerson ? { salesPerson } : {}),
    ...(salesPersonId != null ? { salesPersonId } : {}),
    ...(customFields.length ? { customFields } : {}),
    ...(paymentSchedule ? { payment_schedule: paymentSchedule } : {}),
    ...(clientView ? { clientView } : {}),
    ...(requestChangeAt ? { requestChangeAt } : {}),
    ...(requestDetails ? { requestDetails } : {}),
  };
}

function extractQuotesListStats(
  body: unknown,
): QuotesListOverviewStats | undefined {
  const raw = readMemberListStatsRaw(body);
  if (!raw) return undefined;

  const pick = (...keys: (string | number)[]): number => {
    for (const key of keys) {
      const v = raw[String(key)];
      if (v != null) return numQuoteStat(v);
    }
    return 0;
  };

  return {
    draft: pick("draft", "draft_count", QUOTE_RECORD_STATUS_KEY.Draft, "مسودة"),
    awaiting_response: pick(
      "awaiting_response",
      "awaitingResponse",
      "sent_awaiting",
      "awaiting",
      "sent",
      "sent_total",
      QUOTE_RECORD_STATUS_KEY.AwaitingResponse,
      "بانتظار الرد",
    ),
    changes_requested: pick(
      "changes_requested",
      "changesRequested",
      QUOTE_RECORD_STATUS_KEY.ChangesRequested,
      "التغييرات المطلوبة",
    ),
    approved: pick(
      "approved",
      "approved_count",
      QUOTE_RECORD_STATUS_KEY.Approved,
      "Approved",
    ),
    converted: pick(
      "converted",
      "converted_count",
      QUOTE_RECORD_STATUS_KEY.Converted,
      "تم التحويل",
    ),
    archived: pick(
      "archived",
      "archived_count",
      QUOTE_RECORD_STATUS_KEY.Archived,
      "مؤرشف",
    ),
  };
}

function extractQuotesListMetrics(
  body: unknown,
): QuotesListMetrics | undefined {
  if (body == null || typeof body !== "object") return undefined;
  const o = body as Record<string, unknown>;
  const raw = (
    o.metrics && typeof o.metrics === "object" && !Array.isArray(o.metrics)
      ? o.metrics
      : o.data &&
        typeof o.data === "object" &&
        !Array.isArray(o.data) &&
        (o.data as Record<string, unknown>).metrics
  ) as Record<string, unknown> | undefined;

  if (!raw || typeof raw !== "object") return undefined;

  const pickMetric = (...keys: string[]): string | undefined => {
    for (const k of keys) {
      const v = raw[k];
      if (v != null && String(v).trim() !== "") return String(v).trim();
    }
    return undefined;
  };

  return {
    conversion_rate: pickMetric("conversion_rate", "conversionRate"),
    conversion_rate_delta: pickMetric(
      "conversion_rate_delta",
      "conversionRateDelta",
    ),
    sent: pickMetric("sent", "sent_total", "sentTotal"),
    sent_delta: pickMetric("sent_delta", "sentDelta"),
    converted: pickMetric("converted", "converted_total", "convertedTotal"),
    converted_delta: pickMetric("converted_delta", "convertedDelta"),
  };
}

function quotesListQueryParams(params?: GetQuotesParams): URLSearchParams {
  const sp = new URLSearchParams();
  const p = params ?? {};
  sp.set("page", String(p.page ?? 1));
  sp.set("limit", String(p.limit ?? 6));
  if (p.search) sp.set("search", p.search);
  if (p.created_date) sp.set("created_date", p.created_date);
  if (p.created_date_start) sp.set("created_date_start", p.created_date_start);
  if (p.created_date_end) sp.set("created_date_end", p.created_date_end);
  for (const statusId of p.status ?? []) {
    if (Number.isFinite(statusId)) sp.append("status", String(statusId));
  }
  if (p.salesperson != null && Number.isFinite(p.salesperson)) {
    sp.set("salesperson", String(p.salesperson));
  }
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

async function fetchQuotesPaginated(params?: GetQuotesParams): Promise<{
  rows: unknown[];
  meta: ServiceRequestsListResponse["meta"];
  stats?: QuotesListOverviewStats;
  metrics?: QuotesListMetrics;
}> {
  const listParams = { page: 1, ...params };
  const sp = quotesListQueryParams(listParams);
  const { data: body } = await instance.get<unknown>(
    `${quotesListUrl()}?${sp.toString()}`,
  );
  const parsed = parseMemberPaginatedList<unknown>(body, "quotes");
  const stats = extractQuotesListStats(body);
  const metrics = extractQuotesListMetrics(body);
  return { ...parsed, stats, metrics };
}

async function getQuotes(params?: GetQuotesParams): Promise<{
  data: QuoteListItem[];
  meta: ServiceRequestsListResponse["meta"];
  stats?: QuotesListOverviewStats;
  metrics?: QuotesListMetrics;
}> {
  const { rows, meta, stats, metrics } = await fetchQuotesPaginated(params);
  const page = params?.page ?? meta?.current_page ?? 1;
  return {
    data: rows.map((row, index) =>
      mapApiToQuoteListItem(row, page, index),
    ),
    meta: {
      ...meta,
      current_page: page,
    },
    stats,
    metrics,
  };
}

export function useInfiniteQuotes(
  params: Omit<GetQuotesParams, "page"> | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false;
  return useInfiniteQuery({
    queryKey: ["quotes", "infinite", params],
    queryFn: ({ pageParam }) =>
      getQuotes({
        ...params,
        page: pageParam as number,
      }),
    enabled: enabled && params != null,
    initialPageParam: 1,
    getNextPageParam: (lastPage, _allPages, lastPageParam) => {
      const page = lastPageParam as number
      if (!lastPage.data.length) return undefined
      const meta = lastPage.meta
      const last = Number(meta?.last_page) || 0
      const total = Number(meta?.total) || 0
      const limit = Number(meta?.limit) || 15
      const effectiveLastPage =
        last > 0
          ? last
          : total > 0 && limit > 0
            ? Math.ceil(total / limit)
            : page
      if (page >= effectiveLastPage) return undefined
      return page + 1
    },
  });
}

export async function deleteQuote(quoteId: number): Promise<void> {
  await instance.delete(
    `${quotesListUrl()}/${encodeURIComponent(String(quoteId))}`,
    {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    },
  );
}

export async function sendQuoteById(
  quoteId: number,
  email?: SendQuoteEmailPayload,
): Promise<void> {
  const body = email
    ? (() => {
        const fd = new FormData();
        appendSendQuoteEmailToFormData(fd, email);
        return fd;
      })()
    : {};
  await instance.post(
    `${quotesListUrl()}/${encodeURIComponent(String(quoteId))}/send`,
    body,
    {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    },
  );
}

export function useDeleteQuoteMutation() {
  return useMutation({
    mutationFn: deleteQuote,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["quotes"] });
    },
  });
}

export function useSendQuoteMutation() {
  return useMutation({
    mutationFn: ({
      quoteId,
      email,
    }: {
      quoteId: number;
      email?: SendQuoteEmailPayload;
    }) => sendQuoteById(quoteId, email),
    onSuccess: (_data, quoteId) => {
      void queryClient.invalidateQueries({
        queryKey: ["quotes", "view", quoteId],
      });
    },
  });
}

export function useSendQuoteEmailMutation(
  quoteId: number | undefined,
  onSuccess?: () => void,
) {
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (email?: SendQuoteEmailPayload) =>
      sendQuoteById(quoteId!, email),
    onSuccess: () => {
      toast.success(formatMessage({ id: "quotes.form.sendSuccess" }));
      void queryClient.invalidateQueries({
        queryKey: ["quotes", "view", quoteId],
      });
      onSuccess?.();
    },
    onError: (error: unknown) => {
      const msg = getBackendErrorMessage(error);
      if (msg) toast.error(msg);
    },
  });
}

export async function changeQuoteStatus(
  quoteId: number,
  statusKey: number,
): Promise<void> {
  await instance.patch(
    `${quotesListUrl()}/${encodeURIComponent(String(quoteId))}/action`,
    { action: statusKey },
    {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    },
  );
}

export function useChangeQuoteStatusMutation() {
  return useMutation({
    mutationFn: ({
      quoteId,
      statusKey,
    }: {
      quoteId: number;
      statusKey: number;
    }) => changeQuoteStatus(quoteId, statusKey),
    onSuccess: (_data, { quoteId }) => {
      void queryClient.invalidateQueries({ queryKey: ["quotes"] });
      void queryClient.invalidateQueries({
        queryKey: ["quotes", "show", quoteId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["quotes", "view", quoteId],
      });
    },
  });
}

/** POST `…/member/quotes/:id/signature` — multipart PNG upload. */
export async function collectQuoteSignature(
  quoteId: number,
  signatureFile: File,
): Promise<void> {
  const formData = new FormData();
  formData.append("signature", signatureFile, signatureFile.name);
  await instance.post(
    `${quotesListUrl()}/${encodeURIComponent(String(quoteId))}/signature`,
    formData,
    {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    },
  );
}

export function useCollectQuoteSignatureMutation() {
  return useMutation({
    mutationFn: ({
      quoteId,
      signatureFile,
    }: {
      quoteId: number;
      signatureFile: File;
    }) => collectQuoteSignature(quoteId, signatureFile),
    onSuccess: (_data, { quoteId }) => {
      void queryClient.invalidateQueries({ queryKey: ["quotes"] });
      void queryClient.invalidateQueries({
        queryKey: ["quotes", "show", quoteId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["quotes", "view", quoteId],
      });
    },
  });
}

function unwrapCreatedQuoteId(body: unknown): number {
  if (body == null || typeof body !== "object") return 0;
  const o = body as Record<string, unknown>;
  const direct = Number(o.quote_id ?? o.id);
  if (Number.isFinite(direct) && direct > 0) return Math.trunc(direct);
  const data = o.data;
  if (data != null && typeof data === "object" && !Array.isArray(data)) {
    const d = data as Record<string, unknown>;
    const nested = Number(d.quote_id ?? d.id);
    if (Number.isFinite(nested) && nested > 0) return Math.trunc(nested);
  }
  return 0;
}

/** Edit uses URL id; create uses `quote_id` / `id` from the save response. */
export function resolveQuoteIdAfterSave(
  saved: QuoteCreatedRecord,
  urlQuoteId?: number,
): number | null {
  if (urlQuoteId != null && Number.isFinite(urlQuoteId) && urlQuoteId > 0) {
    return Math.trunc(urlQuoteId);
  }
  return saved.id > 0 ? Math.trunc(saved.id) : null;
}

export interface QuoteCreatedRecord {
  id: number;
}

/** POST `…/member/quotes` — multipart create. */
export async function createQuote(
  formData: FormData,
): Promise<QuoteCreatedRecord> {
  const { data: body } = await instance.post<unknown>(
    quotesListUrl(),
    formData,
    {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    },
  );
  const id = unwrapCreatedQuoteId(body);
  return { id };
}

export function useCreateQuoteMutation() {
  return useMutation({
    mutationFn: createQuote,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["quotes"] });
    },
  });
}

export interface QuoteShowBundle {
  raw: Record<string, unknown>;
}

function unwrapQuoteShowBody(body: unknown): Record<string, unknown> {
  let payload = body;

  for (let depth = 0; depth < 3; depth += 1) {
    if (
      payload == null ||
      typeof payload !== "object" ||
      Array.isArray(payload)
    ) {
      break;
    }
    const record = payload as Record<string, unknown>;
    if (
      record.quote != null &&
      typeof record.quote === "object" &&
      !Array.isArray(record.quote)
    ) {
      payload = record.quote;
      continue;
    }
    if (
      record.data != null &&
      typeof record.data === "object" &&
      !Array.isArray(record.data)
    ) {
      payload = record.data;
      continue;
    }
    break;
  }

  if (
    payload != null &&
    typeof payload === "object" &&
    !Array.isArray(payload)
  ) {
    return payload as Record<string, unknown>;
  }

  return {};
}

/** Edit form hydrate — GET `…/member/quotes/:id`. */
export async function fetchQuoteShowBundle(
  quoteId: number,
): Promise<QuoteShowBundle> {
  const { data: body } = await instance.get<unknown>(
    `${quotesListUrl()}/${encodeURIComponent(String(quoteId))}`,
    {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    },
  );
  return { raw: unwrapQuoteShowBody(body) };
}

/** Alias for edit/show hydrate — GET `…/member/quotes/:id`. */
export async function showQuoteById(quoteId: number): Promise<QuoteShowBundle> {
  return fetchQuoteShowBundle(quoteId);
}

/** Detail display — GET `…/member/quotes/view/:id`. */
export async function viewQuoteById(
  quoteId: number,
  options?: { signal?: AbortSignal },
): Promise<Record<string, unknown>> {
  const { data: body } = await instance.get<unknown>(
    `${quotesListUrl()}/view/${encodeURIComponent(String(quoteId))}`,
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
  return (payload as Record<string, unknown>) ?? {};
}

export class QuotePdfError extends Error {
  status: number;

  constructor(status: number, message?: string) {
    super(message ?? `PDF fetch failed (${status})`);
    this.name = "QuotePdfError";
    this.status = status;
  }
}

export async function fetchQuotePdfAsBlob(
  quoteId: number,
  language?: string,
  signal?: AbortSignal,
): Promise<Blob> {
  const params = new URLSearchParams();
  if (language) params.set("lang", language);
  params.set("_", String(Date.now()));
  const url = `${quotesListUrl()}/${encodeURIComponent(String(quoteId))}/pdf?${params.toString()}`;
  const res = await fetch(url, {
    method: "GET",
    signal,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${getAuthToken()}`,
      "Accept-Language": language ?? "",
      Accept: "application/pdf",
      "Cache-Control": "no-cache",
      Pragma: "no-cache",
    },
  });
  if (!res.ok) {
    let message: string | undefined;
    const contentType = res.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      try {
        const body = (await res.json()) as { message?: string };
        message = body.message;
      } catch {
        // ignore malformed JSON error bodies
      }
    }
    throw new QuotePdfError(res.status, message);
  }
  return res.blob();
}

export function useViewQuoteById(quoteId: number | undefined) {
  return useQuery({
    queryKey: ["quotes", "view", quoteId],

    queryFn: ({ signal }) =>
      quoteId != null && quoteId > 0
        ? viewQuoteById(quoteId, { signal })
        : Promise.resolve(null),
    enabled: quoteId != null && quoteId > 0,
  });
}

export function useQuoteShow(quoteId: number | undefined) {
  const enabled = quoteId != null && Number.isFinite(quoteId) && quoteId > 0;
  return useQuery({
    queryKey: ["quotes", "show", quoteId],
    queryFn: () => fetchQuoteShowBundle(quoteId as number),
    enabled,
  });
}

/** PUT `…/member/quotes/:id` — multipart update. */
export async function updateQuote(
  quoteId: number,
  formData: FormData,
): Promise<QuoteCreatedRecord> {
  const { data: body } = await instance.put<unknown>(
    `${quotesListUrl()}/${encodeURIComponent(String(quoteId))}`,
    formData,
    {
      headers: { Authorization: `Bearer ${getAuthToken()}` },
    },
  );
  const id = unwrapCreatedQuoteId(body);
  return { id: id > 0 ? id : quoteId };
}

export function useUpdateQuoteMutation() {
  return useMutation({
    mutationFn: ({
      quoteId,
      formData,
    }: {
      quoteId: number;
      formData: FormData;
    }) => updateQuote(quoteId, formData),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["quotes"] });
      void queryClient.invalidateQueries({
        queryKey: ["quotes", "show", variables.quoteId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["quotes", "view", variables.quoteId],
      });
    },
  });
}

// --- Quote templates (GET/POST/PUT/DELETE `…/member/quote-templates`) ---

function mapApiToQuoteTemplateListItem(raw: unknown): QuoteTemplateListItem {
  const flat = normalizeQuoteListRow(
    (typeof raw === "object" && raw != null ? raw : {}) as Record<
      string,
      unknown
    >,
  );

  const id = Number(flat.id ?? flat.template_id) || 0;
  const templateNumber =
    Number(flat.template_number ?? flat.templateNumber ?? flat.number) || id;
  const name =
    pickString(flat, ["name", "title", "template_name", "templateName"]) ?? '';
  const updatedAt =
    pickString(flat, [
      "updated_at",
      "updatedAt",
      "last_changed_at",
      "lastChangedAt",
    ]) ?? "";

  return { id, name, templateNumber, updatedAt };
}

function mapApiToQuoteTemplateDetail(raw: unknown): QuoteTemplateDetail {
  const flat = normalizeQuoteListRow(
    (typeof raw === "object" && raw != null ? raw : {}) as Record<
      string,
      unknown
    >,
  );
  const list = mapApiToQuoteTemplateListItem(raw);

  return {
    ...list,
    quoteTitle:
      pickString(flat, ["quote_title", "quoteTitle", "subject"]) ?? "",
    clientMessage: pickString(flat, ["client_message", "clientMessage"]) ?? "",
    contractDisclaimer:
      pickString(flat, ["contract_disclaimer", "contractDisclaimer"]) ?? "",
    raw: flat,
  };
}

function defaultQuoteTemplatesListMeta(
  total: number,
): ServiceRequestsListResponse["meta"] {
  return {
    current_page: 1,
    last_page: 1,
    limit: QUOTE_TEMPLATES_MAX_COUNT,
    total,
  };
}

function parseQuoteTemplatesList(body: unknown): {
  rows: unknown[];
  meta: ServiceRequestsListResponse["meta"];
} {
  if (body == null) {
    return { rows: [], meta: defaultQuoteTemplatesListMeta(0) };
  }

  if (Array.isArray(body)) {
    const rows = body;
    return { rows, meta: defaultQuoteTemplatesListMeta(rows.length) };
  }

  if (typeof body !== "object") {
    return { rows: [], meta: defaultQuoteTemplatesListMeta(0) };
  }

  const o = body as Record<string, unknown>;

  for (const key of ["quote_templates", "templates", "data"]) {
    const named = o[key];
    if (Array.isArray(named)) {
      const rows = named;
      const metaRaw =
        o.meta && typeof o.meta === "object"
          ? (o.meta as Record<string, unknown>)
          : undefined;
      return {
        rows,
        meta: metaRaw
          ? {
              current_page: Number(metaRaw.current_page) || 1,
              last_page: Number(metaRaw.last_page) || 1,
              limit: Number(metaRaw.limit) || QUOTE_TEMPLATES_MAX_COUNT,
              total: Number(metaRaw.total) || rows.length,
            }
          : defaultQuoteTemplatesListMeta(rows.length),
      };
    }
  }

  const nested = o.data;
  if (nested != null && typeof nested === "object" && !Array.isArray(nested)) {
    return parseQuoteTemplatesList(nested);
  }

  return { rows: [], meta: defaultQuoteTemplatesListMeta(0) };
}

function extractQuoteTemplateRecord(body: unknown): unknown {
  if (body == null || typeof body !== "object") return body;
  const o = body as Record<string, unknown>;
  if (o.data != null && typeof o.data === "object" && !Array.isArray(o.data)) {
    return o.data;
  }
  if (o.quote_template != null) return o.quote_template;
  if (o.template != null) return o.template;
  return body;
}

async function getQuoteTemplates(): Promise<{
  data: QuoteTemplateListItem[];
  meta: ServiceRequestsListResponse["meta"];
}> {
  const { data: body } = await instance.get<unknown>(quoteTemplatesUrl());
  const { rows, meta } = parseQuoteTemplatesList(body);
  return {
    data: rows.map((row) => mapApiToQuoteTemplateListItem(row)),
    meta,
  };
}

async function getQuoteTemplateById(
  templateId: number,
): Promise<QuoteTemplateDetail> {
  const { data: body } = await instance.get<unknown>(
    quoteTemplateItemUrl(templateId),
  );
  return mapApiToQuoteTemplateDetail(extractQuoteTemplateRecord(body));
}

async function createQuoteTemplate(): Promise<QuoteTemplateDetail> {
  const { data: body } = await instance.post<unknown>(
    quoteTemplatesUrl(),
    {},
    { headers: { Authorization: `Bearer ${getAuthToken()}` } },
  );
  return mapApiToQuoteTemplateDetail(extractQuoteTemplateRecord(body));
}

async function updateQuoteTemplate(
  templateId: number,
  formData: FormData,
): Promise<QuoteTemplateDetail> {
  const { data: body } = await instance.put<unknown>(
    quoteTemplateItemUrl(templateId),
    formData,
    { headers: { Authorization: `Bearer ${getAuthToken()}` } },
  );
  return mapApiToQuoteTemplateDetail(extractQuoteTemplateRecord(body));
}

async function deleteQuoteTemplate(templateId: number): Promise<void> {
  await instance.delete(quoteTemplateItemUrl(templateId), {
    headers: { Authorization: `Bearer ${getAuthToken()}` },
  });
}

export function useQuoteTemplates(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["quote-templates"],
    queryFn: getQuoteTemplates,
    enabled: options?.enabled ?? true,
  });
}

export function useQuoteTemplate(templateId: number | undefined) {
  return useQuery({
    queryKey: ["quote-templates", templateId],
    queryFn: () => getQuoteTemplateById(templateId as number),
    enabled:
      templateId != null && Number.isFinite(templateId) && templateId > 0,
  });
}

export function useCreateQuoteTemplateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createQuoteTemplate,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["quote-templates"] });
    },
  });
}

export function useUpdateQuoteTemplateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      templateId,
      formData,
    }: {
      templateId: number;
      formData: FormData;
    }) => updateQuoteTemplate(templateId, formData),
    onSuccess: (_data, { templateId }) => {
      void qc.invalidateQueries({ queryKey: ["quote-templates"] });
      void qc.invalidateQueries({ queryKey: ["quote-templates", templateId] });
    },
  });
}

export function useDeleteQuoteTemplateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteQuoteTemplate,
    onSuccess: (_data, templateId) => {
      void qc.cancelQueries({ queryKey: ["quote-templates", templateId] });
      qc.removeQueries({ queryKey: ["quote-templates", templateId] });
      void qc.invalidateQueries({ queryKey: ["quote-templates"], exact: true });
    },
  });
}

function extractNextQuoteNumberDigitsFromPayload(
  payload: unknown,
): string | null {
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
    for (const k of ["number", "next_number", "quote_number", "value"]) {
      if (k in o) {
        const inner = extractNextQuoteNumberDigitsFromPayload(o[k]);
        if (inner != null) return inner;
      }
    }
  }
  return null;
}

/**
 * GET `.../member/next-number?module=quote` — suggested next quote number (digits only).
 * Same fetch/redirect pattern as {@link fetchNextJobNumber} in `jobs-service`.
 */
export async function fetchNextQuoteNumber(): Promise<string> {
  const tenant = getAuthTenant();
  if (!tenant) {
    throw new Error("No tenant");
  }
  const token = getAuthToken();
  const urlObj = new URL(`${getApiBase()}/${tenant}/member/next-number`);
  urlObj.searchParams.set("module", "quote");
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
  const digits = extractNextQuoteNumberDigitsFromPayload(data);
  if (digits == null || digits === "") {
    throw new Error("Invalid next-number response");
  }
  return digits;
}
