import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  EmptyState,
  DeleteConfirmationModal,
  ListPagePrimaryActionButton,
} from "@jadwalh-field/ui";
import { CreditNotesFilterToolbar } from "./CreditNotesFilterToolbar";
import type { CreditNoteListItem } from "./types";
import { useCreditNotesList } from "@/services/credit-notes-service";
import {
  buildDatePeriodApiParams,
  datePeriodFilterIsActive,
  parseDatePeriodFromSearchParams,
  writeDatePeriodToSearchParams,
  type InvoiceDatePeriodFilter,
} from "@/modules/invoices/invoice-list-filters";
import { getProfileData } from "@/store/profile.slice";
import { formatAmountWithProfileCurrency } from "@/utils/profile-currency";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_PARAM_CLIENT = "client";
const SEARCH_PARAM_ISSUE_DATE = "issue_date";
const SEARCH_PARAM_ISSUE_DATE_START = "issue_date_start";
const SEARCH_PARAM_ISSUE_DATE_END = "issue_date_end";
const SEARCH_PARAM_PAGE = "page";
const PAGE_LIMIT = 20;

export function CreditNotesListPage() {
  const intl = useIntl();
  const isRTL = intl.locale.startsWith("ar");
  const navigate = useNavigate();
  const profileData = useSelector(getProfileData);
  const currencyCode = profileData?.currency ?? "";

  const [searchParams, setSearchParams] = useSearchParams();
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [accumulated, setAccumulated] = useState<CreditNoteListItem[]>([]);

  const search = searchParams.get(SEARCH_PARAM_SEARCH) ?? "";
  const clientFilter = searchParams.get(SEARCH_PARAM_CLIENT) ?? "";
  const currentPage = Math.max(
    1,
    Number.parseInt(searchParams.get(SEARCH_PARAM_PAGE) ?? "1", 10) || 1,
  );

  const issueDate: InvoiceDatePeriodFilter = useMemo(
    () =>
      parseDatePeriodFromSearchParams(
        SEARCH_PARAM_ISSUE_DATE,
        SEARCH_PARAM_ISSUE_DATE_START,
        SEARCH_PARAM_ISSUE_DATE_END,
        searchParams,
      ),
    [searchParams],
  );

  const apiParams = useMemo(() => {
    const issued = buildDatePeriodApiParams("issue_date", issueDate);
    const searchTrim = search?.trim();
    return {
      page: currentPage,
      limit: PAGE_LIMIT,
      search: searchTrim || undefined,
      client: clientFilter ? Number(clientFilter) : undefined,
      issue_date: issued.issue_date,
      issue_date_start: issued.issue_date_start,
      issue_date_end: issued.issue_date_end,
    };
  }, [currentPage, search, clientFilter, issueDate]);

  const filtersKey = useMemo(
    () => `${search}|${clientFilter}|${JSON.stringify(issueDate)}`,
    [search, clientFilter, issueDate],
  );

  const prevFiltersKey = useRef(filtersKey);

  useEffect(() => {
    if (prevFiltersKey.current !== filtersKey) {
      prevFiltersKey.current = filtersKey;
      setAccumulated([]);
    }
  }, [filtersKey]);

  const { data, isPending, isError, error, isFetching } =
    useCreditNotesList(apiParams);

  useEffect(() => {
    if (!data?.data) return;
    if (currentPage <= 1) {
      setAccumulated(data.data);
    } else {
      setAccumulated((prev) => {
        const existingIds = new Set(prev.map((v) => v.id));
        const newItems = data.data.filter((v) => !existingIds.has(v.id));
        return newItems.length > 0 ? [...prev, ...newItems] : prev;
      });
    }
  }, [data, currentPage]);

  const allCreditNotes = accumulated;

  const meta = data?.meta;
  const totalPages = meta?.last_page ?? 1;
  const totalRecords = meta?.total ?? 0;
  const hasMore = currentPage < totalPages;

  const hasActiveFilters = useMemo(
    () =>
      !!search.trim() || !!clientFilter || datePeriodFilterIsActive(issueDate),
    [search, clientFilter, issueDate],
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

  const updateClient = useCallback(
    (value: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete(SEARCH_PARAM_PAGE);
          if (!value) next.delete(SEARCH_PARAM_CLIENT);
          else next.set(SEARCH_PARAM_CLIENT, value);
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    },
    [setSearchParams],
  );

  const updateIssueDate = useCallback(
    (value: InvoiceDatePeriodFilter) => {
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

  const loadMore = useCallback(() => {
    if (!hasMore || isFetching) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set(SEARCH_PARAM_PAGE, String(currentPage + 1));
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  }, [hasMore, isFetching, currentPage, setSearchParams]);

  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore]);

  const handleCreditNoteClick = (item: CreditNoteListItem) => {
    navigate(`/credit-notes/${item.id}`);
  };

  const handleInvoiceClick = (item: CreditNoteListItem) => {
    if (item.invoiceId) {
      navigate(`/invoices/${item.invoiceId}`);
    }
  };

  const handleClientClick = (item: CreditNoteListItem) => {
    if (item.clientId) {
      navigate(`/clients/${item.clientId}`);
    }
  };

  const handleEdit = (item: CreditNoteListItem) => {
    navigate(`/credit-notes/${item.id}/edit`);
  };

  const handleDelete = (item: CreditNoteListItem) => {
    setDeleteConfirmId(item.id);
  };

  const handleDeleteConfirm = useCallback(() => {
    setDeleteConfirmId(null);
  }, []);

  const formatAmount = (item: CreditNoteListItem) => {
    if (item.amountDisplay) return item.amountDisplay;
    if (item.amount != null) {
      return formatAmountWithProfileCurrency(item.amount, intl, currencyCode);
    }
    return "\u2014";
  };

  if (isError) {
    return (
      <div className="relative flex flex-col gap-6 min-h-0 isolate mt-6 p-4">
        <div className="relative flex flex-wrap items-center justify-between gap-4 shrink-0">
          <h1 className="text-[18px] font-semibold text-foreground">
            {intl.formatMessage({ id: "sidebar.creditNotes" })}
          </h1>
          <ListPagePrimaryActionButton
            label={intl.formatMessage({ id: "creditNotes.newCreditNote" })}
            onClick={() => navigate("/credit-notes/new")}
          />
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
          {intl.formatMessage({ id: "sidebar.creditNotes" })}
        </h1>

        <ListPagePrimaryActionButton
          label={intl.formatMessage({ id: "creditNotes.newCreditNote" })}
          onClick={() => navigate("/credit-notes/new")}
        />
      </div>

      <div className="w-[110%] bg-[#E5E7EB] h-[1px] relative" />

      <div className="relative py-3">
        <CreditNotesFilterToolbar
          searchValue={search}
          clientValue={clientFilter}
          issueDateValue={issueDate}
          onSearchChange={updateSearch}
          onClientChange={updateClient}
          onIssueDateChange={updateIssueDate}
        />
      </div>

      {isPending && allCreditNotes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
          <p className="text-sm text-gray-500">
            {intl.formatMessage({ id: "creditNotes.loading" })}
          </p>
        </div>
      ) : allCreditNotes.length === 0 ? (
        <EmptyState
          message={
            hasActiveFilters
              ? intl.formatMessage({ id: "creditNotes.noResults" })
              : intl.formatMessage({ id: "creditNotes.emptyState" })
          }
          hint={
            hasActiveFilters
              ? intl.formatMessage({ id: "creditNotes.noResultsHint" })
              : intl.formatMessage({ id: "creditNotes.emptyStateHint" })
          }
        />
      ) : (
        <div className="flex flex-col gap-2">
          {allCreditNotes.map((item) => (
            <article
              key={item.id}
              className=" flex items-center justify-between w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 shadow-sm"
            >
              <div className={`mt-1.5 flex flex-col items-start gap-3`}>
                <button
                  type="button"
                  onClick={() => handleCreditNoteClick(item)}
                  className={`text-xs font-semibold text-[#111827] hover:underline cursor-pointer bg-transparent border-none p-0 ${isRTL ? "text-end" : "text-start"}`}
                >
                  {item.creditNoteNumber}
                </button>

                <span
                  className="text-xs text-[#6B7280] min-w-0 truncate"
                  dir="auto"
                >
                  {item.clientId ? (
                    <button
                      type="button"
                      onClick={() => handleClientClick(item)}
                      className="w-fit truncate cursor-pointer font-medium text-[#111827] hover:underline"
                    >
                      {item.clientTitle ? `${item.clientTitle} ` : ""}{" "}
                      {item.clientName || "\u2014"}
                    </button>
                  ) : (
                    item.clientName || "\u2014"
                  )}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#6B7280] whitespace-nowrap">
                    {item.issueDate || "\u2014"}
                  </span>
                  {item.invoiceId ? (
                    <button
                      type="button"
                      onClick={() => handleInvoiceClick(item)}
                      className="w-fit truncate cursor-pointer text-xs text-[#6B7280] whitespace-nowrap hover:underline"
                    >
                      {item.invoiceNumber || "\u2014"}
                    </button>
                  ) : (
                    <span className="text-xs text-[#6B7280] whitespace-nowrap">
                      {item.invoiceNumber || "\u2014"}
                    </span>
                  )}
                </div>
              </div>
              <div
                className={`flex flex-col items-center justify-between gap-3`}
              >
                <span className="text-sm font-semibold text-[#111827] whitespace-nowrap">
                  {formatAmount(item)}
                </span>

                <div className={`flex items-center gap-2 shrink-0`}>
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    className="text-xs font-medium text-[#111827] hover:underline cursor-pointer bg-transparent border-none p-0"
                  >
                    {intl.formatMessage({ id: "creditNotes.action.edit" })}
                  </button>
                  <span className="text-gray-300">|</span>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="text-xs font-medium text-[#111827] hover:underline cursor-pointer bg-transparent border-none p-0"
                  >
                    {intl.formatMessage({ id: "creditNotes.action.delete" })}
                  </button>
                </div>
              </div>
            </article>
          ))}

          {hasMore && (
            <div
              ref={sentinelRef}
              className="flex items-center justify-center py-4"
            >
              {isFetching && (
                <p className="text-sm text-gray-500">
                  {intl.formatMessage({ id: "creditNotes.loading" })}
                </p>
              )}
            </div>
          )}

          {!hasMore && allCreditNotes.length > 0 && (
            <p className="text-center text-sm text-gray-400 py-2">
              {intl.formatMessage({ id: "creditNotes.endOfList" })}
            </p>
          )}

          {allCreditNotes.length > 0 && (
            <p className="flex items-center justify-center gap-2 text-sm text-[#6B7280] py-2">
              <span className="font-medium">{totalRecords}</span>
              {intl.formatMessage({ id: "creditNotes.total" })}
            </p>
          )}
        </div>
      )}

      <DeleteConfirmationModal
        isOpen={deleteConfirmId !== null}
        title={intl.formatMessage({ id: "creditNotes.deleteConfirmTitle" })}
        message={intl.formatMessage({ id: "creditNotes.deleteConfirmMessage" })}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteConfirmId(null)}
        confirmLabel={intl.formatMessage({
          id: "creditNotes.action.confirmDelete",
        })}
        cancelLabel={intl.formatMessage({ id: "creditNotes.action.cancel" })}
      />
    </div>
  );
}
