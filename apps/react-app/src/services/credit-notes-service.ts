import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import { parseMemberPaginatedList } from "./member-list-parse";
import type {
  CreditNoteListItem,
  CreditNotesListMeta,
} from "@/modules/credit-notes/types";
const creditNotesListUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/credit-notes`;

export interface GetCreditNotesParams {
  page?: number;
  limit?: number;
  search?: string;
  client?: number;
  issue_date?: string;
  issue_date_start?: string;
  issue_date_end?: string;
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

function parseAmount(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const cleaned = v.trim().replace(/[^\d.,-]/g, "").replace(/,/g, "");
    if (cleaned === "") return null;
    const n = parseFloat(cleaned);
    return Number.isNaN(n) ? null : n;
  }
  return null;
}

function normalizeRow(raw: Record<string, unknown>): Record<string, unknown> {
  const attrs = raw.attributes;
  if (attrs && typeof attrs === "object" && !Array.isArray(attrs)) {
    const rest = { ...raw };
    delete rest.attributes;
    return { ...rest, ...(attrs as object) };
  }
  return raw;
}

function formatNumberDisplay(
  o: Record<string, unknown>,
  id: number,
): string {
  for (const key of [
    "credit_note_number",
    "number",
    "reference",
    "credit_note_id",
  ]) {
    const v = o[key];
    if (v == null) continue;
    if (typeof v === "number" && Number.isFinite(v)) {
      const n = Math.trunc(v);
      return `#${n > 0 ? n : id}`;
    }
    const digits = String(v).trim().replace(/^#+\s*/, "");
    if (digits) return `#${digits}`;
  }
  return `#${id}`;
}

function formatInvoiceNumber(
  o: Record<string, unknown>,
): string {
  for (const key of [
    "invoice_number",
    "invoiceNumber",
    "invoice_number_display",
  ]) {
    const v = o[key];
    if (v == null) continue;
    if (typeof v === "number" && Number.isFinite(v)) {
      return `#${Math.trunc(v)}`;
    }
    const digits = String(v).trim().replace(/^#+\s*/, "");
    if (digits) return `#${digits}`;
  }
  return "";
}

function resolveClientName(
  flat: Record<string, unknown>,
): { clientName: string; clientTitle?: string; clientTitleKey?: number; clientFirstName?: string; clientLastName?: string } {
  const client = flat.client ?? flat.customer;
  const isObj =
    client != null && typeof client === "object" && !Array.isArray(client);
  const c = isObj ? (client as Record<string, unknown>) : {};

  const firstName = pickString(c, ["first_name", "firstName"]) ?? "";
  const lastName = pickString(c, ["last_name", "lastName"]) ?? "";
  const titleValue = pickString(c, ["title_en", "title_value"]) ?? "";

  const nameFromFlat =
    pickString(flat, ["client_name", "clientName", "customer_name"]) ?? "";

  const fullName = [firstName, lastName].filter(Boolean).join(" ") || nameFromFlat;
  const clientTitle =
    titleValue && titleValue !== "" ? titleValue : undefined;
  const clientTitleKey = pickString(c, ["title_key"]) ?? undefined;

  return {
    clientName: fullName,
    ...(clientTitle ? { clientTitle } : {}),
    ...(clientTitleKey ? { clientTitleKey: Number(clientTitleKey) } : {}),
    ...(firstName ? { clientFirstName: firstName } : {}),
    ...(lastName ? { clientLastName: lastName } : {}),
  };
}

function mapApiToCreditNoteListItem(raw: unknown): CreditNoteListItem {
  const flat = normalizeRow(
    (typeof raw === "object" && raw != null ? raw : {}) as Record<
      string,
      unknown
    >,
  );

  const id = Number(flat.id ?? flat.credit_note_id) || 0;
  const creditNoteNumber = formatNumberDisplay(flat, id);
  const issueDate =
    pickString(flat, [
      "issue_date",
      "issueDate",
      "issued_date",
      "created_at",
    ]) ?? null;

  const invoice = flat.invoice;
  const invoiceIsObj =
    invoice != null && typeof invoice === "object" && !Array.isArray(invoice);
  const invObj = invoiceIsObj ? (invoice as Record<string, unknown>) : {};
  const invoiceId =
    Number(flat.invoice_id ?? flat.invoiceId ?? invObj.id) || null;
  const invoiceNumber =
    formatInvoiceNumber(flat) || pickString(invObj, ["number"]) || "";

  const client = flat.client ?? flat.customer;
  const clientIsObj =
    client != null && typeof client === "object" && !Array.isArray(client);
  const clientObj = clientIsObj ? (client as Record<string, unknown>) : {};
  const clientIdRaw =
    flat.client_id ?? flat.customer_id ?? flat.clientId ?? clientObj.id;
  const clientIdNum = Number(clientIdRaw);
  const clientId =
    Number.isFinite(clientIdNum) && clientIdNum > 0 ? clientIdNum : null;

  const { clientName, clientTitle, clientTitleKey, clientFirstName, clientLastName } =
    resolveClientName(flat);

  const amountRaw =
    flat.amount ?? flat.total_amount ?? flat.credit_note_amount ?? flat.total;
  const amount = parseAmount(amountRaw);
  const amountDisplay =
    typeof amountRaw === "string" && amountRaw.trim() !== ""
      ? amountRaw.trim()
      : undefined;
  const currency = pickString(flat, ["currency", "currency_code"]);

  return {
    id,
    creditNoteNumber,
    issueDate,
    invoiceId,
    invoiceNumber,
    clientId,
    clientName,
    clientTitleKey: clientTitleKey ?? undefined,
    ...(clientTitle ? { clientTitle } : {}),
    ...(clientFirstName ? { clientFirstName } : {}),
    ...(clientLastName ? { clientLastName } : {}),
    amount,
    ...(amountDisplay ? { amountDisplay } : {}),
    ...(currency ? { currency } : {}),
  };
}

function creditNotesListQueryParams(
  params?: GetCreditNotesParams,
): URLSearchParams {
  const sp = new URLSearchParams();
  const p = params ?? {};
  sp.set("page", String(p.page ?? 1));
  sp.set("limit", String(p.limit ?? 20));
  if (p.search) sp.set("search", p.search);
  if (p.client != null && Number.isFinite(p.client)) {
    sp.set("client", String(p.client));
  }
  if (p.issue_date) sp.set("issue_date", p.issue_date);
  if (p.issue_date_start) sp.set("issue_date_start", p.issue_date_start);
  if (p.issue_date_end) sp.set("issue_date_end", p.issue_date_end);
  return sp;
}

export async function getCreditNotes(params?: GetCreditNotesParams): Promise<{
  data: CreditNoteListItem[];
  meta: CreditNotesListMeta;
}> {
  const page = params?.page ?? 1;
  const sp = creditNotesListQueryParams(params);
  const { data: body } = await instance.get<unknown>(
    `${creditNotesListUrl()}?${sp.toString()}`,
  );
  const parsed = parseMemberPaginatedList<unknown>(body, "credit_notes");
  return {
    data: parsed.rows.map((row) => mapApiToCreditNoteListItem(row)),
    meta: {
      current_page: page,
      last_page: parsed.meta.last_page,
      limit: parsed.meta.limit,
      total: parsed.meta.total,
    },
  };
}

export function useCreditNotesList(
  params: Omit<GetCreditNotesParams, "page"> & { page: number },
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false;
  return useQuery({
    queryKey: ["credit-notes", "list", params],
    queryFn: () => getCreditNotes(params),
    enabled,
  });
}

export function useInfiniteCreditNotes(
  params: Omit<GetCreditNotesParams, "page"> | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false;
  return useInfiniteQuery({
    queryKey: ["credit-notes", "infinite", params],
    queryFn: ({ pageParam }) =>
      getCreditNotes({
        ...params,
        page: pageParam as number,
      }),
    enabled: enabled && params != null,
    initialPageParam: 1,
    getNextPageParam: (lastPage, _allPages, lastPageParam) => {
      const page = lastPageParam as number;
      if (!lastPage.data.length) return undefined;
      const meta = lastPage.meta;
      const last = Number(meta?.last_page) || 0;
      const total = Number(meta?.total) || 0;
      const limit = Number(meta?.limit) || 15;
      const effectiveLastPage =
        last > 0
          ? last
          : total > 0 && limit > 0
            ? Math.ceil(total / limit)
            : page;
      if (page >= effectiveLastPage) return undefined;
      return page + 1;
    },
  });
}
