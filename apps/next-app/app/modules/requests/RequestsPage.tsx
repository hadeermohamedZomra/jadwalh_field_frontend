"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ListFilter } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useTenant } from "@/app/hooks/useTenant";
import { useListPageSearch } from "@/app/hooks/useListPageSearch";
import { ListPageSearchBar } from "@/app/components/ListPageSearchBar";
import { getEnumsData } from "@/app/store/enums.slice";
import { useSelector } from "react-redux";
import { RequestsPageList } from "./RequestsPageList";

const SEARCH_PARAM_DATE = "date";
const SEARCH_PARAM_STATUS = "status";

export function RequestsPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { path } = useTenant();
  const listHref = path("/clienthub/requests");
  const { enums } = useSelector(getEnumsData);

  const {
    localSearch,
    debouncedSearch,
    searchParams,
    handleSearchChange,
    clearSearch,
    applyDebouncedSearchToParams,
  } = useListPageSearch(listHref);

  const STATUS_FILTER_OPTIONS = useMemo(() => {
    return enums?.service_request_status_enum;
  }, [enums]);

  const statusFilter = searchParams.get(SEARCH_PARAM_STATUS) ?? "";
  const dateFilter = searchParams.get(SEARCH_PARAM_DATE) ?? "";

  const hasActiveFilters = Boolean(
    debouncedSearch || statusFilter || dateFilter,
  );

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
      applyDebouncedSearchToParams(p);
      router.replace(`${listHref}?${p.toString()}`, { scroll: false });
      setStatusDropdownOpen(false);
    },
    [searchParams, router, listHref, applyDebouncedSearchToParams],
  );

  const handleResetFilter = useCallback(() => {
    const p = new URLSearchParams(searchParams.toString());
    p.delete(SEARCH_PARAM_STATUS);
    applyDebouncedSearchToParams(p);
    router.replace(`${listHref}?${p.toString()}`, { scroll: false });
    setStatusDropdownOpen(false);
  }, [searchParams, router, listHref, applyDebouncedSearchToParams]);

  return (
    <div className="mx-auto w-full max-w-[860px] p-4 md:py-8 xl:px-0">
      <div className="mb-6 flex items-start justify-between gap-4 flex-col md:flex-row">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold tracking-tight text-gray-900">
            {t("requests.title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">{t("requests.subtitle")}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ListPageSearchBar
            value={localSearch}
            onChange={handleSearchChange}
            onClear={clearSearch}
          />
          <div ref={statusDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setStatusDropdownOpen((p) => !p)}
              className={`inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border bg-white px-3 text-[13px] font-semibold transition-colors ${
                statusFilter
                  ? "border-[#4f46e5] text-[#4f46e5]"
                  : "border-gray-300 text-gray-700 hover:bg-gray-50"
              }`}
            >
              <ListFilter size={16} strokeWidth={2} />
              {t("listPage.filterButton")}
              {statusFilter && (
                <span
                  className="rounded-full bg-[#4f46e5]"
                  style={{ width: 6, height: 6 }}
                />
              )}
            </button>
            {statusDropdownOpen && STATUS_FILTER_OPTIONS && (
              <div className="absolute end-0 top-full z-50 mt-1 w-[200px] rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg">
                <button
                  type="button"
                  onClick={handleResetFilter}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-[13px] border-none bg-transparent cursor-pointer ${
                    !statusFilter
                      ? "font-semibold text-indigo-600 bg-indigo-50"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {t("listPage.all")}
                </button>
                {STATUS_FILTER_OPTIONS.map((opt) => {
                  const selected = statusFilter === opt.value;
                  return (
                    <button
                      type="button"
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
      </div>

      <RequestsPageList
        search={debouncedSearch}
        status={statusFilter || undefined}
        date={dateFilter || undefined}
        hasActiveFilters={hasActiveFilters}
      />
    </div>
  );
}
