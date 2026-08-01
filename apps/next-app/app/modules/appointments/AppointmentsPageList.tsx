"use client";

import { useEffect, useMemo, useRef } from "react";
import { MapPin, BadgeCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { BlackTooltip } from "@jadwalh-field/ui";
import { ListCard } from "@/app/components/ListCard";
import { ListCardSkeleton } from "@/app/components/ListCardSkeleton";
import { useAppointments } from "@/app/services";
import { mapStatusToVariant } from "@/app/services/appointment-service";
import { useTenant } from "@/app/hooks/useTenant";
import type { Appointment } from "./types";

export interface AppointmentsPageListProps {
  search?: string;
  status?: string;
  hasActiveFilters: boolean;
}

export function AppointmentsPageList({
  search,
  status,
  hasActiveFilters,
}: AppointmentsPageListProps) {
  const { t } = useTranslation();
  const { path } = useTenant();

  const apiParams = useMemo(
    () => ({
      search: search || undefined,
      status: status || undefined,
    }),
    [search, status],
  );

  const { data, isPending, isFetching, isFetchingNextPage, hasNextPage, fetchNextPage } =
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

  const showInitialSkeleton = isPending && appointments.length === 0;
  const isSearchFetching =
    isFetching && !isFetchingNextPage && appointments.length > 0;

  if (showInitialSkeleton) {
    return <ListCardSkeleton />;
  }

  if (appointments.length > 0) {
    return (
      <div
        className={`flex flex-col gap-4 transition-opacity ${isSearchFetching ? "opacity-60" : ""}`}
      >
        {appointments.map((a: Appointment) => (
          <ListCard
            key={a.id}
            href={path(`/clienthub/appointments/${a.id}`)}
            status={{
              label: a.statusLabel,
              variant: mapStatusToVariant(a.statusKey, a.statusLabel),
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
      </div>
    );
  }

  if (hasActiveFilters) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
        <p className="text-base font-medium text-gray-700">
          {t("appointments.noSearchResults")}
        </p>
        <p className="mt-2 max-w-md text-sm text-gray-500">
          {t("appointments.noSearchResultsHint")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
      <p className="text-base font-medium text-gray-700">
        {t("appointments.emptyState")}
      </p>
      <p className="mt-2 max-w-md text-sm text-gray-500">
        {t("appointments.emptyStateHint")}
      </p>
    </div>
  );
}
