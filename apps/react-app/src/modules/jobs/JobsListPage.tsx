import { useCallback, useEffect, useMemo, useRef } from "react";
import { useIntl } from "react-intl";
import type { IntlShape } from "react-intl";
import { FiPlus } from "react-icons/fi";
import { ButtonComponent } from "@syncfusion/ej2-react-buttons";
import { useNavigate, useSearchParams } from "react-router-dom";
import { JobsFilterToolbar } from "./components/JobsFilterToolbar";
import { JobsStatsRow, type JobsOverviewItem } from "./components/JobsStatsRow";
import { ListingItemCard } from "@jadwalh-field/ui";
import { getJobsStatusFilterOptions } from "./jobs-list-filters";
import type { RequestsFilters } from "../requests/types";
import { useInfiniteJobs } from "@/services";
import type { Job, JobsListFilters } from "./types";
import { useHasPermission } from "@/hooks/usePermission";
import { ListSkeleton } from "../clients/components/cardList/ListSkeleton";
import { JobsStatusEnum } from "./jobs-list-filters";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_PARAM_DATE = "date";
const SEARCH_PARAM_STATUS = "status";
const SEARCH_PARAM_JOB_TYPE = "job_type";
const SEARCH_PARAM_PAGE = "page";

const MIN_SEARCH_LENGTH = 3;

function filterRequestsBase(requests: Job[], filters: RequestsFilters): Job[] {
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

function filterJobsList(requests: Job[], filters: JobsListFilters): Job[] {
  let result = filterRequestsBase(requests, filters);
  const jt = filters.jobType?.trim();
  if (jt === "one_off") {
    result = result.filter((r) => !r.isRecurring);
  } else if (jt === "recurring") {
    result = result.filter((r) => r.isRecurring === true);
  }
  return result;
}

/** Fallback cost when API omits `totalCost` (deterministic placeholder). */
// function formatJobPriceSarPlaceholder(id: string, intl: IntlShape): string {
//   let h = 0;
//   for (let i = 0; i < id.length; i++) {
//     h = (Math.imul(31, h) + id.charCodeAt(i)) | 0;
//   }
//   const cents = 50_000 + (Math.abs(h) % 9_950_000);
//   const amount = cents / 100;
//   const n = intl.formatNumber(amount, {
//     minimumFractionDigits: 2,
//     maximumFractionDigits: 2,
//   });
//   return `${n} ${intl.formatMessage({ id: "jobs.currencySar" })}`;
// }

// function formatTotalCostForJob(r: Job, intl: IntlShape): string {
//   if (r.totalCost != null && Number.isFinite(Number(r.totalCost))) {
//     const n = intl.formatNumber(Number(r.totalCost), {
//       minimumFractionDigits: 2,
//       maximumFractionDigits: 2,
//     });
//     return `${n} ${intl.formatMessage({ id: "jobs.currencySar" })}`;
//   }
//   return formatJobPriceSarPlaceholder(r.id.toString(), intl);
// }

// /** Calendar row: first incomplete visit, else upcoming hint, else created date (matches design). */
// function scheduleLineForJob(job: Job, intl: IntlShape): string {
//   if (job.firstVisitDate) {
//     const d = new Date(job.firstVisitDate);
//     if (!Number.isNaN(d.getTime())) {
//       return intl.formatDate(d, {
//         year: "numeric",
//         month: "long",
//         day: "numeric",
//       });
//     }
//     return job.firstVisitDate;
//   }
//   if (job.statusKey === ServiceRequestStatusEnum.Upcoming) {
//     return intl.formatMessage({ id: "jobs.scheduleNext30Days" });
//   }
//   const d = new Date(job.createdAt);
//   if (Number.isNaN(d.getTime())) return "—";
//   return intl.formatDate(d, {
//     year: "numeric",
//     month: "long",
//     day: "numeric",
//   });
// }

function addressCount(r: Job): number {
  return r.street || r.city || r.province || r.location ? 1 : 0;
}

function addressCountSummaryLabel(job: Job, intl: IntlShape): string {
  const n = addressCount(job);
  if (n === 0) return intl.formatMessage({ id: "jobs.addressCountNone" });
  if (n === 1) return intl.formatMessage({ id: "jobs.addressCountOne" });
  return intl.formatMessage({ id: "jobs.addressCountMany" }, { count: n });
}

export function JobsListPage() {
  const intl = useIntl();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const statusFilterOptions = useMemo(
    () => getJobsStatusFilterOptions(intl),
    [intl],
  );

  const hasStore = useHasPermission("clients.service_requests.store");
  const hasShow = useHasPermission("clients.service_requests.show");
  const hasView = useHasPermission("clients.service_requests.view");
  const canViewRequest = hasShow || hasView;

  const jobTypeOptions = useMemo(
    () => [
      {
        value: "1",
        label: intl.formatMessage({ id: "jobs.jobTypeOneOff" }),
      },
      {
        value: "2",
        label: intl.formatMessage({ id: "jobs.jobTypeRecurring" }),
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

  /** Omit `date` from API params so date filter only narrows the list client-side; overview / sprint stats stay aligned with loaded pages (not narrowed by date). */
  const apiParams = useMemo(
    () => ({
      search:
        (filters.search?.trim().length ?? 0) >= MIN_SEARCH_LENGTH
          ? filters.search!.trim()
          : undefined,
      status: filters.status?.length
        ? filters.status.map(Number).filter((n) => !Number.isNaN(n))
        : undefined,
    }),
    [filters.search, filters.status],
  );

  const {
    data,
    isPending,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteJobs(apiParams);

  const allLoadedJobs = useMemo(
    () => data?.pages.flatMap((p) => p.data) ?? [],
    [data?.pages],
  );

  const firstPageMeta = data?.pages?.[0]?.meta;

  const jobs: Job[] = useMemo(() => {
    if (!allLoadedJobs.length) return [];
    return filterJobsList(allLoadedJobs, filters);
  }, [allLoadedJobs, filters]);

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
          next.delete(SEARCH_PARAM_PAGE);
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
        { replace: true, preventScrollReset: true },
      );
    },
    [setSearchParams],
  );

  /** Overview counts from GET member/jobs `stats` (first page only). */
  const stats = data?.pages?.[0]?.stats;

  const overviewItems = useMemo((): JobsOverviewItem[] => {
    const s = stats;
    return [
      {
        labelKey: "jobs.overviewEndingSoon",
        count: s?.ending_soon ?? 0,
        dotColor: "#9CA3AF",
      },
      {
        labelKey: "jobs.overviewLate",
        count: s?.late ?? 0,
        dotColor: "#EF4444",
        onClick: () =>
          updateFilter("status", [String(JobsStatusEnum.Late)]),
      },
      {
        labelKey: "jobs.overviewInvoicing",
        count: s?.invoicing ?? 0,
        dotColor: "#F59E0B",
        onClick: () =>
          updateFilter("status", [
            String(JobsStatusEnum["Requires Invoices"]),
          ]),
      },
      {
        labelKey: "jobs.overviewActionRequired",
        count: s?.action_required ?? 0,
        dotColor: "#8B5CF6",
      },
      {
        labelKey: "jobs.overviewUnscheduled",
        count: s?.unscheduled ?? 0,
        dotColor: "#6B7280",
        onClick: () =>
          updateFilter("status", [String(JobsStatusEnum.Unscheduled)]),
      },
    ];
  }, [stats, updateFilter]);

  const handleNewJob = () => {
    navigate("/jobs/new");
  };

  const handleJobClick = (job: Job) => {
    if (!canViewRequest) return;
    navigate(`/jobs/${job.id}`);
  };

  if (isError) {
    return (
      <div className="relative flex flex-col gap-6 min-h-0 isolate">
        <div className="relative flex flex-wrap items-center justify-between gap-4 shrink-0">
          <h1 className="text-[18px] font-semibold text-foreground">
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

  return (
    <div className="relative flex flex-col gap-3 min-h-0 isolate">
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
              padding: "0px 16px",
              fontSize: "14px",
              fontWeight: "500",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              outline: "none",
              height: "34px",
              minHeight: "34px",
              border: "1px solid #4F46E5",
              boxShadow: "none",
            }}
            aria-label={intl.formatMessage({ id: "jobs.newJobAria" })}
          >
            <FiPlus size={18} />
            {intl.formatMessage({ id: "jobs.newJob" })}
          </ButtonComponent>
        )}
      </div>

      <div className="w-[110%] bg-[#E5E7EB] h-[1px] relative left-[-5%]"></div>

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

      <div className="relative py-3">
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

      {isPending ? (
        <ListSkeleton />
      ) : jobs.length === 0 ? (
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
              const company = (job.companyName ?? "").trim() || undefined;
              const titleVal = (job.title_value ?? "").trim();
              const clientName =
                job.title_key !== 0 && titleVal
                  ? `${titleVal} ${job.clientName}`
                  : job.clientName;
              return (
                <ListingItemCard
                  key={job.id}
                  variant="request"
                  status={job.status}
                  statusLabel={job.statusLabel}
                  lastActiveAt={job.createdAt}
                  lastActiveLabel={intl.formatMessage({
                    id: "requests.lastActiveAt",
                  })}
                  clientId={job.clientId}
                  clientName={clientName}
                  companyName={company}
                  requestTitle=""
                  addressFooterLabel={addressCountSummaryLabel(job, intl)}
                  code={String(job.jobId)}
                  requestedLabel={intl.formatMessage({
                    id: "requests.requestedDate",
                  })}
                  requestedDate={job.createdAt}
                  onClick={() => handleJobClick(job)}
                />
              );
            })}
          </div>
          <div ref={loadMoreRef} className="h-4 shrink-0" aria-hidden />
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
