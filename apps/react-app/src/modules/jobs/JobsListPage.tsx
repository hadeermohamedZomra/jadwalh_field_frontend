import { useCallback, useEffect, useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import { useIntl } from "react-intl";
import type { IntlShape } from "react-intl";
import { FiPlus } from "react-icons/fi";
import { ButtonComponent } from "@syncfusion/ej2-react-buttons";
import { useNavigate, useSearchParams } from "react-router-dom";
import { JobsFilterToolbar } from "./components/JobsFilterToolbar";
import { JobsStatsRow } from "./components/JobsStatsRow";
import { JobListCard } from "./components/JobListCard";
import { RequestsListSkeleton } from "../requests/components/cardList/RequestsListSkeleton";
import type { Request, RequestsFilters } from "../requests/types";
import { useInfiniteServiceRequests } from "@/services";
import { useHasPermission } from "@/hooks/usePermission";
import { getEnumsData } from "@/store/enums.slice";
import {
  getServiceRequestStatusFilterOptionsFromEnums,
  ServiceRequestStatusEnum,
} from "../requests/service-request-status";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_PARAM_DATE = "date";
const SEARCH_PARAM_STATUS = "status";
const SEARCH_PARAM_JOB_TYPE = "job_type";

const MIN_SEARCH_LENGTH = 3;

interface JobsListFilters extends RequestsFilters {
  jobType?: string;
}

function filterRequestsBase(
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

function filterJobsList(
  requests: Request[],
  filters: JobsListFilters,
): Request[] {
  let result = filterRequestsBase(requests, filters);
  const jt = filters.jobType?.trim();
  if (jt) {
    const low = jt.toLowerCase();
    result = result.filter((r) =>
      (r.title ?? "").toLowerCase().includes(low),
    );
  }
  return result;
}

function scheduleLineForRequest(request: Request, intl: IntlShape): string {
  if (request.statusKey === ServiceRequestStatusEnum.Upcoming) {
    return intl.formatMessage({ id: "jobs.scheduleNext30Days" });
  }
  const d = new Date(request.createdAt);
  if (Number.isNaN(d.getTime())) return "—";
  return intl.formatDate(d, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** Placeholder totals until the list API exposes amounts (layout matches Figma). */
function formatJobPriceSarPlaceholder(id: string, intl: IntlShape): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (Math.imul(31, h) + id.charCodeAt(i)) | 0;
  }
  const cents = 50_000 + (Math.abs(h) % 9_950_000);
  const amount = cents / 100;
  const n = intl.formatNumber(amount, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${n} ${intl.formatMessage({ id: "jobs.currencySar" })}`;
}

export function JobsListPage() {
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

  const jobTypeOptions = useMemo(
    () => [
      {
        value: "",
        label: intl.formatMessage({ id: "jobs.jobTypeAll" }),
      },
      {
        value: "maintenance",
        label: intl.formatMessage({ id: "jobs.jobType.maintenance" }),
      },
      {
        value: "installation",
        label: intl.formatMessage({ id: "jobs.jobType.installation" }),
      },
      {
        value: "inspection",
        label: intl.formatMessage({ id: "jobs.jobType.inspection" }),
      },
    ],
    [intl],
  );

  const filters: JobsListFilters = useMemo(
    () => ({
      search: searchParams.get(SEARCH_PARAM_SEARCH) ?? "",
      date: searchParams.get(SEARCH_PARAM_DATE) ?? "",
      status: searchParams.getAll(SEARCH_PARAM_STATUS).filter(Boolean),
      jobType: searchParams.get(SEARCH_PARAM_JOB_TYPE) ?? "",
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

  const jobs: Request[] = useMemo(() => {
    if (!allLoadedRequests.length) return [];
    return filterJobsList(allLoadedRequests, filters);
  }, [allLoadedRequests, filters]);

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
      !!filters.date?.trim() ||
      !!filters.jobType?.trim(),
    [filters.search, filters.status, filters.date, filters.jobType],
  );

  type JobsFilterKey = keyof JobsListFilters;

  const updateFilter = useCallback(
    (key: JobsFilterKey, value: string | string[]) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (key === "status") {
            next.delete(SEARCH_PARAM_STATUS);
            const arr = value as string[];
            arr.forEach((v) => v && next.append(SEARCH_PARAM_STATUS, v));
          } else if (key === "jobType") {
            const str = value as string;
            if (str === undefined || str === "") {
              next.delete(SEARCH_PARAM_JOB_TYPE);
            } else {
              next.set(SEARCH_PARAM_JOB_TYPE, str);
            }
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
    },
    [setSearchParams],
  );

  const overviewItems = useMemo(() => {
    const list = allLoadedRequests;
    const endingSoon = list.filter(
      (r) => r.statusKey === ServiceRequestStatusEnum.Upcoming,
    ).length;
    const late = list.filter(
      (r) => r.statusKey === ServiceRequestStatusEnum.Overdue,
    ).length;
    const invoicing = 0;
    const actionRequired = list.filter(
      (r) => r.statusKey === ServiceRequestStatusEnum.Today,
    ).length;
    const unscheduled = list.filter(
      (r) => r.statusKey === ServiceRequestStatusEnum.Unscheduled,
    ).length;
    return [
      {
        labelKey: "jobs.overviewEndingSoon",
        count: endingSoon,
        dotColor: "#9ca3af",
        onClick: () =>
          updateFilter("status", [String(ServiceRequestStatusEnum.Upcoming)]),
      },
      {
        labelKey: "jobs.overviewLate",
        count: late,
        dotColor: "#dc2626",
        onClick: () =>
          updateFilter("status", [String(ServiceRequestStatusEnum.Overdue)]),
      },
      {
        labelKey: "jobs.overviewInvoicing",
        count: invoicing,
        dotColor: "#9ca3af",
      },
      {
        labelKey: "jobs.overviewActionRequired",
        count: actionRequired,
        dotColor: "#f97316",
        onClick: () =>
          updateFilter("status", [String(ServiceRequestStatusEnum.Today)]),
      },
      {
        labelKey: "jobs.overviewUnscheduled",
        count: unscheduled,
        dotColor: "#9ca3af",
        onClick: () =>
          updateFilter("status", [
            String(ServiceRequestStatusEnum.Unscheduled),
          ]),
      },
    ];
  }, [allLoadedRequests, updateFilter]);

  const handleNewJob = () => {
    navigate("/requests/new");
  };

  const handleJobClick = (request: Request) => {
    if (!canViewRequest) return;
    navigate(`/jobs/${request.id}`);
  };

  const addressCount = (r: Request): number =>
    r.street || r.city || r.province || r.location ? 1 : 0;

  if (isError) {
    return (
      <div className="relative flex flex-col gap-6 min-h-0 isolate">
        <div className="relative flex flex-wrap items-center justify-between gap-4 shrink-0">
          <h1 className="text-2xl font-bold text-gray-900">
            {intl.formatMessage({ id: "jobs.title" })}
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
          <h1 className="text-[18px] font-semibold text-foreground">
            {intl.formatMessage({ id: "jobs.title" })}
          </h1>
          {hasStore && (
            <ButtonComponent
              onClick={handleNewJob}
              cssClass="e-primary"
              style={{
                backgroundColor: "#060606",
                color: "white",
                borderRadius: "8px",
                width: "40px",
                height: "40px",
                minWidth: "40px",
                padding: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                outline: "none",
                border: "none",
                boxShadow: "none",
              }}
              aria-label={intl.formatMessage({ id: "jobs.newJobAria" })}
            >
              <FiPlus size={20} aria-hidden />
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
        <h1 className="text-2xl md:text-[28px] font-bold text-gray-900 tracking-tight">
          {intl.formatMessage({ id: "jobs.title" })}
        </h1>
        {hasStore && (
          <ButtonComponent
            onClick={handleNewJob}
            cssClass="e-primary"
            style={{
              backgroundColor: "#060606",
              color: "white",
              borderRadius: "8px",
              width: "44px",
              height: "44px",
              minWidth: "44px",
              padding: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              outline: "none",
              border: "none",
              boxShadow: "none",
            }}
            aria-label={intl.formatMessage({ id: "jobs.newJobAria" })}
          >
            <FiPlus size={22} strokeWidth={2.25} aria-hidden />
          </ButtonComponent>
        )}
      </div>

      <JobsStatsRow
        overviewItems={overviewItems}
        periodLabel={intl.formatMessage({ id: "jobs.periodPast30Days" })}
        recentVisitsValue={intl.formatMessage({
          id: "jobs.recentVisitsSampleValue",
        })}
        recentVisitsChange={intl.formatMessage({
          id: "jobs.recentVisitsSampleDelta",
        })}
        scheduledVisitsValue={intl.formatMessage({
          id: "jobs.scheduledVisitsSampleValue",
        })}
        scheduledVisitsChange={intl.formatMessage({
          id: "jobs.scheduledVisitsSampleDelta",
        })}
      />

      <div className="relative">
        <JobsFilterToolbar
          totalCount={firstPageMeta?.total ?? jobs.length}
          jobTypeValue={filters.jobType ?? ""}
          jobTypeOptions={jobTypeOptions}
          dateValue={filters.date ?? ""}
          statusValue={filters.status ?? []}
          searchValue={filters.search ?? ""}
          statusOptions={statusFilterOptions}
          onJobTypeChange={(value) => updateFilter("jobType", value)}
          onDateChange={(value) => updateFilter("date", value)}
          onStatusChange={(value) => updateFilter("status", value)}
          onSearchChange={(value) => updateFilter("search", value)}
        />
      </div>

      {jobs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
          <p className="text-base font-medium text-gray-700">
            {(filters.search?.trim().length ?? 0) >= MIN_SEARCH_LENGTH
              ? intl.formatMessage({ id: "jobs.noSearchResults" })
              : hasActiveFilters
                ? intl.formatMessage({ id: "jobs.noItems" })
                : intl.formatMessage({ id: "jobs.emptyState" })}
          </p>
          {!hasActiveFilters &&
            (filters.search?.trim().length ?? 0) < MIN_SEARCH_LENGTH && (
              <p className="mt-2 max-w-md text-sm text-gray-500">
                {intl.formatMessage({ id: "jobs.emptyStateHint" })}
              </p>
            )}
        </div>
      ) : (
        <>
          <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {jobs.map((job) => {
              const addrN = addressCount(job);
              const addressSummary =
                addrN === 0
                  ? intl.formatMessage({ id: "jobs.addressCountNone" })
                  : addrN === 1
                    ? intl.formatMessage({ id: "jobs.addressCountOne" })
                    : intl.formatMessage(
                        { id: "jobs.addressCountMany" },
                        { count: addrN },
                      );
              const subtitle =
                (job.companyName ?? "").trim() ||
                (job.title ?? "").trim() ||
                undefined;
              return (
                <JobListCard
                  key={job.id}
                  status={job.status}
                  statusLabel={job.statusLabel}
                  priceLabel={formatJobPriceSarPlaceholder(job.id, intl)}
                  clientName={job.clientName}
                  subtitle={subtitle}
                  scheduleLabel={scheduleLineForRequest(job, intl)}
                  addressSummary={addressSummary}
                  assigneeSummary={intl.formatMessage(
                    { id: "jobs.assigneeCount" },
                    { count: 1 },
                  )}
                  onClick={() => handleJobClick(job)}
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
              {intl.formatMessage({ id: "jobs.loadingMore" })}
            </p>
          )}
        </>
      )}
    </div>
  );
}
