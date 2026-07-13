"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useRouter, useSearchParams } from "next/navigation";
import { MapPin, Search, ListFilter, Loader2, BadgeCheck } from "lucide-react";
import { ListCard } from "@/app/components/ListCard";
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
    const statusEnum = enums?.service_request_status_enum;
    if (!Array.isArray(statusEnum)) return [];

    const find = (label: string) =>
      statusEnum.find((item: { label: string; value: string }) => item.label === label);

    return [
      { match: find("Overdue"), i18nKey: "requests.filter.overdue" },
      { match: find("Today"), i18nKey: "requests.filter.today" },
      { match: find("Upcoming"), i18nKey: "requests.filter.upcoming" },
      { match: find("Assessment Complete"), i18nKey: "requests.filter.assessment_complete" },
    ]
      .filter((o) => o.match != null)
      .map((o) => ({
        value: (o.match as { label: string; value: string }).value,
        label: t(o.i18nKey),
      }));
  }, [enums, t]);

  const filters = useMemo(() => {
    const rawSearch = searchParams.get(SEARCH_PARAM_SEARCH) ?? "";
    const trimmedSearch = rawSearch.trim();
    return {
      search: trimmedSearch || undefined,
      status: searchParams.get(SEARCH_PARAM_STATUS) || undefined,
    };
  }, [searchParams]);

  const hasActiveFilters = Boolean(filters.search || filters.status);

  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } =
    useAppointments(filters);

  const appointments = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data],
  );

  const lastPageMeta = data?.pages[data.pages.length - 1]?.meta;
  const total = lastPageMeta?.total ?? 0;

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
      router.replace(`${path("/clienthub/appointments")}?${p.toString()}`);
    },
    [searchParams, router, path],
  );

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const p = new URLSearchParams(searchParams.toString());
      if (e.target.value) p.set(SEARCH_PARAM_SEARCH, e.target.value);
      else p.delete(SEARCH_PARAM_SEARCH);
      router.replace(`${path("/clienthub/appointments")}?${p.toString()}`);
    },
    [searchParams, router, path],
  );

  return (
    <div className="mx-auto w-full max-w-[860px] p-4 md:py-8 md:px-0">
      <div className="mb-6 flex items-start justify-between gap-4 flex-col md:flex-row">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold tracking-tight text-gray-900">
            {t("appointments.title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("appointments.subtitle")}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex h-[34px] w-[200px] items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-gray-400">
            <Search size={16} strokeWidth={2} />
            <input
              placeholder={t("listPage.searchPlaceholder")}
              value={searchParams.get(SEARCH_PARAM_SEARCH) ?? ""}
              onChange={handleSearchChange}
              className="h-full flex-1 border-none bg-transparent text-[13px] text-gray-700 outline-none placeholder:text-gray-400"
            />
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
              <div className="absolute right-0 top-full z-50 mt-1 w-[200px] rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg">
                {STATUS_FILTER_OPTIONS.map((opt) => {
                  const selected = filters.status === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => handleStatusToggle(opt.value)}
                      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] border-none bg-transparent cursor-pointer ${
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
      </div>

      <div className="flex flex-col gap-4">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
            <p className="text-sm text-gray-500">{t("listPage.loading")}</p>
          </div>
        ) : appointments.length > 0 ? (
          <>
            {appointments.map((a: Appointment) => (
              <ListCard
                key={a.id}
                href={path(`/clienthub/appointments/${a.id}`)}
                status={{
                  label: a.statusLabel,
                  variant: mapStatusToVariant(a.statusLabel),
                }}
                date={a.dateTime}
                metaItems={[
                  {
                    icon: <MapPin size={12.5} strokeWidth={2} />,
                    text: a.location,
                  },
                ]}
                thumbs={
                  a.isConfirmed
                    ? [
                        <span
                          key="confirmed"
                          title={t("appointments.confirmed")}
                          className="inline-flex items-center justify-center"
                        >
                          <BadgeCheck
                            size={20}
                            className="text-[#15803d]"
                            strokeWidth={1.5}
                          />
                        </span>,
                      ]
                    : undefined
                }
              />
            ))}

            {hasNextPage && (
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="inline-flex items-center justify-center gap-2 self-center rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
              >
                {isFetchingNextPage ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : null}
                {t("appointments.loadMore")}
              </button>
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
