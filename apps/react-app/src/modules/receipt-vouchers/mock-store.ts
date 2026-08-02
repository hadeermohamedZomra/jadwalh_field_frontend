import {
  DUMMY_RECEIPT_VOUCHER_DETAILS,
  DUMMY_RECEIPT_VOUCHERS,
} from "./dummy-data";
import type {
  ReceiptVoucherDetail,
  ReceiptVoucherListItem,
  ReceiptVoucherSavePayload,
  ReceiptVouchersListMeta,
  VoucherInvoiceItem,
} from "./types";

/** Flip to false when create/update APIs are ready. */
export const USE_MOCK_RECEIPT_VOUCHERS = true;

let listStore: ReceiptVoucherListItem[] = structuredClone(DUMMY_RECEIPT_VOUCHERS);
let detailStore: Record<number, ReceiptVoucherDetail> = structuredClone(
  DUMMY_RECEIPT_VOUCHER_DETAILS,
);
let nextId =
  Math.max(0, ...listStore.map((v) => v.id), ...Object.keys(detailStore).map(Number)) +
  1;

function cloneList(): ReceiptVoucherListItem[] {
  return structuredClone(listStore);
}

function cloneDetail(id: number): ReceiptVoucherDetail | null {
  const d = detailStore[id];
  return d ? structuredClone(d) : null;
}

function matchesSearch(item: ReceiptVoucherListItem, search?: string): boolean {
  if (!search?.trim()) return true;
  const q = search.trim().toLowerCase();
  return (
    item.voucherNumber.toLowerCase().includes(q) ||
    item.clientName.toLowerCase().includes(q)
  );
}

export function mockSuggestNextVoucherNumber(): string {
  let max = 2000;
  for (const item of listStore) {
    const digits = item.voucherNumber.replace(/\D/g, "");
    const n = Number.parseInt(digits, 10);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return `#RV-${max + 1}`;
}

export function mockListReceiptVouchers(params?: {
  page?: number;
  limit?: number;
  search?: string;
  client?: number;
  issue_date?: string;
  issue_date_start?: string;
  issue_date_end?: string;
}): { data: ReceiptVoucherListItem[]; meta: ReceiptVouchersListMeta } {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 20;
  let filtered = cloneList().filter((item) => matchesSearch(item, params?.search));

  if (params?.client != null && Number.isFinite(params.client)) {
    filtered = filtered.filter((item) => item.clientId === params.client);
  }

  if (params?.issue_date) {
    filtered = filtered.filter((item) => item.issuedDate === params.issue_date);
  }
  if (params?.issue_date_start) {
    filtered = filtered.filter(
      (item) => (item.issuedDate ?? "") >= (params.issue_date_start as string),
    );
  }
  if (params?.issue_date_end) {
    filtered = filtered.filter(
      (item) => (item.issuedDate ?? "") <= (params.issue_date_end as string),
    );
  }

  const total = filtered.length;
  const last_page = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const data = filtered.slice(start, start + limit);

  return {
    data,
    meta: { current_page: page, last_page, limit, total },
  };
}

export function mockGetReceiptVoucherById(
  voucherId: number,
): ReceiptVoucherDetail | null {
  return cloneDetail(voucherId);
}

function payloadToInvoices(
  payload: ReceiptVoucherSavePayload,
): VoucherInvoiceItem[] {
  return payload.invoices.map((inv) => ({
    id: inv.invoice_id,
    invoiceNumber: inv.invoice_number,
    invoiceTitle: inv.invoice_title,
    remainingBalance: Math.max(
      0,
      inv.invoice_balance - inv.distributed_amount,
    ),
    distributedAmount: inv.distributed_amount,
    statusBefore: "",
    statusBeforeKey: 0,
    statusAfter: "",
    statusAfterKey: 0,
  }));
}

function toListItem(
  id: number,
  payload: ReceiptVoucherSavePayload,
): ReceiptVoucherListItem {
  return {
    id,
    voucherNumber: payload.voucher_number.startsWith("#")
      ? payload.voucher_number
      : `#${payload.voucher_number.replace(/^#+/, "")}`,
    amount: payload.amount,
    amountDisplay: `${payload.amount.toFixed(2)}`,
    clientId: payload.client_id,
    clientName: payload.client_name,
    clientTitle: payload.client_title,
    clientFirstName: payload.client_first_name,
    clientLastName: payload.client_last_name,
    invoiceCount: payload.invoices.length,
    issuedDate: payload.issued_date,
  };
}

function toDetail(
  id: number,
  payload: ReceiptVoucherSavePayload,
): ReceiptVoucherDetail {
  return {
    id,
    voucherNumber: toListItem(id, payload).voucherNumber,
    amount: payload.amount,
    amountDisplay: `${payload.amount.toFixed(2)}`,
    clientId: payload.client_id,
    clientName: payload.client_name,
    issuedDate: payload.issued_date,
    notes: payload.description?.trim() || undefined,
    invoices: payloadToInvoices(payload),
  };
}

export function mockCreateReceiptVoucher(
  payload: ReceiptVoucherSavePayload,
): ReceiptVoucherDetail {
  const id = nextId++;
  const detail = toDetail(id, payload);
  const listItem = toListItem(id, payload);
  listStore = [listItem, ...listStore];
  detailStore = { ...detailStore, [id]: detail };
  return structuredClone(detail);
}

export function mockUpdateReceiptVoucher(
  voucherId: number,
  payload: ReceiptVoucherSavePayload,
): ReceiptVoucherDetail {
  const detail = toDetail(voucherId, payload);
  const listItem = toListItem(voucherId, payload);
  listStore = listStore.map((item) => (item.id === voucherId ? listItem : item));
  if (!listStore.some((item) => item.id === voucherId)) {
    listStore = [listItem, ...listStore];
  }
  detailStore = { ...detailStore, [voucherId]: detail };
  return structuredClone(detail);
}

export function mockDeleteReceiptVoucher(voucherId: number): void {
  listStore = listStore.filter((item) => item.id !== voucherId);
  const next = { ...detailStore };
  delete next[voucherId];
  detailStore = next;
}
