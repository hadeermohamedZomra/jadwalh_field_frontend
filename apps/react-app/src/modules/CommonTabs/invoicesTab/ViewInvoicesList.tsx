import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  FilterSelect,
  ListPagePrimaryActionButton,
  StatusBadge,
} from "@jadwalh-field/ui";
import type { InvoiceListItem } from "@/modules/invoices/types";
import type { ViewRequestsListPrefill } from "@/modules/requests/types";
import {
  deleteInvoice,
  purgeInvoiceDeleteCheckQuery,
  purgeInvoiceQueriesAfterDelete,
  sendInvoiceById,
  useInfiniteInvoices,
} from "@/services";
import { useHasPermission } from "@/hooks/usePermission";
import { getProfileData } from "@/store/profile.slice";
import { getBackendErrorMessage } from "@/utils/form-errors";
import {
  apiDateStringToIsoDate,
  formatDateWithRegionalPattern,
} from "@/utils/date";
import { formatInvoiceListTotalAmount } from "@/modules/invoices/invoice-list-card-display";
import {
  getInvoiceListStatusFilterOptions,
  resolveInvoiceListStatusApiIds,
} from "@/modules/invoices/invoice-list-filters";
import { InvoiceListCardMenu } from "@/modules/invoices/components/InvoiceListCardMenu";
import { InvoiceDeleteConfirmationModal } from "@/modules/invoices/components/InvoiceDeleteConfirmationModal";
import { ClientTabListCard } from "../../clients/components/ClientTabListCard";
import { ViewInvoicesListSkeleton } from "./invoiceCardSkeleton";

const TAB_INVOICES_PAGE_LIMIT = 6;

export type ViewInvoicesListScope = "client" | "property" | "job";

export interface ViewInvoicesListProps {
  prefill?: ViewRequestsListPrefill;
  /** Job detail tab — filter by job and pre-select job on add. */
  jobId?: number;
  /** Job detail tab — client id when not available on the route. */
  clientIdOverride?: number;
  /** Job detail tab — property id for add-invoice prefill. */
  addressIdOverride?: number;
  scope?: ViewInvoicesListScope;
}

function parseCreatedAtMs(value: string | undefined): number {
  const raw = value?.trim();
  if (!raw) return 0;
  const iso = apiDateStringToIsoDate(raw);
  const parsed = Date.parse(iso ? `${iso}T12:00:00` : raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

function resolveInvoiceTabCardTitle(
  inv: InvoiceListItem,
  dateFormat: string | undefined,
  locale: "en" | "ar",
): string {
  const subject = inv.subject?.trim();
  if (subject) return subject;

  const raw =
    inv.issue_date?.trim() ??
    inv.issueDate?.trim() ??
    inv.createdAt?.trim() ??
    "";
  if (raw) {
    const iso = apiDateStringToIsoDate(raw);
    if (iso) {
      return formatDateWithRegionalPattern(
        new Date(`${iso}T12:00:00`),
        dateFormat,
        locale,
      );
    }
    return raw;
  }

  return inv.invoiceNumberDisplay?.trim() || "—";
}

function formatInvoiceNumberLine(display: string): string {
  const trimmed = display.trim();
  if (!trimmed) return "";
  return trimmed.startsWith("#") ? trimmed.slice(1) : trimmed;
}

export function ViewInvoicesList({
  prefill,
  jobId,
  clientIdOverride,
  addressIdOverride,
  scope: scopeProp,
}: ViewInvoicesListProps = {}) {
  const intl = useIntl();
  const isRTL = intl.locale.startsWith("ar");
  const locale = isRTL ? "ar" : "en";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const profileData = useSelector(getProfileData);
  const currencyCode = profileData?.currency ?? "";
  const dateFormat = profileData?.regional_settings?.date_format;

  const { clientId, propertyId } = useParams<{
    clientId: string;
    propertyId: string;
  }>();

  const clientIdFromRoute = Number(clientId);
  const propertyIdNum = Number(propertyId);
  const resolvedClientId =
    clientIdOverride != null && clientIdOverride > 0
      ? clientIdOverride
      : clientIdFromRoute;

  const scope: ViewInvoicesListScope =
    scopeProp ??
    (jobId != null && jobId > 0 ? "job" : propertyId ? "property" : "client");

  const [statusFilter, setStatusFilter] = useState("");
  const [deleteConfirmInvoiceId, setDeleteConfirmInvoiceId] = useState<
    number | null
  >(null);
  const [sendingInvoiceId, setSendingInvoiceId] = useState<number | null>(null);

  const hasShow = useHasPermission("invoices.show");
  const hasView = useHasPermission("invoices.view");
  const hasStore = useHasPermission("invoices.store");
  const canOpenInvoice = hasShow || hasView;
  const canList = hasShow || hasView;

  const statusOptions = useMemo(
    () => getInvoiceListStatusFilterOptions(intl),
    [intl],
  );

  const { formatMessage } = intl;

  const resolvedAddressId =
    addressIdOverride != null && addressIdOverride > 0
      ? addressIdOverride
      : Number.isFinite(propertyIdNum) && propertyIdNum > 0
        ? propertyIdNum
        : undefined;

  const apiParams = useMemo(() => {
    if (!Number.isFinite(resolvedClientId) || resolvedClientId <= 0) {
      if (scope !== "job" || jobId == null || jobId <= 0) return undefined;
    }

    const statusIds =
      statusFilter.trim() !== ""
        ? resolveInvoiceListStatusApiIds([statusFilter])
        : [];

    if (scope === "job" && jobId != null && jobId > 0) {
      return {
        limit: TAB_INVOICES_PAGE_LIMIT,
        job: jobId,
        status: statusIds.length ? statusIds : undefined,
      };
    }

    if (scope === "property") {
      if (resolvedAddressId == null) {
        return undefined;
      }
      return {
        limit: TAB_INVOICES_PAGE_LIMIT,
        address: resolvedAddressId,
        status: statusIds.length ? statusIds : undefined,
      };
    }

    if (!Number.isFinite(resolvedClientId) || resolvedClientId <= 0) {
      return undefined;
    }

    return {
      limit: TAB_INVOICES_PAGE_LIMIT,
      client: resolvedClientId,
      status: statusIds.length ? statusIds : undefined,
    };
  }, [jobId, resolvedAddressId, resolvedClientId, scope, statusFilter]);

  const {
    data,
    isPending,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteInvoices(apiParams, {
    enabled: canList && apiParams != null,
  });

  const rows = useMemo(() => {
    const flat = data?.pages.flatMap((p) => p.data) ?? [];
    return [...flat].sort(
      (a, b) => parseCreatedAtMs(b.createdAt) - parseCreatedAtMs(a.createdAt),
    );
  }, [data?.pages]);

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasNextPage || isFetchingNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void fetchNextPage();
      },
      { rootMargin: "100px", threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const emptyMessageKey = useMemo(() => {
    switch (scope) {
      case "property":
        return "client.details.invoices.emptyProperty";
      case "job":
        return "client.details.invoices.emptyJob";
      default:
        return "client.details.invoices.emptyClient";
    }
  }, [scope]);

  const handleOpenInvoice = useCallback(
    (inv: InvoiceListItem) => {
      if (!canOpenInvoice) return;
      navigate(`/invoices/${inv.id}`, { state: { invoice: inv } });
    },
    [canOpenInvoice, navigate],
  );

  const handleAddInvoice = useCallback(() => {
    if (!Number.isFinite(resolvedClientId) || resolvedClientId <= 0) return;

    const params = new URLSearchParams();
    params.set("from_job", "1");
    params.set("client_id", String(resolvedClientId));

    const clientName = prefill?.clientName?.trim();
    if (clientName) params.set("client_name", clientName);

    if (scope === "job" && jobId != null && jobId > 0) {
      params.set("job_id", String(jobId));
      if (addressIdOverride != null && addressIdOverride > 0) {
        params.set("address_id", String(addressIdOverride));
      }
    }

    navigate(`/invoices/new?${params.toString()}`);
  }, [
    addressIdOverride,
    jobId,
    navigate,
    prefill?.clientName,
    resolvedClientId,
    scope,
  ]);

  const deleteInvoiceMutation = useMutation({
    mutationFn: (invoiceId: number) => deleteInvoice(invoiceId),
    onSuccess: async (_data, invoiceId) => {
      toast.success(formatMessage({ id: "invoices.form.deleteSuccess" }));
      purgeInvoiceQueriesAfterDelete(invoiceId);
      await queryClient.refetchQueries({ queryKey: ["invoices", "infinite"] });
    },
    onError: (mutationError: unknown) => {
      const msg = getBackendErrorMessage(mutationError);
      if (msg) toast.error(msg);
    },
  });

  const sendInvoiceMutation = useMutation({
    mutationFn: (invoiceId: number) => sendInvoiceById(invoiceId),
    onMutate: (invoiceId) => {
      setSendingInvoiceId(invoiceId);
    },
    onSuccess: (_data, invoiceId) => {
      toast.success(formatMessage({ id: "invoices.form.sendSuccess" }));
      void queryClient.invalidateQueries({
        queryKey: ["invoices", "view", invoiceId],
      });
      void queryClient.invalidateQueries({ queryKey: ["invoices", "infinite"] });
    },
    onError: (mutationError: unknown) => {
      const msg = getBackendErrorMessage(mutationError);
      if (msg) toast.error(msg);
    },
    onSettled: () => {
      setSendingInvoiceId(null);
    },
  });

  const handleSendInvoice = useCallback(
    (inv: InvoiceListItem) => {
      sendInvoiceMutation.mutate(inv.id);
    },
    [sendInvoiceMutation],
  );

  const handleDeleteInvoice = useCallback((inv: InvoiceListItem) => {
    setDeleteConfirmInvoiceId(inv.id);
  }, []);

  const handleOpenInNewTab = useCallback((inv: InvoiceListItem) => {
    window.open(
      `${window.location.origin}/invoices/${inv.id}`,
      "_blank",
      "noopener,noreferrer",
    );
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    if (deleteConfirmInvoiceId == null) return;
    const id = deleteConfirmInvoiceId;
    setDeleteConfirmInvoiceId(null);
    purgeInvoiceDeleteCheckQuery(id);
    deleteInvoiceMutation.mutate(id);
  }, [deleteConfirmInvoiceId, deleteInvoiceMutation]);

  const showCardMenu = hasStore || canOpenInvoice;

  if (
    scope === "client" &&
    (!Number.isFinite(resolvedClientId) || resolvedClientId <= 0)
  ) {
    return (
      <p className="text-sm text-[#6B7280] text-center py-4">
        {formatMessage({ id: "client.details.invoices.invalidClient" })}
      </p>
    );
  }

  if (
    scope === "property" &&
    resolvedAddressId == null
  ) {
    return (
      <p className="text-sm text-[#6B7280] text-center py-4">
        {formatMessage({ id: "client.details.invoices.invalidProperty" })}
      </p>
    );
  }

  if (!canList) {
    return (
      <p className="text-sm text-[#6B7280] text-center py-4">
        {formatMessage({ id: "client.details.invoices.noPermission" })}
      </p>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-6 text-center">
        <p className="text-sm font-medium text-red-700">
          {error instanceof Error ? error.message : "Something went wrong"}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
        {hasStore ? (
          <ListPagePrimaryActionButton
            label={formatMessage({ id: "client.details.invoices.addInvoice" })}
            onClick={handleAddInvoice}
          />
        ) : null}

        <div className="flex flex-wrap items-end gap-2 flex-1 min-w-0 justify-end sm:justify-start">
          <FilterSelect
            options={statusOptions}
            value={statusFilter}
            onChange={(v) => setStatusFilter(v)}
            placeholder={formatMessage({ id: "invoices.status" })}
            className="h-[30px] w-full md:w-auto"
            dropdownMinWidth="160px"
          />
        </div>
      </div>

      {isPending && <ViewInvoicesListSkeleton />}

      {!isPending && rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
          <p className="text-sm text-[#111827] text-center py-6">
            {formatMessage({ id: emptyMessageKey })}
          </p>
        </div>
      ) : (
        !isPending && (
          <ul className="flex flex-col gap-3 list-none p-0 m-0">
            {rows.map((inv) => {
              const title = inv.invoiceTitle?.trim();
              const totalAmount = formatInvoiceListTotalAmount(
                inv,
                intl,
                currencyCode,
              );
              const totalLine = totalAmount
                ? formatMessage({ id: "client.details.invoices.totalLabel" })
                : undefined;
              const invoiceNumberLine = formatInvoiceNumberLine(
                inv.invoiceNumberDisplay,
              );

              return (
                <li key={inv.id}>
                  <ClientTabListCard
                    title={title}
                    titleAsLink={false}
                    onTitleClick={
                      canOpenInvoice ? () => handleOpenInvoice(inv) : undefined
                    }
                    articleClassName="min-h-[88px]"
                    subtitle={totalLine}
                    subtitleValue={totalAmount}
                    footer={
                      invoiceNumberLine ? (
                        <div className="flex  gap-0.5">
                          <p className="mt-2 text-xs text-[#374151]">
                            {" "}
                            {formatMessage({
                              id: "client.details.invoices.invoiceNumberLabel",
                            })}{" "}
                          </p>
                          <p className="mt-2 font-medium text-xs text-[#374151]">
                            {invoiceNumberLine}
                          </p>
                        </div>
                      ) : undefined
                    }
                    trailing={
                      <>
                        {/* {balanceAmount ? (
                          <span className="text-sm font-medium tabular-nums text-[#374151] whitespace-nowrap">
                            {balanceAmount}
                          </span>
                        ) : null} */}
                        <StatusBadge
                          status={inv.status}
                          label={inv.statusLabel}
                          className="shrink-0 h-[18px]! min-h-[18px]!"
                          fontSize={10}
                          lineHeight="14px"
                        />
                        {/* {showCardMenu ? (
                          <div
                            className="shrink-0"
                            onClick={(e) => e.stopPropagation()}
                            onKeyDown={(e) => e.stopPropagation()}
                          >
                            <InvoiceListCardMenu
                              invoice={inv}
                              isRTL={isRTL}
                              canSend={hasStore}
                              canDelete={hasStore}
                              canOpen={canOpenInvoice}
                              onSend={handleSendInvoice}
                              onDelete={handleDeleteInvoice}
                              onOpenInNewTab={handleOpenInNewTab}
                              isSending={
                                sendingInvoiceId === inv.id &&
                                sendInvoiceMutation.isPending
                              }
                            />
                          </div>
                        ) : null} */}
                      </>
                    }
                  />
                </li>
              );
            })}
          </ul>
        )
      )}

      {!isPending && hasNextPage ? (
        <div ref={loadMoreRef} className="h-4 w-full shrink-0" aria-hidden />
      ) : null}
      {isFetchingNextPage ? (
        <p className="text-center text-xs text-[#6B7280] py-2">
          {formatMessage({ id: "client.details.invoices.loadingMore" })}
        </p>
      ) : null}

      {deleteConfirmInvoiceId != null ? (
        <InvoiceDeleteConfirmationModal
          invoiceId={deleteConfirmInvoiceId}
          onConfirm={handleDeleteConfirm}
          onClose={() => setDeleteConfirmInvoiceId(null)}
          confirmDisabled={deleteInvoiceMutation.isPending}
        />
      ) : null}
    </div>
  );
}
