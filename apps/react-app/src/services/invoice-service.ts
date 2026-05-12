/**
 * Invoices list API — GET `…/member/invoices` with `page`, `search`, `date`, repeated `status`.
 */

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import { parseMemberPaginatedList } from "./member-list-parse";
import type { ServiceRequestsListResponse } from "./types";
import type { InvoiceListItem } from "@/modules/invoices/types";
import {
  USE_DUMMY_INVOICES,
  getDummyInvoiceById,
  getDummyInvoicesPage,
} from "@/modules/invoices/invoice-dummy-data";
import { resolveInvoiceStatus } from "@/modules/invoices/invoice-status";
import { formatServiceRequestClientDisplayName } from "./request-service";
import {
  clientBadgeStatus,
  parseClientCustomFieldViewRows,
} from "@/modules/clients/utils/clientListMapper";

const invoicesListUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/invoices`;

export interface GetInvoicesParams {
  page?: number;
  search?: string;
  date?: string;
  status?: number[];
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

function pickNumeric(raw: Record<string, unknown>, keys: string[]): number | null {
  for (const k of keys) {
    const v = raw[k];
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string" && v.trim() !== "") {
      const n = parseFloat(String(v).replace(/,/g, ""));
      if (!Number.isNaN(n)) return n;
    }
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

function buildPropertyLine(addr: unknown): string {
  if (addr == null || typeof addr !== "object") return "";
  const a = addr as Record<string, unknown>;
  const parts = [a.street, a.city, a.province]
    .map((x) => (x != null ? String(x).trim() : ""))
    .filter(Boolean);
  if (parts.length) return parts.join(", ");
  const short = a.short_address ?? a.shortAddress ?? a.location;
  return short != null ? String(short).trim() : "";
}

function stripLeadingHash(s: string): string {
  return s.replace(/^#+\s*/, "").trim();
}

function formatInvoiceNumberDisplay(
  o: Record<string, unknown>,
  id: number,
): string {
  const raw = pickString(o, [
    "number",
    "invoice_number",
    "invoiceNumber",
    "reference",
    "invoice_id",
  ]);
  const digits = raw != null ? stripLeadingHash(raw) : "";
  const d = digits || String(id);
  return d ? `#${d}` : `#${id}`;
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
    status: flat.status,
  });

  const clientRaw = flat.client;
  const client =
    clientRaw && typeof clientRaw === "object" && !Array.isArray(clientRaw)
      ? (clientRaw as Record<string, unknown>)
      : undefined;

  const clientName = formatServiceRequestClientDisplayName(
    client as Parameters<typeof formatServiceRequestClientDisplayName>[0],
  );

  const titleKeyRaw = client?.title_key;
  const title_key =
    typeof titleKeyRaw === "number" && Number.isFinite(titleKeyRaw)
      ? titleKeyRaw
      : Number(titleKeyRaw) || 0;
  const title_value =
    client?.title_value != null ? String(client.title_value) : "";
  const clientTitle =
    title_key !== 0 && title_value.trim() !== "" ? title_value : undefined;

  const clientStatusKey = Number(client?.status_key ?? 0) || 0;
  const clientStatusLabel = String(client?.status_value ?? "").trim() || "—";

  const clientId = Number(client?.id ?? flat.client_id) || undefined;

  const address =
    flat.address ??
    flat.property ??
    flat.service_address ??
    flat.billing_address;
  const propertyLine = buildPropertyLine(address);

  const companyName =
    pickString(flat, ["company_name", "companyName"]) ??
    (client?.company_name != null
      ? String(client.company_name).trim()
      : undefined);

  const createdAt =
    pickString(flat, ["created_at", "createdAt", "issued_at"]) ?? "";

  const totalAmount = pickNumeric(flat, [
    "total",
    "grand_total",
    "total_amount",
    "amount_due",
    "balance",
  ]);

  const dueDate =
    pickString(flat, ["due_date", "dueDate", "due_at"]) ?? null;

  const customFields = parseClientCustomFieldViewRows(flat.custom_fields);

  return {
    id,
    status: invStatus.status,
    statusKey: invStatus.statusKey,
    statusLabel: invStatus.statusLabel,
    clientName,
    clientTitle,
    clientId,
    companyName: companyName?.trim() || undefined,
    clientStatus: clientBadgeStatus(clientStatusKey, clientStatusLabel),
    clientStatusKey,
    clientStatusLabel,
    propertyLine,
    invoiceNumberDisplay: formatInvoiceNumberDisplay(flat, id),
    createdAt,
    totalAmount,
    dueDate,
    ...(customFields.length ? { customFields } : {}),
  };
}

/** Query string: repeated `status` like jobs / service-requests. */
function invoicesListQueryParams(params?: GetInvoicesParams): URLSearchParams {
  const sp = new URLSearchParams();
  const p = params ?? {};
  sp.set("page", String(p.page ?? 1));
  if (p.search) sp.set("search", p.search);
  if (p.date) sp.set("date", p.date);
  for (const s of p.status ?? []) {
    sp.append("status", String(s));
  }
  return sp;
}

async function fetchInvoicesPaginated(params?: GetInvoicesParams): Promise<{
  rows: unknown[];
  meta: ServiceRequestsListResponse["meta"];
}> {
  const listParams = { page: 1, ...params };
  const sp = invoicesListQueryParams(listParams);
  const { data: body } = await instance.get<unknown>(
    `${invoicesListUrl()}?${sp.toString()}`,
  );
  return parseMemberPaginatedList<unknown>(body, "invoices");
}

export async function getInvoices(params?: GetInvoicesParams): Promise<{
  data: InvoiceListItem[];
  meta: ServiceRequestsListResponse["meta"];
}> {
  if (USE_DUMMY_INVOICES) {
    return getDummyInvoicesPage(params);
  }
  const { rows, meta } = await fetchInvoicesPaginated(params);
  return {
    data: rows.map((row) => mapApiToInvoiceListItem(row)),
    meta,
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
  if (USE_DUMMY_INVOICES) {
    if (options?.signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }
    return getDummyInvoiceById(id);
  }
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
  } while (true);
  return null;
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
