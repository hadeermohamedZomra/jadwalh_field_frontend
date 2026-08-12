import { useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import {
  FilterSelect,
  ListPagePrimaryActionButton,
  StatusBadge,
} from "@jadwalh-field/ui";
import type { QuoteListItem } from "@/modules/quotes/types";
import type { ViewRequestsListPrefill } from "@/modules/requests/types";
import { useInfiniteQuotes } from "@/services";
import { useHasPermission } from "@/hooks/usePermission";
import { getProfileData } from "@/store/profile.slice";
import { getProfileCurrencyCode } from "@/utils/profile-currency";
import {
  getQuoteListStatusFilterOptions,
  resolveQuoteListStatusApiIds,
} from "@/modules/quotes/quote-list-filters";
import { formatQuoteStatusLabel } from "@/modules/quotes/quote-status";
import {
  formatQuoteListTotalAmount,
  quoteListCardPropertyLine,
} from "@/modules/quotes/quote-list-card-display";
import { NewQuoteModal } from "@/modules/quotes/components/NewQuoteModal";
import { ClientTabListCard } from "../../clients/components/ClientTabListCard";
import { ViewQuotesListSkeleton } from "./quoteCardSkeleton";

const TAB_QUOTES_PAGE_LIMIT = 6;

export function ViewQuotesList({
  prefill,
}: {
  prefill?: ViewRequestsListPrefill;
} = {}) {
  const intl = useIntl();
  const navigate = useNavigate();
  const profileData = useSelector(getProfileData);
  const currency = getProfileCurrencyCode(
    profileData?.currency ?? "",
    intl.locale,
  );
  const { clientId, propertyId } = useParams<{
    clientId: string;
    propertyId: string;
  }>();
  const clientIdNum = Number(clientId);
  const propertyIdNum = Number(propertyId);
  const isPropertyScope =
    propertyId != null && Number.isFinite(propertyIdNum) && propertyIdNum > 0;

  const [statusFilter, setStatusFilter] = useState("");
  const [newQuoteModalOpen, setNewQuoteModalOpen] = useState(false);

  const hasIndex = useHasPermission("clients.service_requests.index");
  const hasStore = useHasPermission("clients.service_requests.store");
  const hasShow = useHasPermission("clients.service_requests.show");
  const hasView = useHasPermission("clients.service_requests.view");
  const canOpenQuote = hasShow || hasView;

  const { formatMessage } = intl;

  const statusOptions = useMemo(
    () => [
      {
        value: "",
        label: formatMessage({ id: "quotes.filter.status.all" }),
      },
      ...getQuoteListStatusFilterOptions(intl),
    ],
    [formatMessage, intl],
  );

  const apiParams = useMemo(() => {
    if (!Number.isFinite(clientIdNum) || clientIdNum <= 0) return undefined;
    const statusIds =
      statusFilter.trim() !== ""
        ? resolveQuoteListStatusApiIds([statusFilter])
        : [];
    return {
      limit: TAB_QUOTES_PAGE_LIMIT,
      client: isPropertyScope ? undefined : clientIdNum,
      status: statusIds.length ? statusIds : undefined,
      address: isPropertyScope ? propertyIdNum : undefined,
    };
  }, [clientIdNum, isPropertyScope, propertyIdNum, statusFilter]);

  const {
    data,
    isPending,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuotes(apiParams, {
    enabled: hasIndex && apiParams != null,
  });

  const rows = useMemo(
    () => data?.pages.flatMap((p) => p.data) ?? [],
    [data?.pages],
  );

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

  const handleOpenQuote = (quote: QuoteListItem) => {
    if (!canOpenQuote) return;
    navigate(`/quotes/${quote.id}`, { state: { quote } });
  };

  const handleAddQuote = () => {
    if (!Number.isFinite(clientIdNum) || clientIdNum <= 0) return;
    setNewQuoteModalOpen(true);
  };

  if (!Number.isFinite(clientIdNum) || clientIdNum <= 0) {
    return (
      <p className="text-sm text-[#6B7280] text-center py-4">
        {formatMessage({ id: "client.details.quotes.invalidClient" })}
      </p>
    );
  }

  if (!hasIndex) {
    return (
      <p className="text-sm text-[#6B7280] text-center py-4">
        {formatMessage({ id: "client.details.quotes.noPermission" })}
      </p>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-6 text-center">
        <p className="text-sm font-medium text-red-700">
          {error instanceof Error ? error.message : "Something went wrong"}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
        {hasStore ? (
          <ListPagePrimaryActionButton
            label={formatMessage({ id: "client.details.quotes.addQuote" })}
            onClick={handleAddQuote}
          />
        ) : null}

        <div className="flex flex-wrap items-end gap-2 flex-1 min-w-0 justify-end sm:justify-start">
          <FilterSelect
            options={statusOptions}
            value={statusFilter}
            onChange={(v) => setStatusFilter(v)}
            placeholder={formatMessage({ id: "quotes.status" })}
            className="h-[30px]"
            dropdownMinWidth="160px"
          />
        </div>
      </div>

      {isPending && <ViewQuotesListSkeleton />}

      {!isPending && rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
          <p className="text-sm text-[#111827] text-center py-6">
            {formatMessage({
              id: isPropertyScope
                ? "client.details.quotes.emptyProperty"
                : "client.details.quotes.emptyClient",
            })}
          </p>
        </div>
      ) : (
        !isPending && (
          <ul className="flex flex-col gap-3 list-none p-0 m-0">
            {rows.map((quote) => {
              const name =
                quote.quoteTitle?.trim();
              const quoteNumber = quote.quoteNumber?.trim() || "";
              const subtitle = quoteListCardPropertyLine(quote, intl);
              const amount = formatQuoteListTotalAmount(quote, currency);
              const locale = intl.locale.toLowerCase();
              const titleDir = locale.startsWith("ar") ? "rtl" : "ltr";
              const titleLine = (
                <span
                  dir={titleDir}
                  className="block min-w-0 truncate text-start"
                >
                  {formatMessage({
                    id: "client.details.quotes.cardTitlePrefix",
                  })}
                  {quoteNumber ? (
                    <>
                      {" "}
                      <span
                        dir="ltr"
                        className="inline tabular-nums whitespace-nowrap"
                      >
                        #{quoteNumber}
                      </span>
                    </>
                  ) : null}{" "}
                  <bdi>{name}</bdi>
                </span>
              );
              return (
                <li key={quote.id}>
                  <ClientTabListCard
                    title={titleLine}
                    onTitleClick={
                      canOpenQuote ? () => handleOpenQuote(quote) : undefined
                    }
                    articleClassName="h-[70px] min-h-[70px]"
                    trailing={
                      <>
                        {amount ? (
                          <span className="text-sm font-bold tabular-nums text-[#111827] whitespace-nowrap">
                            {amount}
                          </span>
                        ) : null}
                        <StatusBadge
                          status={quote.status}
                          label={formatQuoteStatusLabel(intl, quote.statusKey)}
                          className="shrink-0 h-[18px]! min-h-[18px]!"
                          fontSize={10}
                          lineHeight="14px"
                        />
                      </>
                    }
                    subtitle={subtitle || undefined}
                  />
                </li>
              );
            })}
          </ul>
        )
      )}

      {!isPending && hasNextPage ? (
        <div ref={loadMoreRef} className="h-4 w-full shrink-0" aria-hidden />
      ) : null}
      {isFetchingNextPage ? (
        <p className="text-center text-xs text-[#6B7280] py-2">
          {formatMessage({ id: "client.details.quotes.loadingMore" })}
        </p>
      ) : null}

      <NewQuoteModal
        isOpen={newQuoteModalOpen}
        onClose={() => setNewQuoteModalOpen(false)}
        clientId={clientIdNum}
        propertyId={isPropertyScope ? propertyIdNum : undefined}
        prefill={prefill}
      />
    </div>
  );
}
