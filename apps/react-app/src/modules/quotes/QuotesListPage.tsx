import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import {
  ListingItemCard,
  ListPagePrimaryActionButton,
  SyncfusionButton,
} from "@jadwalh-field/ui";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { QuotesFilterToolbar } from "./components/QuotesFilterToolbar";
import { QuoteListCardMenu } from "./components/QuoteListCardMenu";
import { QuoteDeleteConfirmationModal } from "./components/QuoteDeleteConfirmationModal";
import {
  QuotesStatsRow,
  type QuotesOverviewItem,
} from "./components/QuotesStatsRow";
import type { QuoteListItem, QuotesFilters } from "./types";
import {
  useInfiniteQuotes,
  mergeQuoteListStats,
  useDeleteQuoteMutation,
  useSendQuoteMutation,
  useConvertQuoteToJobMutation,
} from "@/services";
import { useGetAllTeamMembers } from "@/services/team-service";
import { useHasPermission } from "@/hooks/usePermission";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { ListSkeleton } from "../clients/components/cardList/ListSkeleton";
import {
  buildDatePeriodApiParams,
  datePeriodFilterIsActive,
  getQuoteOverviewStatusConfig,
  getQuoteListStatusFilterOptionsWithCounts,
  QUOTES_LIST_PAGE_LIMIT,
  parseDatePeriodFromSearchParams,
  resolveQuoteListStatusApiIds,
  writeDatePeriodToSearchParams,
} from "./quote-list-filters";
import {
  formatQuoteListTotalAmount,
  quoteListCardCreatedDateLine,
  quoteListCardPropertyLine,
} from "./quote-list-card-display";
import { getProfileData } from "@/store/profile.slice";
import {
  DUMMY_QUOTES,
  DUMMY_QUOTES_METRICS,
  DUMMY_QUOTES_STATS,
  USE_QUOTES_DUMMY_DATA,
  filterDummyQuotes,
} from "./quote-dummy-data";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_PARAM_DATE = "created_date";
const SEARCH_PARAM_DATE_START = "created_date_start";
const SEARCH_PARAM_DATE_END = "created_date_end";
const SEARCH_PARAM_STATUS = "status";
const SEARCH_PARAM_SALESPERSON = "salesperson";
const SEARCH_PARAM_PAGE = "page";

export function QuotesListPage() {
  const intl = useIntl();
  const isRTL = intl.locale.startsWith("ar");
  const profileData = useSelector(getProfileData);
  const currencyCode = profileData?.currency ?? "";
  const dateFormat = profileData?.regional_settings?.date_format;
  const locale = intl.locale.startsWith("ar") ? "ar" : "en";

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [deleteConfirmQuoteId, setDeleteConfirmQuoteId] = useState<number | null>(
    null,
  );
  const [sendingQuoteId, setSendingQuoteId] = useState<number | null>(null);
  const [convertingQuoteId, setConvertingQuoteId] = useState<number | null>(null);

  const hasShow = useHasPermission("clients.service_requests.show");
  const hasView = useHasPermission("clients.service_requests.view");
  const canOpenQuote = hasShow || hasView;
  const hasStore = useHasPermission("clients.service_requests.store");

  const { data: teamMembers = [] } = useGetAllTeamMembers();

  const salespersonOptions = useMemo(
    () => [
      {
        value: "",
        label: intl.formatMessage({ id: "quotes.filter.salespersonAll" }),
      },
      ...teamMembers.map((member) => ({
        value: String(member.id),
        label:
          member.name?.trim() || member.email?.trim() || String(member.id),
      })),
    ],
    [intl, teamMembers],
  );

  const [dummyQuotes, setDummyQuotes] = useState(DUMMY_QUOTES);

  const filters: QuotesFilters = useMemo(
    () => ({
      search: searchParams.get(SEARCH_PARAM_SEARCH) ?? "",
      date: parseDatePeriodFromSearchParams(
        SEARCH_PARAM_DATE,
        SEARCH_PARAM_DATE_START,
        SEARCH_PARAM_DATE_END,
        searchParams,
      ),
      status: searchParams.get(SEARCH_PARAM_STATUS) ?? "",
      salesperson: searchParams.get(SEARCH_PARAM_SALESPERSON) ?? "",
    }),
    [searchParams],
  );

  const apiParams = useMemo(() => {
    const dateParams = buildDatePeriodApiParams("created_date", filters.date);
    const searchTrim = filters.search?.trim();
    const statusIds = filters.status?.trim()
      ? resolveQuoteListStatusApiIds([filters.status])
      : [];
    const salespersonNum = Number(filters.salesperson);

    return {
      limit: QUOTES_LIST_PAGE_LIMIT,
      search: searchTrim || undefined,
      created_date: dateParams.created_date,
      created_date_start: dateParams.created_date_start,
      created_date_end: dateParams.created_date_end,
      status: statusIds.length ? statusIds : undefined,
      salesperson:
        Number.isFinite(salespersonNum) && salespersonNum > 0
          ? salespersonNum
          : undefined,
    };
  }, [filters]);

  const {
    data,
    isPending: isApiPending,
    isError: isApiError,
    error: apiError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuotes(apiParams, { enabled: !USE_QUOTES_DUMMY_DATA });

  const isPending = USE_QUOTES_DUMMY_DATA ? false : isApiPending;
  const isError = USE_QUOTES_DUMMY_DATA ? false : isApiError;
  const error = apiError;

  const apiQuotes: QuoteListItem[] = useMemo(
    () => data?.pages.flatMap((p) => p.data) ?? [],
    [data?.pages],
  );

  const quotes: QuoteListItem[] = useMemo(() => {
    if (!USE_QUOTES_DUMMY_DATA) return apiQuotes;
    return filterDummyQuotes(dummyQuotes, {
      search: filters.search,
      status: filters.status,
      salesperson: filters.salesperson,
    });
  }, [apiQuotes, dummyQuotes, filters.search, filters.status, filters.salesperson]);

  const firstPageMeta = USE_QUOTES_DUMMY_DATA
    ? { total: quotes.length, current_page: 1, last_page: 1 }
    : data?.pages?.[0]?.meta;
  const firstPageStats = USE_QUOTES_DUMMY_DATA
    ? DUMMY_QUOTES_STATS
    : data?.pages?.[0]?.stats;
  const firstPageMetrics = USE_QUOTES_DUMMY_DATA
    ? DUMMY_QUOTES_METRICS
    : data?.pages?.[0]?.metrics;

  const listStats = useMemo(
    () => mergeQuoteListStats(firstPageStats),
    [firstPageStats],
  );

  const statusFilterOptions = useMemo(
    () => getQuoteListStatusFilterOptionsWithCounts(intl, listStats),
    [intl, listStats],
  );

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (USE_QUOTES_DUMMY_DATA) return;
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
      !!filters.status?.trim() ||
      !!filters.salesperson?.trim() ||
      datePeriodFilterIsActive(filters.date),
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

  const updateDate = useCallback(
    (value: QuotesFilters["date"]) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete(SEARCH_PARAM_PAGE);
          writeDatePeriodToSearchParams(
            SEARCH_PARAM_DATE,
            SEARCH_PARAM_DATE_START,
            SEARCH_PARAM_DATE_END,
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
    (value: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete(SEARCH_PARAM_PAGE);
          if (!value.trim()) next.delete(SEARCH_PARAM_STATUS);
          else next.set(SEARCH_PARAM_STATUS, value);
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    },
    [setSearchParams],
  );

  const updateSalesperson = useCallback(
    (value: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete(SEARCH_PARAM_PAGE);
          if (!value.trim()) next.delete(SEARCH_PARAM_SALESPERSON);
          else next.set(SEARCH_PARAM_SALESPERSON, value);
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    },
    [setSearchParams],
  );

  const overviewItems = useMemo((): QuotesOverviewItem[] => {
    return getQuoteOverviewStatusConfig().map((row) => ({
      labelKey: row.labelKey,
      count: row.countFromStats(listStats),
      dotColor: row.dotColor,
      onClick: () => updateStatus(row.filterValue),
    }));
  }, [listStats, updateStatus]);

  const deleteQuoteMutation = useDeleteQuoteMutation();
  const sendQuoteMutation = useSendQuoteMutation();
  const convertQuoteMutation = useConvertQuoteToJobMutation();

  const handleQuoteClick = (quote: QuoteListItem) => {
    if (!canOpenQuote) return;
    navigate(`/quotes/${quote.id}`, { state: { quote } });
  };

  const handleNewQuote = () => {
    navigate("/quotes/new");
  };

  const handleTemplates = () => {
    navigate("/quotes/templates");
  };

  const handleSendQuote = useCallback(
    (quote: QuoteListItem) => {
      if (USE_QUOTES_DUMMY_DATA) {
        toast.success(intl.formatMessage({ id: "quotes.form.sendSuccess" }));
        return;
      }
      setSendingQuoteId(quote.id);
      sendQuoteMutation.mutate(quote.id, {
        onSuccess: () => {
          toast.success(intl.formatMessage({ id: "quotes.form.sendSuccess" }));
        },
        onError: (err: unknown) => {
          const msg = getBackendErrorMessage(err);
          if (msg) toast.error(msg);
        },
        onSettled: () => setSendingQuoteId(null),
      });
    },
    [intl, sendQuoteMutation],
  );

  const handleConvertQuote = useCallback(
    (quote: QuoteListItem) => {
      if (USE_QUOTES_DUMMY_DATA) {
        toast.success(
          intl.formatMessage({ id: "quotes.form.convertSuccess" }),
        );
        return;
      }
      setConvertingQuoteId(quote.id);
      convertQuoteMutation.mutate(quote.id, {
        onSuccess: (result) => {
          toast.success(
            intl.formatMessage({ id: "quotes.form.convertSuccess" }),
          );
          if (result.jobId) {
            navigate(`/jobs/${result.jobId}`);
          }
        },
        onError: (err: unknown) => {
          const msg = getBackendErrorMessage(err);
          if (msg) toast.error(msg);
        },
        onSettled: () => setConvertingQuoteId(null),
      });
    },
    [convertQuoteMutation, intl, navigate],
  );

  const handleDeleteQuote = useCallback((quote: QuoteListItem) => {
    setDeleteConfirmQuoteId(quote.id);
  }, []);

  const handleOpenInNewTab = useCallback((quote: QuoteListItem) => {
    window.open(
      `${window.location.origin}/quotes/${quote.id}`,
      "_blank",
      "noopener,noreferrer",
    );
  }, []);

  const handleDeleteConfirm = useCallback(() => {
    if (deleteConfirmQuoteId == null) return;
    if (USE_QUOTES_DUMMY_DATA) {
      setDummyQuotes((prev) =>
        prev.filter((q) => q.id !== deleteConfirmQuoteId),
      );
      toast.success(intl.formatMessage({ id: "quotes.form.deleteSuccess" }));
      setDeleteConfirmQuoteId(null);
      return;
    }
    deleteQuoteMutation.mutate(deleteConfirmQuoteId, {
      onSuccess: () => {
        toast.success(intl.formatMessage({ id: "quotes.form.deleteSuccess" }));
        setDeleteConfirmQuoteId(null);
      },
      onError: (err: unknown) => {
        const msg = getBackendErrorMessage(err);
        if (msg) toast.error(msg);
      },
    });
  }, [deleteConfirmQuoteId, deleteQuoteMutation, intl]);

  const showCardMenu = hasStore || canOpenQuote;

  if (isError) {
    return (
      <div className="relative flex flex-col gap-6 min-h-0 isolate mt-6 p-4">
        <div className="relative flex flex-wrap items-center justify-between gap-4 shrink-0">
          <h1 className="text-[18px] font-semibold text-foreground">
            {intl.formatMessage({ id: "quotes.title" })}
          </h1>
          {hasStore && (
            <div className="flex flex-wrap items-center gap-2">
              <SyncfusionButton variant="secondary" onClick={handleTemplates}>
                {intl.formatMessage({ id: "quotes.templates" })}
              </SyncfusionButton>
              <ListPagePrimaryActionButton
                onClick={handleNewQuote}
                label={intl.formatMessage({ id: "quotes.newQuote" })}
              />
            </div>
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
          {intl.formatMessage({ id: "quotes.title" })}
        </h1>
        {hasStore && (
          <div className="flex flex-wrap items-center gap-2">
            <SyncfusionButton variant="secondary" onClick={handleTemplates}>
              {intl.formatMessage({ id: "quotes.templates" })}
            </SyncfusionButton>
            <ListPagePrimaryActionButton
              onClick={handleNewQuote}
              label={intl.formatMessage({ id: "quotes.newQuote" })}
            />
          </div>
        )}
      </div>

      <div className="w-[110%] bg-[#E5E7EB] h-[1px] relative" />

      <QuotesStatsRow
        overviewItems={overviewItems}
        periodLabel={intl.formatMessage({ id: "jobs.periodPast30Days" })}
        metrics={firstPageMetrics}
      />

      <div className="relative py-3">
        <QuotesFilterToolbar
          totalCount={firstPageMeta?.total ?? quotes.length}
          dateValue={filters.date}
          statusValue={filters.status}
          searchValue={filters.search}
          salespersonValue={filters.salesperson}
          salespersonOptions={salespersonOptions}
          statusOptions={statusFilterOptions}
          onDateChange={updateDate}
          onStatusChange={updateStatus}
          onSearchChange={updateSearch}
          onSalespersonChange={updateSalesperson}
        />
      </div>

      {isPending && <ListSkeleton />}

      {!isPending && !isError && (
        <>
          {quotes.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
              <p className="text-base font-medium text-gray-700">
                {filters.search?.trim()
                  ? intl.formatMessage({ id: "quotes.noSearchResults" })
                  : hasActiveFilters
                    ? intl.formatMessage({ id: "quotes.noItems" })
                    : intl.formatMessage({ id: "quotes.emptyState" })}
              </p>
              {!hasActiveFilters && !filters.search?.trim() && (
                <p className="mt-2 max-w-md text-sm text-gray-500">
                  {intl.formatMessage({ id: "quotes.emptyStateHint" })}
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="relative grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 min-[2500px]:grid-cols-4 gap-4">
                {quotes.map((quote) => (
                  <ListingItemCard
                    key={quote.id}
                    variant="quote"
                    className="h-[148px] min-h-[148px] border border-gray-200 transition-shadow duration-150 hover:shadow-[0_4px_12px_rgba(15,23,42,0.1)]"
                    status={quote.status}
                    statusLabel={quote.statusLabel}
                    lastActiveAt=""
                    lastActiveLabel=""
                    clientId={quote.clientId}
                    clientStatus={quote.clientStatus}
                    clientStatusLabel={quote.clientStatusLabel}
                    clientName={quote.clientName}
                    clientTitleKey={quote.clientTitleKey ?? 0}
                    clientTitleValue={quote.clientTitle ?? ""}
                    quoteTitle={quote.quoteTitle}
                    propertyLine={quoteListCardPropertyLine(quote, intl)}
                    amountDisplay={formatQuoteListTotalAmount(
                      quote,
                      intl,
                      currencyCode,
                    )}
                    createdDateLine={quoteListCardCreatedDateLine(
                      quote,
                      dateFormat,
                      locale,
                    )}
                    actions={
                      showCardMenu ? (
                        <QuoteListCardMenu
                          quote={quote}
                          isRTL={isRTL}
                          canSend={hasStore}
                          canConvert={hasStore}
                          canDelete={hasStore}
                          canOpen={canOpenQuote}
                          onSend={handleSendQuote}
                          onConvert={handleConvertQuote}
                          onDelete={handleDeleteQuote}
                          onOpenInNewTab={handleOpenInNewTab}
                          isSending={
                            sendingQuoteId === quote.id &&
                            sendQuoteMutation.isPending
                          }
                          isConverting={
                            convertingQuoteId === quote.id &&
                            convertQuoteMutation.isPending
                          }
                        />
                      ) : undefined
                    }
                    onClick={
                      canOpenQuote ? () => handleQuoteClick(quote) : undefined
                    }
                  />
                ))}
              </div>

              <div ref={loadMoreRef} className="h-4 shrink-0" aria-hidden />

              {isFetchingNextPage && (
                <p className="text-center text-sm text-gray-500 py-2">
                  {intl.formatMessage({ id: "quotes.loadingMore" })}
                </p>
              )}
            </>
          )}
        </>
      )}

      <QuoteDeleteConfirmationModal
        isOpen={deleteConfirmQuoteId != null}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteConfirmQuoteId(null)}
        confirmDisabled={deleteQuoteMutation.isPending}
      />
    </div>
  );
}
