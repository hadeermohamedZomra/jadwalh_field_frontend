import { useCallback, useEffect, useMemo, useRef } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { ListingItemCard, ListPagePrimaryActionButton } from "@jadwalh-field/ui";
import { useNavigate, useSearchParams } from "react-router-dom";
import { InvoicesFilterToolbar } from "./components/InvoicesFilterToolbar";
import { InvoicesStatsRow, type InvoicesOverviewItem } from "./components/InvoicesStatsRow";
import type { InvoiceListItem, InvoicesFilters } from "./types";
import { useInfiniteInvoices, mergeInvoiceListStats } from "@/services";
import { useHasPermission } from "@/hooks/usePermission";
import { ListSkeleton } from "../clients/components/cardList/ListSkeleton";
import { getEnumsData } from "@/store/enums.slice";
import {
  getInvoiceStatusFilterOptionsFromEnums,
  InvoiceStatusEnum,
} from "./invoice-status";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_PARAM_DATE = "date";
const SEARCH_PARAM_STATUS = "status";
const SEARCH_PARAM_PAGE = "page";

const MIN_SEARCH_LENGTH = 1;

function invoiceAmountDisplay(
  inv: InvoiceListItem,
  intl: ReturnType<typeof useIntl>,
): string | undefined {
  const formatted = inv.balanceDisplay?.trim();
  if (formatted) return formatted;

  const amount = inv.totalAmount ?? inv.balanceAmount;
  if (amount == null || !Number.isFinite(amount)) {
    return undefined;
  }
  return `${intl.formatNumber(amount, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${intl.formatMessage({ id: "jobs.currencySar" })}`;
}

/** Primary subtitle under client name (subject or first line item). */
function invoiceCardServiceLine(inv: InvoiceListItem): string | undefined {
  const subject = inv.subject?.trim();
  if (subject) return subject;
  const first = inv.lineItems?.[0]?.title?.trim();
  return first || undefined;
}

function invoiceListDateLine(
  inv: InvoiceListItem,
  intl: ReturnType<typeof useIntl>,
): string | undefined {
  if (inv.createdAt?.trim()) {
    return `${intl.formatMessage({ id: "invoices.listCardIssued" })} ${inv.createdAt.trim()}`;
  }
  const dueLabel = inv.dueDate?.trim() || inv.paymentTermLabel?.trim();
  if (dueLabel) {
    return `${intl.formatMessage({ id: "invoices.dueLabel" })} ${dueLabel}`;
  }
  return undefined;
}

export function InvoicesListPage() {
  const intl = useIntl();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const enumsData = useSelector(getEnumsData);

  const statusFilterOptions = useMemo(
    () => getInvoiceStatusFilterOptionsFromEnums(enumsData?.enums),
    [enumsData?.enums],
  );

  const hasShow = useHasPermission("clients.invoices.show");
  const hasView = useHasPermission("clients.invoices.view");
  const canOpenInvoice = hasShow || hasView;
  const hasStore = useHasPermission("clients.invoices.store");

  const filters: InvoicesFilters = useMemo(
    () => ({
      search: searchParams.get(SEARCH_PARAM_SEARCH) ?? "",
      date: searchParams.get(SEARCH_PARAM_DATE) ?? "",
      status: searchParams.getAll(SEARCH_PARAM_STATUS).filter(Boolean),
    }),
    [searchParams],
  );

  const apiParams = useMemo(
    () => ({
      search:
        (filters.search?.trim().length ?? 0) >= MIN_SEARCH_LENGTH
          ? filters.search!.trim()
          : undefined,
      date: filters.date || undefined,
      status: filters.status?.length
        ? filters.status.map(Number).filter((n) => !Number.isNaN(n))
        : undefined,
    }),
    [filters.search, filters.date, filters.status],
  );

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
      (filters.search?.trim()?.length ?? 0) >= MIN_SEARCH_LENGTH ||
      (filters.status?.length ?? 0) > 0 ||
      !!filters.date?.trim(),
    [filters.search, filters.status, filters.date],
  );

  const updateFilter = useCallback(
    (key: keyof InvoicesFilters, value: string | string[]) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete(SEARCH_PARAM_PAGE);
          if (key === "status") {
            next.delete(SEARCH_PARAM_STATUS);
            const arr = value as string[];
            arr.forEach((v) => v && next.append(SEARCH_PARAM_STATUS, v));
          } else {
            const param =
              key === "search" ? SEARCH_PARAM_SEARCH : SEARCH_PARAM_DATE;
            const str = value as string;
            if (str === undefined || str === "") next.delete(param);
            else next.set(param, str);
          }
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    },
    [setSearchParams],
  );

  const firstPageStats = data?.pages?.[0]?.stats;
  const listStats = useMemo(
    () => mergeInvoiceListStats(firstPageStats),
    [firstPageStats],
  );

  const overviewItems = useMemo((): InvoicesOverviewItem[] => {
    return [
      {
        labelKey: "invoices.stats.pastDue",
        count: listStats.past_due,
        dotColor: "#EF4444",
        onClick: () =>
          updateFilter("status", [String(InvoiceStatusEnum.Overdue)]),
      },
      {
        labelKey: "invoices.stats.sentNotDue",
        count: listStats.sent_not_due,
        dotColor: "#EAB308",
        onClick: () =>
          updateFilter("status", [String(InvoiceStatusEnum.Sent)]),
      },
      {
        labelKey: "invoices.stats.draft",
        count: listStats.draft,
        dotColor: "#3B82F6",
        onClick: () =>
          updateFilter("status", [String(InvoiceStatusEnum.Draft)]),
      },
    ];
  }, [listStats, updateFilter]);

  const handleInvoiceClick = (inv: InvoiceListItem) => {
    if (!canOpenInvoice) return;
    navigate(`/invoices/${inv.id}`, { state: { invoice: inv } });
  };

  const handleNewInvoice = () => {
    navigate("/invoices/new");
  };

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
        minHeight={160}
      />

      <div className="relative py-3">
        <InvoicesFilterToolbar
          totalCount={firstPageMeta?.total ?? invoices.length}
          dateValue={filters.date ?? ""}
          statusValue={filters.status ?? []}
          searchValue={filters.search ?? ""}
          statusOptions={statusFilterOptions}
          onDateChange={(value) => updateFilter("date", value)}
          onStatusChange={(value) => updateFilter("status", value)}
          onSearchChange={(value) => updateFilter("search", value)}
        />
      </div>

      {isPending && <ListSkeleton />}
      {!isPending && !isError && (
        <>
          {invoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
              <p className="text-base font-medium text-gray-700">
                {(filters.search?.trim().length ?? 0) >= MIN_SEARCH_LENGTH
                  ? intl.formatMessage({ id: "invoices.noSearchResults" })
                  : hasActiveFilters
                    ? intl.formatMessage({ id: "invoices.noItems" })
                    : intl.formatMessage({ id: "invoices.emptyState" })}
              </p>
              {!hasActiveFilters &&
                (filters.search?.trim().length ?? 0) < MIN_SEARCH_LENGTH && (
                  <p className="mt-2 max-w-md text-sm text-gray-500">
                    {intl.formatMessage({ id: "invoices.emptyStateHint" })}
                  </p>
                )}
            </div>
          ) : (
            <>
              <div className="relative grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 min-[2500px]:grid-cols-4 gap-4">
                {invoices.map((inv) => {
                  const clientName = inv.clientName.trim();
                  const clientDisplay = clientName
                    ? inv.clientTitle
                      ? `${inv.clientTitle} ${clientName}`
                      : clientName
                    : undefined;
                  return (
                    <ListingItemCard
                      key={inv.id}
                      variant="job"
                      className="h-[146px] min-h-[146px]"
                      status={inv.status}
                      statusLabel={inv.statusLabel}
                      clientStatus={inv.clientStatus}
                      clientStatusKey={inv.clientStatusKey}
                      clientStatusLabel={inv.clientStatusLabel}
                      lastActiveAt=""
                      lastActiveLabel=""
                      clientId={inv.clientId}
                      clientName={clientDisplay ?? ""}
                      companyName={inv.companyName}
                      addressFooterLabel={inv.propertyLine || undefined}
                      code={inv.invoiceNumberDisplay}
                      amountDisplay={invoiceAmountDisplay(inv, intl)}
                      title={invoiceCardServiceLine(inv)}
                      dateLine={invoiceListDateLine(inv, intl)}
                      onClick={
                        canOpenInvoice
                          ? () => handleInvoiceClick(inv)
                          : undefined
                      }
                    />
                  );
                })}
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
    </div>
  );
}
