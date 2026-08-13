import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import {
  EmptyState,
  DeleteConfirmationModal,
  ListPagePrimaryActionButton,
} from "@jadwalh-field/ui";
import { ReceiptVouchersFilterToolbar } from "./ReceiptVouchersFilterToolbar";
import { ReceiptVouchersListSkeleton } from "./components/skeletons/ReceiptVouchersListSkeleton";
import type { ReceiptVoucherListItem } from "./types";
import {
  useInfiniteReceiptVouchers,
  useDeleteReceiptVoucher,
} from "@/services/receipt-vouchers-service";
import { getProfileData } from "@/store/profile.slice";
import { formatAmountWithProfileCurrency } from "@/utils/profile-currency";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_PARAM_CLIENT = "client_id";
const SEARCH_PARAM_ISSUE_DATE = "issue_date";
const PAGE_LIMIT = 20;

export function ReceiptVouchersListPage() {
  const intl = useIntl();
  const isRTL = intl.locale.startsWith("ar");
  const navigate = useNavigate();
  const profileData = useSelector(getProfileData);
  const currencyCode = profileData?.currency ?? "";
  const currency = isRTL ? currencyCode.symbol : currencyCode.code;

  const [searchParams, setSearchParams] = useSearchParams();
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const deleteMutation = useDeleteReceiptVoucher(() => {
    void queryClient.invalidateQueries({
      queryKey: ["receipt-vouchers", "infinite"],
    });
    void queryClient.invalidateQueries({
      queryKey: ["receipt-vouchers", "list"],
    });
  });

  // Drop legacy `?page=` — pagination is infinite-scroll only now.
  useEffect(() => {
    if (!searchParams.has("page")) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("page");
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  }, [searchParams, setSearchParams]);

  const search = searchParams.get(SEARCH_PARAM_SEARCH) ?? "";
  const clientFilter = searchParams.get(SEARCH_PARAM_CLIENT) ?? "";
  const issueDate = searchParams.get(SEARCH_PARAM_ISSUE_DATE) ?? "";

  const apiParams = useMemo(() => {
    const searchTrim = search?.trim();
    return {
      limit: PAGE_LIMIT,
      search: searchTrim || undefined,
      client: clientFilter ? Number(clientFilter) : undefined,
      issue_date: issueDate || undefined,
    };
  }, [search, clientFilter, issueDate]);

  const {
    data,
    isPending,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useInfiniteReceiptVouchers(apiParams);

  const allVouchers: ReceiptVoucherListItem[] = useMemo(
    () => data?.pages.flatMap((p) => p.data) ?? [],
    [data?.pages],
  );

  const totalRecords = data?.pages?.[0]?.meta?.total ?? 0;
  const hasMore = !!hasNextPage;

  const hasActiveFilters = useMemo(
    () => !!search.trim() || !!clientFilter || !!issueDate,
    [search, clientFilter, issueDate],
  );

  const updateSearch = useCallback(
    (value: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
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
    (value: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (!value) next.delete(SEARCH_PARAM_ISSUE_DATE);
          else next.set(SEARCH_PARAM_ISSUE_DATE, value);
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    },
    [setSearchParams],
  );

  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const fetchInFlightRef = useRef(false);

  useEffect(() => {
    fetchInFlightRef.current = isFetchingNextPage;
  }, [isFetchingNextPage]);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasNextPage || isFetchingNextPage || isFetchNextPageError)
      return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        if (fetchInFlightRef.current) return;
        fetchInFlightRef.current = true;
        Promise.resolve(fetchNextPage()).finally(() => {
          fetchInFlightRef.current = false;
        });
      },
      { rootMargin: "100px", threshold: 0.1 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    allVouchers.length,
  ]);

  const handleVoucherClick = (item: ReceiptVoucherListItem) => {
    navigate(`/receipt-vouchers/${item.id}`);
  };

  const handleClientClick = (item: ReceiptVoucherListItem) => {
    if (item.clientId) {
      navigate(`/clients/${item.clientId}`);
    }
  };

  const handleEdit = (item: ReceiptVoucherListItem) => {
    navigate(`/receipt-vouchers/${item.id}/edit`);
  };

  const handleDelete = (item: ReceiptVoucherListItem) => {
    setDeleteConfirmId(item.id);
  };

  const handleDeleteConfirm = useCallback(() => {
    if (deleteConfirmId == null) return;
    const id = deleteConfirmId;
    setDeleteConfirmId(null);
    deleteMutation.mutate(id);
  }, [deleteMutation, deleteConfirmId]);

  const formatAmount = (item: ReceiptVoucherListItem) => {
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
            {intl.formatMessage({ id: "sidebar.receiptVouchers" })}
          </h1>
          <ListPagePrimaryActionButton
            label={intl.formatMessage({ id: "receiptVouchers.newVoucher" })}
            onClick={() => navigate("/receipt-vouchers/new")}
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
          {intl.formatMessage({ id: "sidebar.receiptVouchers" })}
        </h1>

        <ListPagePrimaryActionButton
          label={intl.formatMessage({ id: "receiptVouchers.newVoucher" })}
          onClick={() => navigate("/receipt-vouchers/new")}
        />
      </div>

      <div className="w-[110%] bg-[#E5E7EB] h-[1px] relative" />

      <div className="relative py-3">
        <ReceiptVouchersFilterToolbar
          searchValue={search}
          clientValue={clientFilter}
          issueDateValue={issueDate}
          onSearchChange={updateSearch}
          onClientChange={updateClient}
          onIssueDateChange={updateIssueDate}
        />
      </div>

      {isPending && allVouchers.length === 0 ? (
        <ReceiptVouchersListSkeleton />
      ) : allVouchers.length === 0 ? (
        <EmptyState
          message={
            hasActiveFilters
              ? intl.formatMessage({ id: "receiptVouchers.noResults" })
              : intl.formatMessage({ id: "receiptVouchers.emptyState" })
          }
          hint={
            hasActiveFilters
              ? intl.formatMessage({ id: "receiptVouchers.noResultsHint" })
              : intl.formatMessage({ id: "receiptVouchers.emptyStateHint" })
          }
        />
      ) : (
        <div className="flex flex-col gap-2">
          {allVouchers.map((item) => (
            <article
              key={item.id}
              className=" flex items-center justify-between w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 shadow-sm"
            >
              <div className={`mt-1.5 flex flex-col items-start gap-3`}>
                <button
                  type="button"
                  onClick={() => handleVoucherClick(item)}
                  className={`text-xs font-semibold text-[#111827] hover:underline cursor-pointer bg-transparent border-none p-0 ${isRTL ? "text-end" : "text-start"}`}
                >
                  {item.voucherNumber}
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
                      {item.clientTitleKey !== 0 ? `${item.clientTitle} ` : ""}{" "}
                      {item.clientName || "\u2014"}
                    </button>
                  ) : (
                    item.clientName || "\u2014"
                  )}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#6B7280] whitespace-nowrap">
                    {item.issuedDate || "\u2014"}
                  </span>
                  <span className="text-xs text-[#6B7280] whitespace-nowrap">
                    {intl.formatMessage({
                      id: "receiptVouchers.column.invoiceCount",
                    })}
                    : {item.invoiceCount}
                  </span>
                </div>
              </div>
              <div
                className={`flex flex-col items-center justify-between gap-3`}
              >
                <span className="text-sm font-semibold text-[#111827] whitespace-nowrap">
                  {` ${formatAmount(item)} ${currency}`}
                </span>

                <div className={`flex items-center gap-2 shrink-0`}>
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    className="text-xs font-medium text-[#111827] hover:underline cursor-pointer bg-transparent border-none p-0"
                  >
                    {intl.formatMessage({ id: "receiptVouchers.action.edit" })}
                  </button>
                  <span className="text-gray-300">|</span>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="text-xs font-medium text-[#111827] hover:underline cursor-pointer bg-transparent border-none p-0"
                  >
                    {intl.formatMessage({
                      id: "receiptVouchers.action.delete",
                    })}
                  </button>
                </div>
              </div>
            </article>
          ))}

          {hasMore && (
            <div
              ref={loadMoreRef}
              className="flex items-center justify-center py-4"
            >
              {isFetchingNextPage && (
                <p className="text-sm text-gray-500">
                  {intl.formatMessage({ id: "receiptVouchers.loading" })}
                </p>
              )}
            </div>
          )}

          {!hasMore && allVouchers.length > 0 && (
            <p className="text-center text-sm text-gray-400 py-2">
              {intl.formatMessage({ id: "receiptVouchers.endOfList" })}
            </p>
          )}

          {allVouchers.length > 0 && (
            <p className="flex items-center justify-center gap-2 text-sm text-[#6B7280] py-2">
              <span className="font-medium">{totalRecords}</span>
              {intl.formatMessage({ id: "receiptVouchers.total" })}
            </p>
          )}
        </div>
      )}

      <DeleteConfirmationModal
        isOpen={deleteConfirmId !== null}
        title={intl.formatMessage({ id: "receiptVouchers.deleteConfirmTitle" })}
        message={intl.formatMessage({
          id: "receiptVouchers.deleteConfirmMessage",
        })}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteConfirmId(null)}
        confirmLabel={intl.formatMessage({
          id: "receiptVouchers.action.confirmDelete",
        })}
        cancelLabel={intl.formatMessage({
          id: "receiptVouchers.action.cancel",
        })}
        confirmDisabled={deleteMutation.isPending}
      />
    </div>
  );
}
