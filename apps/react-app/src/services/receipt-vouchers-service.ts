import { useQuery, useMutation } from "@tanstack/react-query";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import { parseMemberPaginatedList } from "./member-list-parse";
import type {
  ReceiptVoucherListItem,
  ReceiptVoucherDetail,
  ReceiptVouchersListMeta,
} from "@/modules/receipt-vouchers/types";
import {
  DUMMY_RECEIPT_VOUCHERS,
  DUMMY_RECEIPT_VOUCHER_DETAILS,
} from "@/modules/receipt-vouchers/dummy-data";
import { useNavigate } from "react-router-dom";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getBackendErrorMessage } from "@/utils/form-errors";

const USE_DUMMY_DATA = true;

const receiptVouchersListUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/receipt-vouchers`;

export interface GetReceiptVouchersParams {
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

function formatVoucherNumber(
  o: Record<string, unknown>,
  id: number,
): string {
  for (const key of [
    "voucher_number",
    "number",
    "reference",
    "receipt_voucher_id",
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

function mapApiToReceiptVoucherListItem(raw: unknown): ReceiptVoucherListItem {
  const flat = normalizeRow(
    (typeof raw === "object" && raw != null ? raw : {}) as Record<
      string,
      unknown
    >,
  );

  const id = Number(flat.id ?? flat.receipt_voucher_id) || 0;
  const voucherNumber = formatVoucherNumber(flat, id);

  const amountRaw =
    flat.amount ?? flat.total_amount ?? flat.receipt_amount ?? flat.total;
  const amount = parseAmount(amountRaw);
  const amountDisplay =
    typeof amountRaw === "string" && amountRaw.trim() !== ""
      ? amountRaw.trim()
      : undefined;
  const currency = pickString(flat, ["currency", "currency_code"]);

  const clientIdRaw =
    flat.client_id ?? flat.customer_id ?? flat.clientId;
  const clientIdNum = Number(clientIdRaw);
  const clientId =
    Number.isFinite(clientIdNum) && clientIdNum > 0 ? clientIdNum : null;

  const { clientName, clientTitle, clientFirstName, clientLastName } =
    resolveClientName(flat);

  const invoiceCount =
    typeof flat.invoice_count === "number" && Number.isFinite(flat.invoice_count)
      ? flat.invoice_count
      : typeof flat.invoices_count === "number" && Number.isFinite(flat.invoices_count)
        ? flat.invoices_count
        : 0;

  const issuedDate =
    pickString(flat, [
      "issued_date",
      "issue_date",
      "created_at",
    ]) ?? null;

  return {
    id,
    voucherNumber,
    amount,
    ...(amountDisplay ? { amountDisplay } : {}),
    ...(currency ? { currency } : {}),
    clientId,
    clientName,
    ...(clientTitle ? { clientTitle } : {}),
    ...(clientFirstName ? { clientFirstName } : {}),
    ...(clientLastName ? { clientLastName } : {}),
    invoiceCount,
    issuedDate,
  };
}

function receiptVouchersListQueryParams(
  params?: GetReceiptVouchersParams,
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

function filterDummyData(params?: GetReceiptVouchersParams): {
  data: ReceiptVoucherListItem[];
  meta: ReceiptVouchersListMeta;
} {
  let filtered = [...DUMMY_RECEIPT_VOUCHERS];

  if (params?.search?.trim()) {
    const q = params.search.trim().toLowerCase();
    filtered = filtered.filter(
      (item) =>
        item.voucherNumber.toLowerCase().includes(q) ||
        item.clientName.toLowerCase().includes(q),
    );
  }

  if (params?.client != null && params.client > 0) {
    filtered = filtered.filter((item) => item.clientId === params.client);
  }

  filtered.sort(
    (a, b) =>
      (b.issuedDate ?? "").localeCompare(a.issuedDate ?? ""),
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

export async function getReceiptVouchers(params?: GetReceiptVouchersParams): Promise<{
  data: ReceiptVoucherListItem[];
  meta: ReceiptVouchersListMeta;
}> {
  if (USE_DUMMY_DATA) {
    return filterDummyData(params);
  }

  try {
    const sp = receiptVouchersListQueryParams(params);
    const { data: body } = await instance.get<unknown>(
      `${receiptVouchersListUrl()}?${sp.toString()}`,
    );
    const parsed = parseMemberPaginatedList<unknown>(body, "receipt_vouchers");
    return {
      data: parsed.rows.map((row) => mapApiToReceiptVoucherListItem(row)),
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

export function useReceiptVouchersList(
  params: Omit<GetReceiptVouchersParams, "page"> & { page: number },
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false;
  return useQuery({
    queryKey: ["receipt-vouchers", "list", params],
    queryFn: () => getReceiptVouchers(params),
    enabled,
  });
}

export async function getReceiptVoucherById(
  voucherId: number,
  options?: { signal?: AbortSignal },
): Promise<ReceiptVoucherDetail | null> {
  if (USE_DUMMY_DATA) {
    const detail = DUMMY_RECEIPT_VOUCHER_DETAILS[voucherId];
    return detail ?? null;
  }

  try {
    const { data: body } = await instance.get<unknown>(
      `${receiptVouchersListUrl()}/view/${encodeURIComponent(String(voucherId))}`,
      { signal: options?.signal },
    );
    return mapApiToReceiptVoucherDetail(body);
  } catch {
    return DUMMY_RECEIPT_VOUCHER_DETAILS[voucherId] ?? null;
  }
}

function mapApiToReceiptVoucherDetail(raw: unknown): ReceiptVoucherDetail | null {
  const flat = normalizeRow(
    (typeof raw === "object" && raw != null ? raw : {}) as Record<string, unknown>,
  );
  const id = Number(flat.id ?? flat.receipt_voucher_id) || 0;
  if (!id) return null;

  const voucherNumber = formatVoucherNumber(flat, id);
  const amountRaw = flat.amount ?? flat.total_amount ?? flat.receipt_amount ?? flat.total;
  const amount = parseAmount(amountRaw);
  const amountDisplay = typeof amountRaw === "string" && amountRaw.trim() !== "" ? amountRaw.trim() : undefined;
  const currency = pickString(flat, ["currency", "currency_code"]);
  const clientIdRaw = flat.client_id ?? flat.customer_id ?? flat.clientId;
  const clientIdNum = Number(clientIdRaw);
  const clientId = Number.isFinite(clientIdNum) && clientIdNum > 0 ? clientIdNum : null;
  const { clientName } = resolveClientName(flat);
  const issuedDate = pickString(flat, ["issued_date", "issue_date", "created_at"]) ?? null;
  const notes = pickString(flat, ["notes", "note"]) ?? undefined;

  const invoicesRaw = Array.isArray(flat.invoices) ? flat.invoices : [];
  const invoices = invoicesRaw.map((inv: unknown) => {
    const invFlat = (typeof inv === "object" && inv != null ? inv : {}) as Record<string, unknown>;
    return {
      id: Number(invFlat.id ?? invFlat.invoice_id) || 0,
      invoiceNumber: pickString(invFlat, ["invoice_number", "invoiceNumber", "number"]) ?? "#0",
      invoiceTitle: pickString(invFlat, ["invoice_title", "invoiceTitle", "title"]) ?? undefined,
      remainingBalance: parseAmount(invFlat.remaining_balance ?? invFlat.remainingBalance ?? invFlat.balance) ?? 0,
      distributedAmount: parseAmount(invFlat.distributed_amount ?? invFlat.distributedAmount ?? invFlat.amount) ?? 0,
      statusBefore: pickString(invFlat, ["status_before", "statusBefore"]) ?? "",
      statusBeforeKey: Number(invFlat.status_before_key ?? invFlat.statusBeforeKey ?? 0),
      statusAfter: pickString(invFlat, ["status_after", "statusAfter"]) ?? "",
      statusAfterKey: Number(invFlat.status_after_key ?? invFlat.statusAfterKey ?? 0),
    };
  });

  return {
    id,
    voucherNumber,
    amount,
    ...(amountDisplay ? { amountDisplay } : {}),
    ...(currency ? { currency } : {}),
    clientId,
    clientName,
    issuedDate,
    ...(notes ? { notes } : {}),
    invoices,
  };
}

export function useReceiptVoucherById(voucherId: number | undefined) {
  return useQuery({
    queryKey: ["receipt-vouchers", "view", voucherId],
    queryFn: ({ signal }) =>
      voucherId != null && voucherId > 0
        ? getReceiptVoucherById(voucherId, { signal })
        : Promise.resolve(null),
    enabled: voucherId != null && voucherId > 0,
  });
}

export async function deleteReceiptVoucher(voucherId: number): Promise<void> {
  if (USE_DUMMY_DATA) {
    return;
  }
  await instance.delete(
    `${receiptVouchersListUrl()}/${encodeURIComponent(String(voucherId))}`,
  );
}

export function useDeleteReceiptVoucher(
  onSuccess?: () => void,
  onError?: (error: unknown) => void,
) {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();

  return useMutation<void, Error, number>({
    mutationFn: (voucherId: number) => deleteReceiptVoucher(voucherId),
    onSuccess: () => {
      toast.success(formatMessage({ id: "deletedSuccessfully" }));
      navigate("/receipt-vouchers", { replace: true });
      onSuccess?.();
    },
    onError: (error: unknown) => {
      const msg = getBackendErrorMessage(error);
      if (msg) toast.error(msg);
      onError?.(error);
    },
  });
}
