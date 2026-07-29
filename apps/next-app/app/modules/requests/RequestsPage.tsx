"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Calendar,
  MapPin,
  Search,
  X,
  ListFilter,
} from "lucide-react";
import { ListCard } from "@/app/components/ListCard";
import { ListCardSkeleton } from "@/app/components/ListCardSkeleton";
import { useInfiniteServiceRequests } from "@/app/services";
import { useTranslation } from "react-i18next";
import { useTenant } from "@/app/hooks/useTenant";
import { useInfiniteScrollLoadMore } from "@/app/hooks/useInfiniteScrollLoadMore";
import type { Request } from "./types";
import { getEnumsData } from "@/app/store/enums.slice";
import { useSelector } from "react-redux";

const statusVariantMap: Record<
  number,
  "warning" | "success" | "danger" | "info" | "default"
> = {
  1: "default", // Archived
  2: "success", // Assessment Complete
  3: "success", // Converted
  4: "info", // New
  5: "danger", // Overdue
  6: "warning", // Today
  7: "default", // Unscheduled
  8: "info", // Upcoming
};

function formatAddress(addr: Request["address"]): string {
  return `${addr.street} ${addr.city} ${addr.province}`;
}

export function RequestsPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { path } = useTenant();
  const { enums } = useSelector(getEnumsData);

  const SEARCH_PARAM_SEARCH = "search";
  const SEARCH_PARAM_DATE = "date";
  const SEARCH_PARAM_STATUS = "status";

  const STATUS_FILTER_OPTIONS = useMemo(() => {
    return enums?.service_request_status_enum;
  }, [enums]);

  const filters = useMemo(
    () => ({
      search: (searchParams.get(SEARCH_PARAM_SEARCH) ?? "").trim(),
      date: searchParams.get(SEARCH_PARAM_DATE) ?? "",
      status: searchParams.get(SEARCH_PARAM_STATUS) ?? "",
    }),
    [searchParams],
  );

  const hasActiveFilters = Boolean(
    filters.search || filters.status || filters.date,
  );

  const apiParams = useMemo(
    () => ({
      search: filters.search || undefined,
      date: filters.date || undefined,
      status: filters.status || undefined,
    }),
    [filters.search, filters.date, filters.status],
  );

  const { data, isPending, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteServiceRequests(apiParams, { enabled: !!apiParams });

  const requests = useMemo(
    () => data?.pages.flatMap((p) => p.data) ?? [],
    [data?.pages],
  );

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useInfiniteScrollLoadMore({
    loadMoreRef,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    itemCount: requests.length,
  });

  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const statusDropdownRef = useRef<HTMLDivElement>(null);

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
      router.replace(`${path("/clienthub/requests")}?${p.toString()}`);
      setStatusDropdownOpen(false);
    },
    [searchParams, router, path],
  );

  const handleResetFilter = useCallback(() => {
    const p = new URLSearchParams(searchParams.toString());
    p.delete(SEARCH_PARAM_STATUS);
    router.replace(`${path("/clienthub/requests")}?${p.toString()}`);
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
        router.replace(`${path("/clienthub/requests")}?${p.toString()}`);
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
    router.replace(`${path("/clienthub/requests")}?${p.toString()}`);
  }, [searchParams, router, path]);

  const hasData = requests.length > 0;

  return (
    <div className="mx-auto w-full max-w-[860px] p-4 md:py-8 lg:px-0">
      <div className="mb-6 flex items-start justify-between gap-4 flex-col md:flex-row">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold tracking-tight text-gray-900">
            {t("requests.title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">{t("requests.subtitle")}</p>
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
                          ? "font-semibold text-indigo-600 bg-indigo-50"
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
                              ? "font-semibold text-indigo-600 bg-indigo-50"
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

      {isPending ? (
        <ListCardSkeleton />
      ) : requests.length > 0 ? (
        <>
          <div className="flex flex-col gap-4">
            {requests.map((r) => (
              <ListCard
                key={r.uuid}
                href={path(`/clienthub/requests/${r.uuid}`)}
                refCode={r.title}
                status={{
                  label: r.status_value,
                  variant: statusVariantMap[r.status_key] ?? "default",
                }}
                metaItems={[
                  {
                    icon: <Calendar size={12.5} strokeWidth={2} />,
                    text: r.assessment_date || t("requests.unscheduled"),
                  },
                  {
                    icon: <MapPin size={12.5} strokeWidth={2} />,
                    text: formatAddress(r.address),
                  },
                ]}
                thumbs={r.attachments?.slice(0, 3).map((a) => (
                  <img
                    key={a.url}
                    src={a.url}
                    alt={a.name}
                    className="size-12 rounded-lg object-cover"
                  />
                ))}
              />
            ))}
          </div>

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
            {t("requests.noSearchResults")}
          </p>
          <p className="mt-2 max-w-md text-sm text-gray-500">
            {t("requests.noSearchResultsHint")}
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
          <p className="text-base font-medium text-gray-700">
            {t("requests.emptyStateTitle")}
          </p>
          <p className="mt-2 max-w-md text-sm text-gray-500">
            {t("requests.emptyStateHint")}
          </p>
        </div>
      )}
    </div>
  );
}
