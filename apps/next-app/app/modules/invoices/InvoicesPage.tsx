"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Search, X, ListFilter, Calendar, MapPin } from "lucide-react";
import { ListCard } from "@/app/components/ListCard";
import { ListCardSkeleton } from "@/app/components/ListCardSkeleton";
import { useInvoices } from "@/app/services";

import { useTenant } from "@/app/hooks/useTenant";
import { useSelector } from "react-redux";
import { getEnumsData } from "@/app/store/enums.slice";
import type { Invoice } from "./types";
import { invoiceStatusVariantMap } from "./invoice-detail-types";
import { useInfiniteScrollLoadMore } from "@/app/hooks/useInfiniteScrollLoadMore";
import { selectClientHubSettings, selectCurrency } from "@/app/store/profile.slice";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_PARAM_STATUS = "status";

export function InvoicesPage() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { path } = useTenant();
  const { enums } = useSelector(getEnumsData);
  const clientHubSettings = useSelector(selectClientHubSettings);
  const currency = useSelector(selectCurrency);
  const currencyLabel = currency
    ? i18n.language === "ar"
      ? currency.symbol
      : currency.code
    : undefined;

  const STATUS_FILTER_OPTIONS = useMemo(() => {
    return enums?.invoice_status_enum ?? [];
  }, [enums]);

  const filters = useMemo(() => {
    const rawSearch = searchParams.get(SEARCH_PARAM_SEARCH) ?? "";
    const trimmedSearch = rawSearch.trim();
    return {
      search: trimmedSearch || undefined,
      status: searchParams.get(SEARCH_PARAM_STATUS) || undefined,
    };
  }, [searchParams]);

  const apiParams = useMemo(
    () => ({
      search: filters.search,
      status: filters.status,
    }),
    [filters.search, filters.status],
  );

  const hasActiveFilters = Boolean(filters.search || filters.status);

  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } =
    useInvoices(apiParams, {
      enabled: !!clientHubSettings?.show_quotes_invoices_menu,
    });

  const invoices = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data],
  );

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useInfiniteScrollLoadMore({
    loadMoreRef,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    itemCount: invoices.length,
  });

  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const statusDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      clientHubSettings &&
      clientHubSettings?.show_quotes_invoices_menu === false
    ) {
      router.replace("/unauthorized");
    }
  }, [clientHubSettings, router]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        statusDropdownRef.current &&
        !statusDropdownRef.current.contains(e.target as Node)
      ) {
        setStatusDropdownOpen(false);
      }
    }
    if (statusDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [statusDropdownOpen]);

  const handleStatusToggle = useCallback(
    (value: string) => {
      const p = new URLSearchParams(searchParams.toString());
      if (p.get(SEARCH_PARAM_STATUS) === value) {
        p.delete(SEARCH_PARAM_STATUS);
      } else {
        p.set(SEARCH_PARAM_STATUS, value);
      }
      router.replace(`${path("/clienthub/invoices")}?${p.toString()}`);
      setStatusDropdownOpen(false);
    },
    [searchParams, router, path],
  );

  const handleResetFilter = useCallback(() => {
    const p = new URLSearchParams(searchParams.toString());
    p.delete(SEARCH_PARAM_STATUS);
    router.replace(`${path("/clienthub/invoices")}?${p.toString()}`);
    setStatusDropdownOpen(false);
  }, [searchParams, router, path]);

  const searchValue = searchParams.get(SEARCH_PARAM_SEARCH) ?? "";
  const [localSearch, setLocalSearch] = useState(searchValue);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLocalSearch(searchValue);
  }, [searchValue]);

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setLocalSearch(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        const p = new URLSearchParams(searchParams.toString());
        if (value) p.set(SEARCH_PARAM_SEARCH, value);
        else p.delete(SEARCH_PARAM_SEARCH);
        router.replace(`${path("/clienthub/invoices")}?${p.toString()}`);
      }, 300);
    },
    [searchParams, router, path],
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const clearSearch = useCallback(() => {
    setLocalSearch("");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const p = new URLSearchParams(searchParams.toString());
    p.delete(SEARCH_PARAM_SEARCH);
    router.replace(`${path("/clienthub/invoices")}?${p.toString()}`);
  }, [searchParams, router, path]);

  const hasData = invoices.length > 0;

  return (
    clientHubSettings &&
    clientHubSettings?.show_quotes_invoices_menu === true && (
      <div className="mx-auto w-full max-w-[860px] p-4 md:py-8 lg:px-0">
        <div className="mb-6 flex md:flex-row flex-col items-start justify-between gap-4 ">
          <div className="min-w-0">
            <h1 className="text-[22px] font-bold tracking-tight text-gray-900">
              {t("invoices.title")}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              {t("invoices.subtitle")}
            </p>
          </div>
          {(hasData || hasActiveFilters) && (
            <div className="flex shrink-0 items-center gap-2">
              <div className="relative flex h-[34px] w-[200px] items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-gray-400">
                <span className="w-[15px] h-[15px] shrink-0">
                  <Search size={15} strokeWidth={2} />
                </span>
                <input
                  placeholder={t("listPage.searchPlaceholder")}
                  value={localSearch}
                  onChange={handleSearchChange}
                  className="h-full flex-1 border-none bg-transparent text-[13px] text-gray-700 outline-none placeholder:text-gray-400 pr-5"
                />
                {localSearch && (
                  <button
                    onClick={clearSearch}
                    className="absolute end-2 top-1/2 -translate-y-1/2 flex cursor-pointer items-center justify-center border-none bg-transparent p-0 text-gray-400 hover:text-gray-600"
                  >
                    <X size={15} strokeWidth={2} />
                  </button>
                )}
              </div>
              <div ref={statusDropdownRef} className="relative">
                <button
                  onClick={() => setStatusDropdownOpen((p) => !p)}
                  className={`inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border bg-white px-3 text-[13px] font-semibold transition-colors ${
                    filters.status
                      ? "border-[#4f46e5] text-[#4f46e5]"
                      : "border-gray-300 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  <ListFilter size={16} strokeWidth={2} />
                  {t("listPage.filterButton")}
                  {filters.status && (
                    <span
                      className="rounded-full bg-[#4f46e5]"
                      style={{ width: 6, height: 6 }}
                    />
                  )}
                </button>
                {statusDropdownOpen && (
                  <div className="absolute end-0 top-full z-50 mt-1 w-[200px] rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg">
                    <button
                      onClick={handleResetFilter}
                      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-[13px] border-none bg-transparent cursor-pointer ${
                        !filters.status
                          ? "font-semibold text-[#4f46e5] bg-indigo-50"
                          : "text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      {t("listPage.all")}
                    </button>
                    {STATUS_FILTER_OPTIONS.map((opt) => {
                      const selected = filters.status === opt.value;
                      return (
                        <button
                          key={opt.value}
                          onClick={() => handleStatusToggle(opt.value)}
                          className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-[13px] border-none bg-transparent cursor-pointer ${
                            selected
                              ? "font-semibold text-[#4f46e5] bg-indigo-50"
                              : "text-gray-700 hover:bg-gray-100"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          {isLoading ? (
            <ListCardSkeleton />
          ) : invoices.length > 0 ? (
            <>
              {invoices.map((inv: Invoice) => (
                <ListCard
                  key={inv.id}
                  href={path(`/clienthub/invoices/${inv.uuid}`)}
                  refCode={inv.number}
                  status={{
                    label: inv.status_value,
                    variant:
                      invoiceStatusVariantMap[inv.status_key] ?? "default",
                  }}
                  title={inv.title}
                  metaItems={[
                    {
                      icon: <Calendar size={12.5} strokeWidth={2} />,
                      text:
                        inv.due_date && inv.due_date !== ""
                          ? inv.due_date
                          : t("common.status.noDueYet"),
                    },
                    ...(inv.billing_address
                      ? [
                          {
                            icon: <MapPin size={12.5} strokeWidth={2} />,
                            text: `${inv.billing_address.street}, ${inv.billing_address.city}, ${inv.billing_address.province}`,
                          },
                        ]
                      : []),
                  ]}
                  amount={inv.total}
                  currencyLabel={currencyLabel}
                />
              ))}

              <div ref={loadMoreRef} className="h-4 shrink-0" aria-hidden />

              {isFetchingNextPage && (
                <div className="flex justify-center py-4">
                  <div className="size-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
                </div>
              )}
            </>
          ) : hasActiveFilters ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
              <p className="text-base font-medium text-gray-700">
                {t("invoices.noSearchResults")}
              </p>
              <p className="mt-2 max-w-md text-sm text-gray-500">
                {t("invoices.noSearchResultsHint")}
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
              <p className="text-base font-medium text-gray-700">
                {t("invoices.emptyState")}
              </p>
              <p className="mt-2 max-w-md text-sm text-gray-500">
                {t("invoices.emptyStateHint")}
              </p>
            </div>
          )}
        </div>
      </div>
    )
  );
}
