import {
  useInfiniteQuery,
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import { parseMemberPaginatedList } from "./member-list-parse";
import type {
  ReceiptVoucherListItem,
  ReceiptVoucherDetail,
  ReceiptVoucherSavePayload,
  ReceiptVouchersListMeta,
} from "@/modules/receipt-vouchers/types";
import { useNavigate } from "react-router-dom";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { parseAmbiguousApiDateToIso } from "@/utils/date";
import { mapNoteApiToNote } from "./request-service";
import type { NoteApi } from "./types";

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

/** Status object shape `{ key, value }` (e.g. `status_from` / `status_to`). */
function pickStatus(
  raw: Record<string, unknown>,
  keys: string[],
): { key: number; value: string } | undefined {
  for (const k of keys) {
    const v = raw[k];
    if (v != null && typeof v === "object" && !Array.isArray(v)) {
      const o = v as Record<string, unknown>;
      const value = pickString(o, ["value", "label", "name"]) ?? "";
      if (value !== "") {
        const keyNum = Number(o.key ?? o.id ?? 0);
        return { key: Number.isFinite(keyNum) ? keyNum : 0, value };
      }
    }
  }
  return undefined;
}

function parseAmount(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const cleaned = v
      .trim()
      .replace(/[^\d.,-]/g, "")
      .replace(/,/g, "");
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

function formatVoucherNumber(o: Record<string, unknown>, id: number): string {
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
    const digits = String(v)
      .trim()
      .replace(/^#+\s*/, "");
    if (digits) return `#${digits}`;
  }
  return `#${id}`;
}

function resolveClientName(flat: Record<string, unknown>): {
  clientName: string;
  clientTitle?: string;
  clientTitleKey?: number;
  clientFirstName?: string;
  clientLastName?: string;
} {
  const client = flat.client ?? flat.customer;
  const isObj =
    client != null && typeof client === "object" && !Array.isArray(client);
  const c = isObj ? (client as Record<string, unknown>) : {};

  const firstName = pickString(c, ["first_name", "firstName"]) ?? "";
  const lastName = pickString(c, ["last_name", "lastName"]) ?? "";
  const titleValue = pickString(c, ["title_en", "title_value"]) ?? "";
  const titleKeyRaw =
    pickString(c, ["title_key", "client_title_key", "titleKey"]) ?? undefined;

  const nameFromFlat =
    pickString(flat, ["client_name", "clientName", "customer_name"]) ?? "";

  const fullName =
    [firstName, lastName].filter(Boolean).join(" ") || nameFromFlat;
  const clientTitle = titleValue && titleValue !== "" ? titleValue : undefined;

  return {
    clientName: fullName,
    ...(clientTitle ? { clientTitle } : {}),
    ...(titleKeyRaw != null
      ? { clientTitleKey: Number.isFinite(Number(titleKeyRaw)) ? Number(titleKeyRaw) : 0 }
      : {}),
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

  const invoiceCount =
    typeof flat.invoice_count === "number" &&
    Number.isFinite(flat.invoice_count)
      ? flat.invoice_count
      : typeof flat.invoices_count === "number" &&
          Number.isFinite(flat.invoices_count)
        ? flat.invoices_count
        : Array.isArray(flat.invoices)
          ? flat.invoices.length
          : 0;

  const issuedDate =
    pickString(flat, ["issued_date", "issue_date", "created_at"]) ?? null;

  return {
    id,
    voucherNumber,
    amount,
    ...(amountDisplay ? { amountDisplay } : {}),
    ...(currency ? { currency } : {}),
    clientId,
    clientName,
    ...(clientTitle ? { clientTitle } : {}),
    ...(clientTitleKey != null ? { clientTitleKey } : {}),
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

function unwrapData(raw: unknown): unknown {
  if (
    raw != null &&
    typeof raw === "object" &&
    "data" in raw &&
    (raw as { data: unknown }).data != null
  ) {
    return (raw as { data: unknown }).data;
  }
  return raw;
}

function mapApiToReceiptVoucherDetail(
  raw: unknown,
): ReceiptVoucherDetail | null {
  let payload = raw;
  if (
    payload != null &&
    typeof payload === "object" &&
    "data" in payload &&
    (payload as { data: unknown }).data != null
  ) {
    payload = (payload as { data: unknown }).data;
  }
  const flat = normalizeRow(
    (() => {
      const unwrapped = unwrapData(raw);
      return (
        typeof unwrapped === "object" && unwrapped != null
          ? unwrapped
          : {}
      ) as Record<string, unknown>;
    })(),
  );
  const id = Number(flat.id ?? flat.receipt_voucher_id) || 0;
  if (!id) return null;

  const voucherNumber = formatVoucherNumber(flat, id);
  const amountRaw =
    flat.amount ?? flat.total_amount ?? flat.receipt_amount ?? flat.total;
  const amount = parseAmount(amountRaw);
  const amountDisplay =
    typeof amountRaw === "string" && amountRaw.trim() !== ""
      ? amountRaw.trim()
      : undefined;
  const currency = pickString(flat, ["currency", "currency_code"]);
  const clientObj2 = (() => {
    const c2 = flat.client ?? flat.customer;
    return c2 != null && typeof c2 === "object" && !Array.isArray(c2)
      ? (c2 as Record<string, unknown>)
      : {};
  })();
  const clientIdRaw =
    flat.client_id ?? flat.customer_id ?? flat.clientId ?? clientObj2.id;
  const clientIdNum = Number(clientIdRaw);
  const clientId =
    Number.isFinite(clientIdNum) && clientIdNum > 0 ? clientIdNum : null;
  const { clientName } = resolveClientName(flat);

  const client = (() => {
    const c = clientObj2;
    if (Object.keys(c).length === 0) return undefined;
    const idNum = Number(c.id ?? c.client_id);
    const statusKey = Number(c.status_key ?? c.statusKey ?? 0);
    return {
      id: Number.isFinite(idNum) ? idNum : (clientId ?? 0),
      titleKey: Number(c.title_key ?? c.titleKey ?? 0),
      titleValue:
        pickString(c, ["title_value", "titleValue", "title_en"]) ?? "",
      firstName: pickString(c, ["first_name", "firstName"]) ?? "",
      lastName: pickString(c, ["last_name", "lastName"]) ?? "",
      statusKey: Number.isFinite(statusKey) ? statusKey : 0,
      statusLabel:
        pickString(c, ["status_label", "statusLabel", "status_value"]) ?? "",
    };
  })();
  const description = pickString(flat, ["description"]);

  const issuedDateRaw =
    pickString(flat, ["issued_date", "issue_date", "created_at"]) ?? null;
  // The API returns issue_date pre-formatted (e.g. "03/08/2026"), not ISO — the form's
  // SyncfusionDatePicker only accepts yyyy-mm-dd, so normalize before seeding it.
  const issuedDate = issuedDateRaw
    ? (parseAmbiguousApiDateToIso(issuedDateRaw) ?? issuedDateRaw)
    : null;

  const notesRaw = flat.notes ?? flat.note;
  const notes = Array.isArray(notesRaw)
    ? notesRaw.map((n) => mapNoteApiToNote(n as NoteApi))
    : typeof notesRaw === "string" && notesRaw.trim() !== ""
      ? [
          {
            id: "0",
            authorFirstName: "",
            authorLastName: "",
            createdAt: "",
            content: notesRaw.trim(),
          },
        ]
      : [];

  const invoicesRaw = Array.isArray(flat.invoices) ? flat.invoices : [];
  const invoices = invoicesRaw.map((inv: unknown) => {
    const invFlat = (
      typeof inv === "object" && inv != null ? inv : {}
    ) as Record<string, unknown>;
    const statusFrom = pickStatus(invFlat, ["status_from", "statusFrom"]);
    const statusTo = pickStatus(invFlat, ["status_to", "statusTo"]);
    return {
      id: Number(invFlat.id ?? invFlat.invoice_id) || 0,
      invoiceNumber:
        pickString(invFlat, ["invoice_number", "invoiceNumber", "number"]) ??
        "#0",
      invoiceTitle:
        pickString(invFlat, ["invoice_title", "invoiceTitle", "title"]) ??
        undefined,
      remainingBalance:
        parseAmount(
          invFlat.remaining_balance ??
            invFlat.remainingBalance ??
            invFlat.balance,
        ) ?? 0,
      distributedAmount:
        parseAmount(
          invFlat.distributed_amount ??
            invFlat.distributedAmount ??
            invFlat.amount,
        ) ?? 0,
      statusBefore:
        pickString(invFlat, ["status_before", "statusBefore"]) ??
        statusFrom?.value ??
        "",
      statusBeforeKey:
        Number(invFlat.status_before_key ?? invFlat.statusBeforeKey) ||
        statusFrom?.key ||
        0,
      statusAfter:
        pickString(invFlat, ["status_after", "statusAfter"]) ??
        statusTo?.value ??
        "",
      statusAfterKey:
        Number(invFlat.status_after_key ?? invFlat.statusAfterKey) ||
        statusTo?.key ||
        0,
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
    ...(client ? { client } : {}),
    issuedDate,
    ...(description ? { description } : {}),
    notes,
    invoices,
  };
}

export async function getReceiptVouchers(
  params?: GetReceiptVouchersParams,
): Promise<{
  data: ReceiptVoucherListItem[];
  meta: ReceiptVouchersListMeta;
}> {
  const page = params?.page ?? 1;
  const sp = receiptVouchersListQueryParams(params);
  const { data: body } = await instance.get<unknown>(
    `${receiptVouchersListUrl()}?${sp.toString()}`,
  );
  const parsed = parseMemberPaginatedList<unknown>(body, "receipt_vouchers");
  return {
    data: parsed.rows.map((row) => mapApiToReceiptVoucherListItem(row)),
    meta: {
      current_page: page,
      last_page: parsed.meta.last_page,
      limit: parsed.meta.limit,
      total: parsed.meta.total,
    },
  };
}

export function suggestNextReceiptVoucherNumber(): string {
  return "#RV-1";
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

export function useInfiniteReceiptVouchers(
  params: Omit<GetReceiptVouchersParams, "page"> | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false;
  return useInfiniteQuery({
    queryKey: ["receipt-vouchers", "infinite", params],
    queryFn: ({ pageParam }) =>
      getReceiptVouchers({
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

export async function getReceiptVoucherById(
  voucherId: number,
  options?: { signal?: AbortSignal },
): Promise<ReceiptVoucherDetail | null> {
  const { data: body } = await instance.get<unknown>(
    `${receiptVouchersListUrl()}/view/${encodeURIComponent(String(voucherId))}`,
    { signal: options?.signal },
  );
  return mapApiToReceiptVoucherDetail(body);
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
  await instance.delete(
    `${receiptVouchersListUrl()}/${encodeURIComponent(String(voucherId))}`,
  );
}

/** Builds the multipart/form-data body the backend expects for create/update. */
export function receiptVoucherPayloadToFormData(
  payload: ReceiptVoucherSavePayload,
): FormData {
  const fd = new FormData();
  fd.append("number", payload.voucher_number.trim());
  if (payload.description?.trim()) {
    fd.append("description", payload.description.trim());
  }
  fd.append("client_id", String(payload.client_id));
  fd.append("issue_date", payload.issued_date);
  fd.append("amount", String(payload.amount));
  payload.invoices.forEach((inv, index) => {
    fd.append(`invoices[${index}][id]`, String(inv.invoice_id));
    fd.append(
      `invoices[${index}][distributed_amount]`,
      String(inv.distributed_amount),
    );
  });
  return fd;
}

export async function createReceiptVoucher(
  payload: ReceiptVoucherSavePayload,
): Promise<void> {
  // Callers only care whether the POST itself succeeded (cache invalidation
  // follows) — the response body isn't parsed into a ReceiptVoucherDetail
  // here because create/update ack shapes aren't guaranteed to match the
  // GET/detail shape mapApiToReceiptVoucherDetail expects.
  await instance.post<unknown>(
    receiptVouchersListUrl(),
    receiptVoucherPayloadToFormData(payload),
  );
}

export async function updateReceiptVoucher(
  voucherId: number,
  payload: ReceiptVoucherSavePayload,
): Promise<void> {
  await instance.put<unknown>(
    `${receiptVouchersListUrl()}/${encodeURIComponent(String(voucherId))}`,
    receiptVoucherPayloadToFormData(payload),
  );
}

function invalidateAffectedInvoices(
  queryClient: ReturnType<typeof useQueryClient>,
  invoiceIds: number[],
): void {
  void queryClient.invalidateQueries({ queryKey: ["invoices", "infinite"] });
  for (const id of new Set(invoiceIds.filter((n) => n > 0))) {
    void queryClient.invalidateQueries({
      queryKey: ["invoices", "view", id],
    });
    void queryClient.invalidateQueries({
      queryKey: ["invoices", "show", id],
    });
    void queryClient.invalidateQueries({
      queryKey: ["invoices", "detail", id],
    });
  }
}

export function useCreateReceiptVoucher() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ReceiptVoucherSavePayload) =>
      createReceiptVoucher(payload),
    onSuccess: (_data, payload) => {
      void queryClient.invalidateQueries({ queryKey: ["receipt-vouchers"] });
      invalidateAffectedInvoices(
        queryClient,
        payload.invoices.map((inv) => inv.invoice_id),
      );
    },
  });
}

export function useUpdateReceiptVoucher() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      voucherId,
      payload,
    }: {
      voucherId: number;
      payload: ReceiptVoucherSavePayload;
    }) => updateReceiptVoucher(voucherId, payload),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ["receipt-vouchers"] });
      // refetchType: "none" — the edit form navigates away right after this
      // resolves, so an eager refetch here just gets aborted by the ensuing
      // unmount (shows up as a "canceled" request). Mark it stale instead;
      // it'll refetch normally next time this voucher's view is mounted.
      void queryClient.invalidateQueries({
        queryKey: ["receipt-vouchers", "view", vars.voucherId],
        refetchType: "none",
      });
      invalidateAffectedInvoices(
        queryClient,
        vars.payload.invoices.map((inv) => inv.invoice_id),
      );
    },
  });
}

export function useDeleteReceiptVoucher(
  onSuccess?: () => void,
  onError?: (error: unknown) => void,
) {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation<void, Error, number>({
    mutationFn: (voucherId: number) => deleteReceiptVoucher(voucherId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["receipt-vouchers"] });
      void queryClient.invalidateQueries({ queryKey: ["invoices", "infinite"] });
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
