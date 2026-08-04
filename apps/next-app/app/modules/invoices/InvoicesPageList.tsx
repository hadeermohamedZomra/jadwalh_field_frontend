"use client";

import { useMemo, useRef } from "react";
import { Calendar, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ListCard } from "@/app/components/ListCard";
import { ListCardSkeleton } from "@/app/components/ListCardSkeleton";
import { ListPageLoadedCount } from "@/app/components/ListPageLoadedCount";
import { useInvoices } from "@/app/services";
import { useTenant } from "@/app/hooks/useTenant";
import { useInfiniteScrollLoadMore } from "@/app/hooks/useInfiniteScrollLoadMore";
import { useProfileCurrencyLabel } from "@/app/hooks/useProfileCurrencyLabel";
import type { Invoice } from "./types";
import { invoiceStatusVariantMap } from "./invoice-detail-types";

export interface InvoicesPageListProps {
  search?: string;
  status?: string;
  hasActiveFilters: boolean;
  enabled: boolean;
}

export function InvoicesPageList({
  search,
  status,
  hasActiveFilters,
  enabled,
}: InvoicesPageListProps) {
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

  const {
    data,
    isPending,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isFetchNextPageError,
  } = useInvoices(apiParams, { enabled });

  const invoices = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data],
  );

  const total = data?.pages?.[data.pages.length - 1]?.meta?.total ?? 0;

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useInfiniteScrollLoadMore({
    loadMoreRef,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    itemCount: invoices.length,
    loadMoreDisabled: isFetchNextPageError,
  });

  const showInitialSkeleton = isPending && invoices.length === 0;
  const isSearchFetching =
    isFetching && !isFetchingNextPage && invoices.length > 0;

  if (showInitialSkeleton) {
    return <ListCardSkeleton />;
  }

  if (invoices.length > 0) {
    return (
      <div
        className={`flex flex-col gap-4 transition-opacity ${isSearchFetching ? "opacity-60" : ""}`}
      >
        {invoices.map((inv: Invoice) => (
          <ListCard
            key={inv.id}
            href={path(`/clienthub/invoices/${inv.uuid}`)}
            refCode={inv.number}
            status={{
              label: inv.status_value,
              variant: invoiceStatusVariantMap[inv.status_key] ?? "default",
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
              ...(inv.billing_address &&
              (inv.billing_address.street ||
                inv.billing_address.city ||
                inv.billing_address.province)
                ? [
                    {
                      icon: <MapPin size={12.5} strokeWidth={2} />,
                      text: `${inv.billing_address.street}, ${inv.billing_address.city}, ${inv.billing_address.province}`,
                    },
                  ]
                : []),
            ]}
            amount={`${inv.total} ${currencyLabel}`}
          />
        ))}

        <div ref={loadMoreRef} className="h-4 shrink-0" aria-hidden />

        {isFetchingNextPage && (
          <div className="flex justify-center py-4">
            <div className="size-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
          </div>
        )}

        <ListPageLoadedCount loaded={invoices.length} total={total} />
      </div>
    );
  }

  if (hasActiveFilters) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
        <p className="text-base font-medium text-gray-700">
          {t("invoices.noSearchResults")}
        </p>
        <p className="mt-2 max-w-md text-sm text-gray-500">
          {t("invoices.noSearchResultsHint")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
      <p className="text-base font-medium text-gray-700">
        {t("invoices.emptyState")}
      </p>
      <p className="mt-2 max-w-md text-sm text-gray-500">
        {t("invoices.emptyStateHint")}
      </p>
    </div>
  );
}
