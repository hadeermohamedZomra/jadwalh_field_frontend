import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useIntl } from "react-intl";

import { useSelector } from "react-redux";

import {
  ListingItemCard,
  ListPagePrimaryActionButton,
} from "@jadwalh-field/ui";

import { useNavigate, useSearchParams } from "react-router-dom";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toast } from "react-toastify";

import { InvoicesFilterToolbar } from "./components/InvoicesFilterToolbar";

import { InvoiceListCardMenu } from "./components/InvoiceListCardMenu";
import { InvoiceDeleteConfirmationModal } from "./components/InvoiceDeleteConfirmationModal";

import {
  InvoicesStatsRow,
  type InvoicesOverviewItem,
} from "./components/InvoicesStatsRow";

import type { InvoiceListItem, InvoicesFilters } from "./types";

import {
  useInfiniteInvoices,
  deleteInvoice,
  purgeInvoiceDeleteCheckQuery,
  purgeInvoiceQueriesAfterDelete,
  sendInvoiceById,
} from "@/services";

import { useHasPermission } from "@/hooks/usePermission";

import { getBackendErrorMessage } from "@/utils/form-errors";

import { ListSkeleton } from "../clients/components/cardList/ListSkeleton";

import {
  buildDatePeriodApiParams,
  datePeriodFilterIsActive,
  getInvoiceOverviewStatusConfig,
  INVOICES_LIST_PAGE_LIMIT,
  parseDatePeriodFromSearchParams,
  resolveInvoiceListStatusApiIds,
  writeDatePeriodToSearchParams,
} from "./invoice-list-filters";
import { countInvoicesOverviewFromList } from "./invoice-list-status";

import {
  formatInvoiceListBalanceAmount,
  invoiceListCardPropertyLine,
  invoiceListCardScheduleLine,
} from "./invoice-list-card-display";

import { getProfileData } from "@/store/profile.slice";
import { formatAmountWithProfileCurrency } from "@/utils/profile-currency";

const SEARCH_PARAM_SEARCH = "search";

const SEARCH_PARAM_DUE_DATE = "due_date";

const SEARCH_PARAM_DUE_DATE_START = "due_date_start";

const SEARCH_PARAM_DUE_DATE_END = "due_date_end";

const SEARCH_PARAM_ISSUE_DATE = "issue_date";

const SEARCH_PARAM_ISSUE_DATE_START = "issue_date_start";

const SEARCH_PARAM_ISSUE_DATE_END = "issue_date_end";

const SEARCH_PARAM_STATUS = "status";

const SEARCH_PARAM_PAGE = "page";

export function InvoicesListPage() {
  const intl = useIntl();
  const isRTL = intl.locale.startsWith("ar");

  const profileData = useSelector(getProfileData);

  const currencyCode = profileData?.currency ?? "";

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [searchParams, setSearchParams] = useSearchParams();

  const [deleteConfirmInvoiceId, setDeleteConfirmInvoiceId] = useState<
    number | null
  >(null);
  const [sendingInvoiceId, setSendingInvoiceId] = useState<number | null>(null);

  const hasShow = useHasPermission("invoices.show");

  const hasView = useHasPermission("invoices.view");

  const canOpenInvoice = hasShow || hasView;

  const hasStore = useHasPermission("invoices.store");

  const filters: InvoicesFilters = useMemo(
    () => ({
      search: searchParams.get(SEARCH_PARAM_SEARCH) ?? "",

      dueDate: parseDatePeriodFromSearchParams(
        SEARCH_PARAM_DUE_DATE,

        SEARCH_PARAM_DUE_DATE_START,

        SEARCH_PARAM_DUE_DATE_END,

        searchParams,
      ),

      issuedDate: parseDatePeriodFromSearchParams(
        SEARCH_PARAM_ISSUE_DATE,

        SEARCH_PARAM_ISSUE_DATE_START,

        SEARCH_PARAM_ISSUE_DATE_END,

        searchParams,
      ),

      status: searchParams.getAll(SEARCH_PARAM_STATUS).filter(Boolean),
    }),

    [searchParams],
  );

  const apiParams = useMemo(() => {
    const due = buildDatePeriodApiParams("due_date", filters.dueDate);

    const issued = buildDatePeriodApiParams("issue_date", filters.issuedDate);

    const searchTrim = filters.search?.trim();

    const statusIds = resolveInvoiceListStatusApiIds(filters.status ?? []);

    return {
      limit: INVOICES_LIST_PAGE_LIMIT,

      search: searchTrim || undefined,

      due_date: due.due_date,

      due_date_start: due.due_date_start,

      due_date_end: due.due_date_end,

      issue_date: issued.issue_date,

      issue_date_start: issued.issue_date_start,

      issue_date_end: issued.issue_date_end,

      status: statusIds.length ? statusIds : undefined,
    };
  }, [filters]);

  const {
    data,

    isPending,

    isError,

    error,

    fetchNextPage,

    hasNextPage,

    isFetchingNextPage,
  } = useInfiniteInvoices(apiParams);

  const invoices: InvoiceListItem[] = useMemo(
    () => data?.pages.flatMap((p) => p.data) ?? [],

    [data?.pages],
  );

  const firstPageMeta = data?.pages?.[0]?.meta;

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

  const hasActiveFilters = useMemo(
    () =>
      !!filters.search?.trim() ||
      (filters.status?.length ?? 0) > 0 ||
      datePeriodFilterIsActive(filters.dueDate) ||
      datePeriodFilterIsActive(filters.issuedDate),

    [filters],
  );

  const updateSearch = useCallback(
    (value: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          next.delete(SEARCH_PARAM_PAGE);

          if (!value.trim()) next.delete(SEARCH_PARAM_SEARCH);
          else next.set(SEARCH_PARAM_SEARCH, value);

          return next;
        },

        { replace: true, preventScrollReset: true },
      );
    },

    [setSearchParams],
  );

  const updateDueDate = useCallback(
    (value: InvoicesFilters["dueDate"]) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          next.delete(SEARCH_PARAM_PAGE);

          writeDatePeriodToSearchParams(
            SEARCH_PARAM_DUE_DATE,

            SEARCH_PARAM_DUE_DATE_START,

            SEARCH_PARAM_DUE_DATE_END,

            value,

            next,
          );

          return next;
        },

        { replace: true, preventScrollReset: true },
      );
    },

    [setSearchParams],
  );

  const updateIssuedDate = useCallback(
    (value: InvoicesFilters["issuedDate"]) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          next.delete(SEARCH_PARAM_PAGE);

          writeDatePeriodToSearchParams(
            SEARCH_PARAM_ISSUE_DATE,

            SEARCH_PARAM_ISSUE_DATE_START,

            SEARCH_PARAM_ISSUE_DATE_END,

            value,

            next,
          );

          return next;
        },

        { replace: true, preventScrollReset: true },
      );
    },

    [setSearchParams],
  );

  const updateStatus = useCallback(
    (value: string[]) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          next.delete(SEARCH_PARAM_PAGE);

          next.delete(SEARCH_PARAM_STATUS);

          value.forEach((v) => v && next.append(SEARCH_PARAM_STATUS, v));

          return next;
        },

        { replace: true, preventScrollReset: true },
      );
    },

    [setSearchParams],
  );

  const overviewStats = useMemo(
    () => countInvoicesOverviewFromList(invoices),
    [invoices],
  );

  const overviewItems = useMemo((): InvoicesOverviewItem[] => {
    return getInvoiceOverviewStatusConfig().map((row) => ({
      labelKey: row.labelKey,
      count: row.countFromStats(overviewStats),
      dotColor: row.dotColor,
      onClick: () => updateStatus([row.filterValue]),
    }));
  }, [overviewStats, updateStatus]);

  const handleInvoiceClick = (inv: InvoiceListItem) => {
    if (!canOpenInvoice) return;

    navigate(`/invoices/${inv.id}`, { state: { invoice: inv } });
  };

  const handleNewInvoice = () => {
    navigate("/invoices/new");
  };

  const deleteInvoiceMutation = useMutation({
    mutationFn: (invoiceId: number) => deleteInvoice(invoiceId),
    onSuccess: async (_data, invoiceId) => {
      toast.success(intl.formatMessage({ id: "invoices.form.deleteSuccess" }));
      purgeInvoiceQueriesAfterDelete(invoiceId);
      await queryClient.refetchQueries({ queryKey: ["invoices", "infinite"] });
    },
    onError: (error: unknown) => {
      const msg = getBackendErrorMessage(error);
      if (msg) toast.error(msg);
    },
  });

  const sendInvoiceMutation = useMutation({
    mutationFn: (invoiceId: number) => sendInvoiceById(invoiceId),
    onMutate: (invoiceId) => {
      setSendingInvoiceId(invoiceId);
    },
    onSuccess: (_data, invoiceId) => {
      toast.success(intl.formatMessage({ id: "invoices.form.sendSuccess" }));
      void queryClient.invalidateQueries({
        queryKey: ["invoices", "view", invoiceId],
      });
      void queryClient.invalidateQueries({ queryKey: ["invoices", "infinite"] });
    },
    onError: (error: unknown) => {
      const msg = getBackendErrorMessage(error);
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

  if (isError) {
    return (
      <div className="relative flex flex-col gap-6 min-h-0 isolate mt-6 p-4">
        <div className="relative flex flex-wrap items-center justify-between gap-4 shrink-0">
          <h1 className="text-[18px] font-semibold text-foreground">
            {intl.formatMessage({ id: "invoices.title" })}
          </h1>

          {hasStore && (
            <ListPagePrimaryActionButton
              onClick={handleNewInvoice}
              label={intl.formatMessage({ id: "invoices.newInvoice" })}
            />
          )}
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50 px-6 py-12 text-center">
          <p className="text-base font-medium text-red-700">
            {error instanceof Error ? error.message : "Something went wrong"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col gap-3 min-h-0 isolate p-6">
      <div className="relative flex flex-wrap items-center justify-between gap-4 shrink-0">
        <h1 className="text-[18px] font-semibold text-foreground">
          {intl.formatMessage({ id: "invoices.title" })}
        </h1>

        {hasStore && (
          <ListPagePrimaryActionButton
            onClick={handleNewInvoice}
            label={intl.formatMessage({ id: "invoices.newInvoice" })}
          />
        )}
      </div>

      <div className="w-[110%] bg-[#E5E7EB] h-[1px] relative" />

      <InvoicesStatsRow
        overviewItems={overviewItems}
        periodLabel={intl.formatMessage({ id: "jobs.periodPast30Days" })}
        averageInvoiceValue={formatAmountWithProfileCurrency(
          12,
          intl,
          currencyCode,
          0,
        )}
      />

      <div className="relative py-3">
        <InvoicesFilterToolbar
          totalCount={firstPageMeta?.total ?? invoices.length}
          dueDateValue={filters.dueDate}
          issuedDateValue={filters.issuedDate}
          statusValue={filters.status ?? []}
          searchValue={filters.search ?? ""}
          onDueDateChange={updateDueDate}
          onIssuedDateChange={updateIssuedDate}
          onStatusChange={updateStatus}
          onSearchChange={updateSearch}
        />
      </div>

      {isPending && <ListSkeleton />}

      {!isPending && !isError && (
        <>
          {invoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
              <p className="text-base font-medium text-gray-700">
                {filters.search?.trim()
                  ? intl.formatMessage({ id: "invoices.noSearchResults" })
                  : hasActiveFilters
                    ? intl.formatMessage({ id: "invoices.noItems" })
                    : intl.formatMessage({ id: "invoices.emptyState" })}
              </p>

              {!hasActiveFilters && !filters.search?.trim() && (
                <p className="mt-2 max-w-md text-sm text-gray-500">
                  {intl.formatMessage({ id: "invoices.emptyStateHint" })}
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="relative grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 min-[2500px]:grid-cols-4 gap-4">
                {invoices.map((inv) => (
                  <ListingItemCard
                    key={inv.id}
                    variant="invoice"
                    className="h-[148px] min-h-[148px] border border-gray-200 transition-shadow duration-150 hover:shadow-[0_4px_12px_rgba(15,23,42,0.1)]"
                    status={inv.status}
                    statusLabel={inv.statusLabel}
                    lastActiveAt=""
                    lastActiveLabel=""
                    clientId={inv.clientId}
                    clientStatus={inv.clientStatus}
                    clientStatusLabel={inv.clientStatusLabel}
                    clientName={inv.clientName}
                    clientTitleKey={inv.clientTitleKey ?? 0}
                    clientTitleValue={inv.clientTitle ?? ""}
                    propertyLine={invoiceListCardPropertyLine(inv, intl)}
                    scheduleLine={invoiceListCardScheduleLine(inv)}
                    clientEmail={inv.clientEmail?.trim() || undefined}
                    invoiceNumber={inv.invoiceNumberDisplay}
                    amountDisplay={formatInvoiceListBalanceAmount(
                      inv,
                      intl,
                      currencyCode,
                    )}
                    actions={
                      showCardMenu ? (
                        <InvoiceListCardMenu
                          invoice={inv}
                          isRTL={isRTL}
                          canSend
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
                      ) : undefined
                    }
                    onClick={
                      canOpenInvoice
                        ? () => handleInvoiceClick(inv)
                        : undefined
                    }
                  />
                ))}
              </div>

              <div ref={loadMoreRef} className="h-4 shrink-0" aria-hidden />

              {isFetchingNextPage && (
                <p className="text-center text-sm text-gray-500 py-2">
                  {intl.formatMessage({ id: "invoices.loadingMore" })}
                </p>
              )}
            </>
          )}
        </>
      )}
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
