import { useEffect, useMemo, useRef } from "react";
import { useIntl } from "react-intl";
import { FiPlus } from "react-icons/fi";
import { ButtonComponent } from "@syncfusion/ej2-react-buttons";
import { formatListingDate } from "@/utils/date";
import { useNavigate, useSearchParams } from "react-router-dom";
import { RequestsFilterToolbar } from "./components/cardList/RequestsFilterToolbar";
import { RequestsStatsRow } from "./components/cardList/RequestsStatsRow";
import { RequestsListSkeleton } from "./components/cardList/RequestsListSkeleton";
import { ListingItemCard } from "@jadwalh-field/ui";
import type { Request, RequestsFilters } from "./types";
import { useInfiniteServiceRequests } from "@/services";
import { useHasPermission } from "@/hooks/usePermission";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_PARAM_DATE = "date";
const SEARCH_PARAM_STATUS = "status";
const STATUS_OPTIONS = [
  { value: "1", label: "Pending" },
  { value: "2", label: "In Progress" },
  { value: "3", label: "Completed" },
];

const MIN_SEARCH_LENGTH = 3;

/** Property display: street + city + province, or fallback to location */
function formatProperty(r: Request): string {
  const parts = [r.street, r.city, r.province].filter(Boolean);
  return parts.length ? parts.join(", ") : (r.location ?? "");
}

function filterRequests(
  requests: Request[],
  filters: RequestsFilters,
): Request[] {
  let result = [...requests];

  const searchTrim = filters.search?.trim() ?? "";
  const searchActive = searchTrim.length >= MIN_SEARCH_LENGTH;
  if (searchActive) {
    const q = searchTrim.toLowerCase();
    result = result.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.clientName.toLowerCase().includes(q) ||
        (r.companyName?.toLowerCase().includes(q) ?? false) ||
        (r.location?.toLowerCase().includes(q) ?? false) ||
        (r.serviceType?.toLowerCase().includes(q) ?? false) ||
        (r.code?.toLowerCase().includes(q) ?? false) ||
        (r.clientEmail?.toLowerCase().includes(q) ?? false) ||
        (r.street?.toLowerCase().includes(q) ?? false) ||
        (r.city?.toLowerCase().includes(q) ?? false) ||
        (r.province?.toLowerCase().includes(q) ?? false),
    );
  }

  if (filters.status?.length) {
    const statusKeys = filters.status
      .map(Number)
      .filter((n) => !Number.isNaN(n));
    if (statusKeys.length) {
      result = result.filter((r) => statusKeys.includes(r.statusKey));
    }
  }

  if (filters.date) {
    const filterDate = new Date(filters.date);
    if (!Number.isNaN(filterDate.getTime())) {
      result = result.filter((r) => {
        const d = new Date(r.createdAt);
        return (
          !Number.isNaN(d.getTime()) &&
          d.getFullYear() === filterDate.getFullYear() &&
          d.getMonth() === filterDate.getMonth() &&
          d.getDate() === filterDate.getDate()
        );
      });
    } else {
      result = result.filter((r) => r.createdAt === filters.date);
    }
  }

  return result;
}

export function RequestsPage() {
  const intl = useIntl();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const hasStore = useHasPermission("clients.service_requests.store");
  const hasShow = useHasPermission("clients.service_requests.show");
  const hasView = useHasPermission("clients.service_requests.view");
  const canViewRequest = hasShow || hasView;

  const filters: RequestsFilters = useMemo(
    () => ({
      search: searchParams.get(SEARCH_PARAM_SEARCH) ?? "",
      date: searchParams.get(SEARCH_PARAM_DATE) ?? "",
      status: searchParams.getAll(SEARCH_PARAM_STATUS).filter(Boolean),
    }),
    [searchParams],
  );

  const apiParams = useMemo(
    () => ({
      search: filters.search?.trim() || undefined,
      date: filters.date || undefined,
      status: filters.status?.length
        ? filters.status.map(Number).filter((n) => !Number.isNaN(n))
        : undefined,
    }),
    [filters.search, filters.date, filters.status],
  );

  const {
    data,
    isPending,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteServiceRequests(apiParams);

  const allLoadedRequests = useMemo(
    () => data?.pages.flatMap((p) => p.data) ?? [],
    [data?.pages],
  );

  const firstPageMeta = data?.pages?.[0]?.meta;

  const requests: Request[] = useMemo(() => {
    if (!allLoadedRequests.length) return [];
    return filterRequests(allLoadedRequests, filters);
  }, [allLoadedRequests, filters]);

  const stats = useMemo(() => {
    const list = allLoadedRequests;
    const pending = list.filter((r) => r.statusKey === 1).length;
    const inProgress = list.filter((r) => r.statusKey === 2).length;
    const total = firstPageMeta?.total ?? list.length;
    return { pending, inProgress, total };
  }, [allLoadedRequests, firstPageMeta?.total]);

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { root: null, rootMargin: "120px", threshold: 0 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const hasActiveFilters = useMemo(
    () =>
      (filters.search?.trim()?.length ?? 0) >= MIN_SEARCH_LENGTH ||
      (filters.status?.length ?? 0) > 0 ||
      !!filters.date?.trim(),
    [filters.search, filters.status, filters.date],
  );

  const updateFilter = (
    key: keyof RequestsFilters,
    value: string | string[],
  ) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (key === "status") {
          next.delete(SEARCH_PARAM_STATUS);
          const arr = value as string[];
          arr.forEach((v) => v && next.append(SEARCH_PARAM_STATUS, v));
        } else {
          const param =
            key === "search" ? SEARCH_PARAM_SEARCH : SEARCH_PARAM_DATE;
          const str = value as string;
          if (str === undefined || str === "") next.delete(param);
          else next.set(param, str);
        }
        return next;
      },
      { replace: true },
    );
  };

  const overviewItems = useMemo(
    () => [
      {
        labelKey: "requests.overviewNew",
        count: stats.pending,
        dotColor: "#16a34a",
        onClick: () => updateFilter("status", ["1"]),
      },
      {
        labelKey: "requests.overviewAssessmentComplete",
        count: stats.inProgress,
        dotColor: "#2563eb",
        onClick: () => updateFilter("status", ["2"]),
      },
      {
        labelKey: "requests.overviewOverdue",
        count: 0,
        dotColor: "#dc2626",
      },
      {
        labelKey: "requests.overviewUnscheduled",
        count: 0,
        dotColor: "#9ca3af",
      },
    ],
    [stats.pending, stats.inProgress],
  );

  const handlePendingClick = () => updateFilter("status", ["1"]);
  const handleInProgressClick = () => updateFilter("status", ["2"]);
  const handleTotalClick = () => updateFilter("status", []);

  const handleNewRequest = () => {
    navigate("/requests/new");
  };

  const handleRequestClick = (request: Request) => {
    if (!canViewRequest) return;
    navigate(`/requests/${request.id}`);
  };

  if (isError) {
    return (
      <div className="relative flex flex-col gap-6 min-h-0 isolate">
        <div className="relative flex flex-wrap items-center justify-between gap-4 shrink-0">
          <h1 className="text-2xl font-bold text-gray-900">
            {intl.formatMessage({ id: "requests.title" })}
          </h1>
        </div>
        <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50 px-6 py-12 text-center">
          <p className="text-base font-medium text-red-700">
            {error instanceof Error ? error.message : "Something went wrong"}
          </p>
        </div>
      </div>
    );
  }

  if (isPending) {
    return (
      <div className="relative flex flex-col gap-6 min-h-0 isolate">
        <div className="relative flex flex-wrap items-center justify-between gap-4 shrink-0">
          <h1 className="text-2xl font-bold text-gray-900">
            {intl.formatMessage({ id: "requests.title" })}
          </h1>
          {hasStore && (
            <ButtonComponent
              onClick={handleNewRequest}
              cssClass="e-primary"
              style={{
                backgroundColor: "#060606",
                color: "white",
                borderRadius: "8px",
                padding: "8px 16px",
                fontSize: "14px",
                fontWeight: "500",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                outline: "none",
                border: "none",
                boxShadow: "none",
              }}
            >
              <FiPlus size={18} />
              {intl.formatMessage({ id: "requests.newRequest" })}
            </ButtonComponent>
          )}
        </div>
        <RequestsListSkeleton />
      </div>
    );
  }

  return (
    <div className="relative flex flex-col gap-6 min-h-0 isolate">
      <div className="relative flex flex-wrap items-center justify-between gap-4 shrink-0">
        <h1 className="text-[18px] font-semibold text-foreground">
          {intl.formatMessage({ id: "requests.title" })}
        </h1>
        {hasStore && (
          <ButtonComponent
            onClick={handleNewRequest}
            cssClass="e-primary"
            style={{
              backgroundColor: "#060606",
              color: "white",
              borderRadius: "8px",
              padding: "8px 16px",
              fontSize: "14px",
              fontWeight: "500",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              outline: "none",
              border: "none",
              boxShadow: "none",
            }}
          >
            <FiPlus size={18} />
            {intl.formatMessage({ id: "requests.newRequest" })}
          </ButtonComponent>
        )}
      </div>

      <RequestsStatsRow
        overviewItems={overviewItems}
        pendingCount={stats.pending}
        inProgressCount={stats.inProgress}
        totalCount={stats.total}
        onPendingClick={handlePendingClick}
        onInProgressClick={handleInProgressClick}
        onTotalClick={handleTotalClick}
      />

      <div className="relative">
        <RequestsFilterToolbar
          totalCount={firstPageMeta?.total ?? requests.length}
          dateValue={filters.date ?? ""}
          statusValue={filters.status ?? []}
          searchValue={filters.search ?? ""}
          statusOptions={STATUS_OPTIONS}
          onDateChange={(value) => updateFilter("date", value)}
          onStatusChange={(value) => updateFilter("status", value)}
          onSearchChange={(value) => updateFilter("search", value)}
        />
      </div>

      {requests.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
          <p className="text-base font-medium text-gray-700">
            {hasActiveFilters
              ? intl.formatMessage({ id: "requests.noItems" })
              : intl.formatMessage({ id: "requests.emptyState" })}
          </p>
          {!hasActiveFilters && (
            <p className="mt-2 max-w-md text-sm text-gray-500">
              {intl.formatMessage({ id: "requests.emptyStateHint" })}
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="relative grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 min-[2500px]:grid-cols-4 gap-4">
            {requests.map((request) => {
              const requestedDate = formatListingDate(request.createdAt);
              const propertyDisplay = formatProperty(request);
              return (
                <ListingItemCard
                  key={request.id}
                  variant="request"
                  status={request.status}
                  statusLabel={request.statusLabel}
                  lastActiveAt={request.createdAt}
                  lastActiveLabel={intl.formatMessage({
                    id: "requests.lastActiveAt",
                  })}
                  clientName={request.clientName}
                  companyName={request.companyName}
                  requestTitle={request.title}
                  location={propertyDisplay || undefined}
                  clientEmail={request.clientEmail}
                  requestedLabel={intl.formatMessage({
                    id: "requests.requestedDate",
                  })}
                  requestedDate={requestedDate}
                  onClick={() => handleRequestClick(request)}
                />
              );
            })}
          </div>
          {hasNextPage && (
            <div
              ref={loadMoreRef}
              className="flex min-h-[48px] items-center justify-center py-4"
              aria-hidden
            />
          )}
          {isFetchingNextPage && (
            <p className="text-center text-sm text-gray-500 py-2">
              {intl.formatMessage({ id: "requests.loadingMore" })}
            </p>
          )}
        </>
      )}
    </div>
  );
}
