"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X, MapPin, ListFilter, BadgeCheck } from "lucide-react";
import { BlackTooltip } from "@jadwalh-field/ui";
import { ListCard } from "@/app/components/ListCard";
import { ListCardSkeleton } from "@/app/components/ListCardSkeleton";
import { useAppointments } from "@/app/services";
import { mapStatusToVariant } from "@/app/services/appointment-service";
import { useTenant } from "@/app/hooks/useTenant";
import { useSelector } from "react-redux";
import { getEnumsData } from "@/app/store/enums.slice";
import type { Appointment } from "./types";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_PARAM_STATUS = "status";

export function AppointmentsPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { path } = useTenant();
  const { enums } = useSelector(getEnumsData);

  const STATUS_FILTER_OPTIONS = useMemo(() => {
    const statusEnum = enums?.visit_status_enum;
    if (!statusEnum) return [];
    return statusEnum;
  }, [enums, t]);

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
    useAppointments(apiParams);

  const appointments = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data],
  );

  const lastPageMeta = data?.pages[data.pages.length - 1]?.meta;
  const total = lastPageMeta?.total ?? 0;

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
        router.replace(`${path("/clienthub/appointments")}?${p.toString()}`);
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
    router.replace(`${path("/clienthub/appointments")}?${p.toString()}`);
  }, [searchParams, router, path]);

  const handleStatusToggle = useCallback(
    (value: string) => {
      const p = new URLSearchParams(searchParams.toString());
      if (p.get(SEARCH_PARAM_STATUS) === value) {
        p.delete(SEARCH_PARAM_STATUS);
      } else {
        p.set(SEARCH_PARAM_STATUS, value);
      }
      router.replace(`${path("/clienthub/appointments")}?${p.toString()}`);
      setStatusDropdownOpen(false);
    },
    [searchParams, router, path],
  );

  const handleResetFilter = useCallback(() => {
    const p = new URLSearchParams(searchParams.toString());
    p.delete(SEARCH_PARAM_STATUS);
    router.replace(`${path("/clienthub/appointments")}?${p.toString()}`);
    setStatusDropdownOpen(false);
  }, [searchParams, router, path]);

  const hasData = appointments.length > 0;

  return (
    <div className="mx-auto w-full max-w-[860px] p-4 md:py-8 lg:px-0">
      <div className="mb-6 flex items-start justify-between gap-4 flex-col md:flex-row">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold tracking-tight text-gray-900">
            {t("appointments.title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("appointments.subtitle")}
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
        ) : appointments.length > 0 ? (
          <>
            {appointments.map((a: Appointment) => (
              <ListCard
                key={a.id}
                href={path(`/clienthub/appointments/${a.id}`)}
                status={{
                  label: a.statusLabel,
                  variant: mapStatusToVariant(a.statusKey),
                }}
                date={a.dateTime}
                metaItems={[
                  {
                    icon: <MapPin size={12.5} strokeWidth={2} />,
                    text: a.location,
                  },
                ]}
                icons={
                  a.isConfirmed
                    ? [
                        <BlackTooltip
                          key="confirmed"
                          text={t("appointments.confirmed")}
                        >
                          <span className="inline-flex items-center justify-center">
                            <BadgeCheck
                              size={20}
                              className="text-[#15803d]"
                              strokeWidth={1.5}
                            />
                          </span>
                        </BlackTooltip>,
                      ]
                    : undefined
                }
              />
            ))}

            <div ref={loadMoreRef} className="h-4 shrink-0" aria-hidden />

            {isFetchingNextPage && (
              <div className="flex justify-center py-4">
                <div className="size-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
              </div>
            )}

            {total > 0 && (
              <p className="text-center text-xs text-gray-400">
                {appointments.length} / {total}
              </p>
            )}
          </>
        ) : hasActiveFilters ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
            <p className="text-base font-medium text-gray-700">
              {t("appointments.noSearchResults")}
            </p>
            <p className="mt-2 max-w-md text-sm text-gray-500">
              {t("appointments.noSearchResultsHint")}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
            <p className="text-base font-medium text-gray-700">
              {t("appointments.emptyState")}
            </p>
            <p className="mt-2 max-w-md text-sm text-gray-500">
              {t("appointments.emptyStateHint")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
