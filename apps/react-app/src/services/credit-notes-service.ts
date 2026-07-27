import { useQuery } from "@tanstack/react-query";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import { parseMemberPaginatedList } from "./member-list-parse";
import type {
  CreditNoteListItem,
  CreditNotesListMeta,
} from "@/modules/credit-notes/types";
import { DUMMY_CREDIT_NOTES } from "@/modules/credit-notes/dummy-data";

const USE_DUMMY_DATA = true;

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
): { clientName: string; clientTitle?: string; clientFirstName?: string; clientLastName?: string } {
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

  return {
    clientName: fullName,
    ...(clientTitle ? { clientTitle } : {}),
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
  const invoiceId = Number(flat.invoice_id ?? flat.invoiceId) || null;
  const invoiceNumber = formatInvoiceNumber(flat);

  const clientIdRaw =
    flat.client_id ?? flat.customer_id ?? flat.clientId;
  const clientIdNum = Number(clientIdRaw);
  const clientId =
    Number.isFinite(clientIdNum) && clientIdNum > 0 ? clientIdNum : null;

  const { clientName, clientTitle, clientFirstName, clientLastName } =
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

function filterDummyData(params?: GetCreditNotesParams): {
  data: CreditNoteListItem[];
  meta: CreditNotesListMeta;
} {
  let filtered = [...DUMMY_CREDIT_NOTES];

  if (params?.search?.trim()) {
    const q = params.search.trim().toLowerCase();
    filtered = filtered.filter(
      (item) =>
        item.creditNoteNumber.toLowerCase().includes(q) ||
        item.invoiceNumber.toLowerCase().includes(q),
    );
  }

  if (params?.client != null && params.client > 0) {
    filtered = filtered.filter((item) => item.clientId === params.client);
  }

  filtered.sort(
    (a, b) =>
      (b.issueDate ?? "").localeCompare(a.issueDate ?? ""),
  );

  const total = filtered.length;
  const limit = params?.limit ?? 20;
  const page = params?.page ?? 1;
  const lastPage = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const paged = filtered.slice(start, start + limit);

  return {
    data: paged,
    meta: {
      current_page: page,
      last_page: lastPage,
      limit,
      total,
    },
  };
}

export async function getCreditNotes(params?: GetCreditNotesParams): Promise<{
  data: CreditNoteListItem[];
  meta: CreditNotesListMeta;
}> {
  if (USE_DUMMY_DATA) {
    return filterDummyData(params);
  }

  try {
    const sp = creditNotesListQueryParams(params);
    const { data: body } = await instance.get<unknown>(
      `${creditNotesListUrl()}?${sp.toString()}`,
    );
    const parsed = parseMemberPaginatedList<unknown>(body, "credit_notes");
    return {
      data: parsed.rows.map((row) => mapApiToCreditNoteListItem(row)),
      meta: {
        current_page: parsed.meta.current_page,
        last_page: parsed.meta.last_page,
        limit: parsed.meta.limit,
        total: parsed.meta.total,
      },
    };
  } catch {
    return filterDummyData(params);
  }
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
