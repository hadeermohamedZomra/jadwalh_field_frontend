import { useCallback, useEffect, useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import { useIntl } from "react-intl";
import { ButtonComponent } from "@syncfusion/ej2-react-buttons";
import { FiPlus } from "react-icons/fi";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ListingItemCard } from "@jadwalh-field/ui";
import { RequestsFilterToolbar } from "./components/cardList/RequestsFilterToolbar";
import { RequestsStatsRow } from "./components/cardList/RequestsStatsRow";
import type { Request, RequestsFilters } from "./types";
import { useInfiniteServiceRequests } from "@/services";
import { useHasPermission } from "@/hooks/usePermission";
import { getEnumsData } from "@/store/enums.slice";
import {
  getServiceRequestStatusFilterOptionsFromEnums,
  ServiceRequestStatusEnum,
} from "./service-request-status";
import { ListSkeleton } from "../clients/components/cardList/ListSkeleton";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_PARAM_DATE = "date";
const SEARCH_PARAM_STATUS = "status";
const SEARCH_PARAM_PAGE = "page";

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
  const enumsData = useSelector(getEnumsData);
  const statusFilterOptions = useMemo(
    () => getServiceRequestStatusFilterOptionsFromEnums(enumsData?.enums),
    [enumsData?.enums],
  );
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
      search:
        (filters.search?.trim().length ?? 0) >= MIN_SEARCH_LENGTH
          ? filters.search!.trim()
          : undefined,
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
  /** Overview + metric counts from GET service-requests `stats` (first page). */
  const listStats = data?.pages?.[0]?.stats;

  const requests: Request[] = useMemo(() => {
    if (!allLoadedRequests.length) return [];
    return filterRequests(allLoadedRequests, filters);
  }, [allLoadedRequests, filters]);

  const totalForMetrics =
    listStats?.total ?? firstPageMeta?.total ?? requests.length;

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  /** Same infinite-scroll pattern as `ClientsPage` (`loadMoreRef` + observer guards). */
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

  const hasActiveFilters = useMemo(
    () =>
      (filters.search?.trim()?.length ?? 0) >= MIN_SEARCH_LENGTH ||
      (filters.status?.length ?? 0) > 0 ||
      !!filters.date?.trim(),
    [filters.search, filters.status, filters.date],
  );

  const updateFilter = useCallback(
    (key: keyof RequestsFilters, value: string | string[]) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete(SEARCH_PARAM_PAGE);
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
        { replace: true, preventScrollReset: true },
      );
    },
    [setSearchParams],
  );

  const overviewItems = useMemo(() => {
    const s = listStats;
    return [
      {
        labelKey: "requests.overviewNew",
        count: s?.pending ?? 0,
        dotColor: "#4F46E5",
        onClick: () =>
          updateFilter("status", [String(ServiceRequestStatusEnum.New)]),
      },
      {
        labelKey: "requests.overviewAssessmentComplete",
        count: s?.in_progress ?? 0,
        dotColor: "#15803D",
        onClick: () =>
          updateFilter("status", [
            String(ServiceRequestStatusEnum.AssessmentComplete),
          ]),
      },
      {
        labelKey: "requests.overviewOverdue",
        count: s?.overdue ?? 0,
        dotColor: "#dc2626",
        onClick: () =>
          updateFilter("status", [String(ServiceRequestStatusEnum.Overdue)]),
      },
      {
        labelKey: "requests.overviewUnscheduled",
        count: s?.unscheduled ?? 0,
        dotColor: "#6B7280",
        onClick: () =>
          updateFilter("status", [
            String(ServiceRequestStatusEnum.Unscheduled),
          ]),
      },
    ];
  }, [listStats, updateFilter]);

  const handlePendingClick = () =>
    updateFilter("status", [String(ServiceRequestStatusEnum.New)]);
  const handleInProgressClick = () =>
    updateFilter("status", [
      String(ServiceRequestStatusEnum.AssessmentComplete),
    ]);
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

  return (
    <div className="relative flex flex-col gap-3 min-h-0 isolate p-6">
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
              border: "1px solid #4F46E5",
              boxShadow: "none",
            }}
          >
            <FiPlus size={20} className="block shrink-0 text-current" />
            {intl.formatMessage({ id: "requests.newRequest" })}
          </ButtonComponent>
        )}
      </div>
      <div className="w-[110%] bg-[#E5E7EB] h-[1px] relative left-[-5%]"></div>

      <RequestsStatsRow
        overviewItems={overviewItems}
        pendingCount={listStats?.pending ?? 0}
        inProgressCount={listStats?.in_progress ?? 0}
        totalCount={totalForMetrics}
        onPendingClick={handlePendingClick}
        onInProgressClick={handleInProgressClick}
        onTotalClick={handleTotalClick}
      />

      <div className="relative py-3">
        <RequestsFilterToolbar
          totalCount={firstPageMeta?.total ?? requests.length}
          dateValue={filters.date ?? ""}
          statusValue={filters.status ?? []}
          searchValue={filters.search ?? ""}
          statusOptions={statusFilterOptions}
          onDateChange={(value) => updateFilter("date", value)}
          onStatusChange={(value) => updateFilter("status", value)}
          onSearchChange={(value) => updateFilter("search", value)}
        />
      </div>

      {isPending && <ListSkeleton />}
      {!isPending && !isError && (
        <>
          {requests.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
              <p className="text-base font-medium text-gray-700">
                {(filters.search?.trim().length ?? 0) >= MIN_SEARCH_LENGTH
                  ? intl.formatMessage({ id: "requests.noSearchResults" })
                  : hasActiveFilters
                    ? intl.formatMessage({ id: "requests.noItems" })
                    : intl.formatMessage({ id: "requests.emptyState" })}
              </p>
              {!hasActiveFilters &&
                (filters.search?.trim().length ?? 0) < MIN_SEARCH_LENGTH && (
                  <p className="mt-2 max-w-md text-sm text-gray-500">
                    {intl.formatMessage({ id: "requests.emptyStateHint" })}
                  </p>
                )}
            </div>
          ) : (
            <>
              <div className="relative grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 min-[2500px]:grid-cols-4 gap-4">
                {requests.map((request) => {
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
                      clientName={
                        request.clientTitle
                          ? request.clientTitle + " " + request.clientName
                          : request.clientName
                      }
                      clientId={Number(request.clientId)}
                      companyName={request.companyName}
                      requestTitle={request.title}
                      location={propertyDisplay || undefined}
                      clientEmail={request.clientEmail}
                      requestedLabel={intl.formatMessage({
                        id: "requests.requestedDate",
                      })}
                      requestedDate={request.createdAt}
                      onClick={() => handleRequestClick(request)}
                    />
                  );
                })}
              </div>
              <div ref={loadMoreRef} className="h-4 shrink-0" aria-hidden />
              {isFetchingNextPage && (
                <p className="text-center text-sm text-gray-500 py-2">
                  {intl.formatMessage({ id: "requests.loadingMore" })}
                </p>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
