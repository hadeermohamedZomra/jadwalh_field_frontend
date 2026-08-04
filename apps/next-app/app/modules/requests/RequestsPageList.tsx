"use client";

import { useMemo, useRef, useState } from "react";
import { Calendar, MapPin, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ListCard } from "@/app/components/ListCard";
import { ListCardSkeleton } from "@/app/components/ListCardSkeleton";
import { ListPageLoadedCount } from "@/app/components/ListPageLoadedCount";
import { useInfiniteServiceRequests } from "@/app/services";
import { useTenant } from "@/app/hooks/useTenant";
import { useInfiniteScrollLoadMore } from "@/app/hooks/useInfiniteScrollLoadMore";
import type { Request } from "./types";
import { requestStatusPillVariant } from "./service-request-status";

function formatAddress(addr: Request["address"]): string {
  return `${addr?.street ? addr.street : ""} ${addr?.city ? addr.city : ""} ${addr?.province ? addr.province : ""}`;
}

export interface RequestsPageListProps {
  search?: string;
  status?: string;
  date?: string;
  hasActiveFilters: boolean;
}

export function RequestsPageList({
  search,
  status,
  date,
  hasActiveFilters,
}: RequestsPageListProps) {
  const { t } = useTranslation();
  const { path } = useTenant();

  const apiParams = useMemo(
    () => ({
      search: search || undefined,
      date: date || undefined,
      status: status || undefined,
    }),
    [search, date, status],
  );

  const {
    data,
    isPending,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useInfiniteServiceRequests(apiParams, { enabled: true });

  const requests = useMemo(
    () => data?.pages.flatMap((p) => p.data) ?? [],
    [data?.pages],
  );

  const total = data?.pages?.[data.pages.length - 1]?.meta?.total ?? 0;

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useInfiniteScrollLoadMore({
    loadMoreRef,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    itemCount: requests.length,
    loadMoreDisabled: isFetchNextPageError,
  });

  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  const showInitialSkeleton = isPending && requests.length === 0;
  const isSearchFetching =
    isFetching && !isFetchingNextPage && requests.length > 0;

  if (showInitialSkeleton) {
    return <ListCardSkeleton />;
  }

  if (requests.length > 0) {
    return (
      <>
        <div
          className={`flex flex-col gap-4 transition-opacity ${isSearchFetching ? "opacity-60" : ""}`}
        >
          {requests.map((r) => (
            <ListCard
              key={r.uuid}
              href={path(`/clienthub/requests/${r.uuid}`)}
              refCode={r.title}
              status={{
                label: r.status_value,
                variant: requestStatusPillVariant(r.status_key, r.status_value),
              }}
              metaItems={[
                {
                  icon: <Calendar size={12.5} strokeWidth={2} />,
                  text: r.assessment_date || t("requests.unscheduled"),
                },
                ...(r.address?.street || r.address?.city || r.address?.province
                  ? [
                      {
                        icon: <MapPin size={12.5} strokeWidth={2} />,
                        text: formatAddress(r.address),
                      },
                    ]
                  : []),
              ]}
              thumbs={r.attachments?.slice(0, 3).map((a) => (
                <button
                  key={a.url}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectedPhoto(a.url);
                  }}
                  className="block size-12 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                >
                  <img
                    src={a.url}
                    alt={a.name}
                    className="size-full rounded-lg object-cover"
                  />
                </button>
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

        <ListPageLoadedCount loaded={requests.length} total={total} />

        {selectedPhoto && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70"
            onClick={() => setSelectedPhoto(null)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setSelectedPhoto(null);
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Photo preview"
          >
            <button
              type="button"
              onClick={() => setSelectedPhoto(null)}
              className="absolute end-4 top-4 z-10 flex cursor-pointer items-center justify-center rounded-full bg-black/50 p-2 text-white border-none hover:bg-black/70"
              aria-label="Close preview"
            >
              <X size={20} strokeWidth={2} />
            </button>
            <img
              src={selectedPhoto}
              alt=""
              className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
            />
          </div>
        )}
      </>
    );
  }

  if (hasActiveFilters) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
        <p className="text-base font-medium text-gray-700">
          {t("requests.noSearchResults")}
        </p>
        <p className="mt-2 max-w-md text-sm text-gray-500">
          {t("requests.noSearchResultsHint")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
      <p className="text-base font-medium text-gray-700">
        {t("requests.emptyStateTitle")}
      </p>
      <p className="mt-2 max-w-md text-sm text-gray-500">
        {t("requests.emptyStateHint")}
      </p>
    </div>
  );
}
