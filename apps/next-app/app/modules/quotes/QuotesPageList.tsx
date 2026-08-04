"use client";

import { useMemo, useRef } from "react";
import { Calendar, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { InfiniteData } from "@tanstack/react-query";
import { ListCard } from "@/app/components/ListCard";
import { ListCardSkeleton } from "@/app/components/ListCardSkeleton";
import { ListPageLoadedCount } from "@/app/components/ListPageLoadedCount";
import { useQuotes, type QuotesPageMeta } from "@/app/services";
import { useTenant } from "@/app/hooks/useTenant";
import { useInfiniteScrollLoadMore } from "@/app/hooks/useInfiniteScrollLoadMore";
import { useProfileCurrencyLabel } from "@/app/hooks/useProfileCurrencyLabel";
import type { Quote } from "./types";

const statusVariantMap: Record<
  string,
  "warning" | "success" | "danger" | "info" | "default"
> = {
  1: "default",
  2: "success",
  3: "success",
  4: "info",
  5: "danger",
  6: "warning",
  7: "default",
  8: "info",
};

function formatLocation(q: Quote): string {
  const parts = [q.street, q.city, q.province].filter(Boolean);
  return parts.length ? parts.join(", ") : (q.location ?? "");
}

export interface QuotesPageListProps {
  search?: string;
  status?: string;
  hasActiveFilters: boolean;
  enabled: boolean;
}

export function QuotesPageList({
  search,
  status,
  hasActiveFilters,
  enabled,
}: QuotesPageListProps) {
  const { t } = useTranslation();
  const { path } = useTenant();
  const currencyLabel = useProfileCurrencyLabel() || undefined;

  const apiParams = useMemo(
    () => ({
      search: search || undefined,
      status: status || undefined,
    }),
    [search, status],
  );

  const { data, isPending, isFetching, isFetchingNextPage, hasNextPage, fetchNextPage, isFetchNextPageError } =
    useQuotes(apiParams, { enabled });

  const quotes = useMemo(() => {
    const d = data as
      | InfiniteData<{ data: Quote[]; meta: QuotesPageMeta }>
      | undefined;
    return d?.pages?.flatMap((page) => page.data) ?? [];
  }, [data]);

  const total = useMemo(() => {
    const pages = (
      data as InfiniteData<{ data: Quote[]; meta: QuotesPageMeta }> | undefined
    )?.pages;
    return pages?.[pages.length - 1]?.meta?.total ?? 0;
  }, [data]);

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useInfiniteScrollLoadMore({
    loadMoreRef,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    itemCount: quotes.length,
    loadMoreDisabled: isFetchNextPageError,
  });

  const showInitialSkeleton = isPending && quotes.length === 0;
  const isSearchFetching =
    isFetching && !isFetchingNextPage && quotes.length > 0;

  if (showInitialSkeleton) {
    return <ListCardSkeleton />;
  }

  if (quotes.length > 0) {
    return (
      <div
        className={`flex flex-col gap-4 transition-opacity ${isSearchFetching ? "opacity-60" : ""}`}
      >
        {quotes.map((q: Quote) => (
          <ListCard
            key={q.id}
            href={path(`/clienthub/quotes/${q.id}`)}
            refCode={q.code}
            status={{
              label: q.statusLabel,
              variant: statusVariantMap[q.statusKey],
            }}
            title={q.title}
            metaItems={[
              {
                icon: <Calendar size={12.5} strokeWidth={2} />,
                text: q.createdAt,
              },
              ...(q.street || q.city || q.province ? [
                {
                  icon: <MapPin size={12.5} strokeWidth={2} />,
                  text: formatLocation(q),
                },
              ] : []),
            ]}
            amount={`${q.amount} ${currencyLabel}`}
          />
        ))}

        <div ref={loadMoreRef} className="h-4 shrink-0" aria-hidden />

        {isFetchingNextPage && (
          <div className="flex justify-center py-4">
            <div className="size-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
          </div>
        )}

        <ListPageLoadedCount loaded={quotes.length} total={total} />
      </div>
    );
  }

  if (hasActiveFilters) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
        <p className="text-base font-medium text-gray-700">
          {t("quotes.noSearchResults")}
        </p>
        <p className="mt-2 max-w-md text-sm text-gray-500">
          {t("quotes.noSearchResultsHint")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
      <p className="text-base font-medium text-gray-700">
        {t("quotes.emptyState")}
      </p>
      <p className="mt-2 max-w-md text-sm text-gray-500">
        {t("quotes.emptyStateHint")}
      </p>
    </div>
  );
}
