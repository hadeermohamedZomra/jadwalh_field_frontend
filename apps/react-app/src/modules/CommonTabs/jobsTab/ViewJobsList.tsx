import { useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import type { IntlShape } from "react-intl";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import {
  StatusBadge,
  FilterSelect,
  ListPagePrimaryActionButton,
} from "@jadwalh-field/ui";
import type { Job } from "@/modules/jobs/types";
import type {
  AddRequestFormLocationState,
  ViewRequestsListPrefill,
} from "@/modules/requests/types";
import { useInfiniteJobs } from "@/services";
import { parseInvoiceAmount } from "@/services/invoice-service";
import { useHasPermission } from "@/hooks/usePermission";
import { getJobsStatusFilterOptions } from "@/modules/jobs/jobs-list-filters";
import { getProfileData } from "@/store/profile.slice";
import type { ProfileCurrencyValue } from "@/services/types";
import {
  formatAmountWithProfileCurrency,
  getProfileCurrencyCode,
} from "@/utils/profile-currency";
import { ViewJobsListSkeleton } from "./jobCardSkeleton";
import { ClientTabListCard } from "../../clients/components/ClientTabListCard";

function formatPropertyLine(job: Job): string {
  const parts = [job.street, job.city, job.province].filter(Boolean);
  return parts.length ? parts.join(", ") : (job.location ?? "");
}

function formatJobPrice(
  job: Job,
  intl: IntlShape,
  currencyCode: ProfileCurrencyValue,
): string {
  if (job.totalCost != null && Number.isFinite(Number(job.totalCost))) {
    return formatAmountWithProfileCurrency(
      Number(job.totalCost),
      intl,
      currencyCode,
    );
  }
  const jv = (job.jobValue ?? "").trim();
  if (jv) {
    const parsed = parseInvoiceAmount(jv);
    if (parsed != null) {
      return formatAmountWithProfileCurrency(parsed, intl, currencyCode);
    }
    const currency = getProfileCurrencyCode(currencyCode, intl.locale);
    return currency ? `${jv} ${currency}` : jv;
  }
  return "";
}

export function ViewJobsList({
  prefill,
}: {
  prefill?: ViewRequestsListPrefill;
} = {}) {
  const intl = useIntl();
  const navigate = useNavigate();
  const profileData = useSelector(getProfileData);
  const currencyCode = profileData?.currency ?? "";
  const { clientId, propertyId } = useParams<{
    clientId: string;
    propertyId: string;
  }>();
  const clientIdNum = Number(clientId);

  const [statusFilter, setStatusFilter] = useState("");

  const hasIndex = useHasPermission("clients.service_requests.index");
  const hasStore = useHasPermission("clients.service_requests.store");
  const hasShow = useHasPermission("clients.service_requests.show");
  const hasView = useHasPermission("clients.service_requests.view");
  const canOpenJob = hasShow || hasView;
  const propertyIdNum = Number(propertyId);

  const statusOptions = useMemo(() => getJobsStatusFilterOptions(intl), [intl]);

  const { formatMessage } = intl;

  const apiParams = useMemo(() => {
    if (!Number.isFinite(clientIdNum) || clientIdNum <= 0) return undefined;
    const status =
      statusFilter !== ""
        ? [Number(statusFilter)].filter((n) => !Number.isNaN(n))
        : undefined;
    return {
      client: propertyId ? undefined : clientIdNum,
      status: status?.length ? status : undefined,
      address: propertyId ? Number(propertyId) : undefined,
    };
  }, [clientIdNum, statusFilter, propertyId]);

  const {
    data,
    isPending,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteJobs(apiParams, {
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

  const handleOpenJob = (job: Job) => {
    if (!canOpenJob) return;
    navigate(`/jobs/${job.id}`);
  };

  const handleAddJob = () => {
    const params = new URLSearchParams();
    params.set("client_id", String(clientIdNum));

    const state: AddRequestFormLocationState = { clientId: clientIdNum };
    if (prefill?.clientName?.trim()) {
      state.clientName = prefill.clientName.trim();
    }
    if (
      propertyId &&
      Number.isFinite(propertyIdNum) &&
      propertyIdNum > 0
    ) {
      params.set("property_id", String(propertyIdNum));
      state.propertyId = propertyIdNum;
      if (prefill?.propertyDisplayText?.trim()) {
        state.propertyDisplayText = prefill.propertyDisplayText.trim();
      }
    }
    navigate(`/jobs/new?${params.toString()}`, { state });
  };

  if (!Number.isFinite(clientIdNum) || clientIdNum <= 0) {
    return (
      <p className="text-sm text-[#6B7280] text-center py-4">
        {formatMessage({ id: "client.details.jobs.invalidClient" })}
      </p>
    );
  }

  if (!hasIndex) {
    return (
      <p className="text-sm text-[#6B7280] text-center py-4">
        {formatMessage({ id: "client.details.jobs.noPermission" })}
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
            label={formatMessage({ id: "client.details.jobs.addJob" })}
            onClick={handleAddJob}
          />
        ) : null}

        <div className="flex flex-wrap items-end gap-2 flex-1 min-w-0 justify-end sm:justify-start">
          <FilterSelect
            options={statusOptions}
            value={statusFilter}
            onChange={(v) => setStatusFilter(v)}
            placeholder={formatMessage({ id: "jobs.status" })}
            className="h-[30px]"
            dropdownMinWidth="114px"
          />
        </div>
      </div>

      {isPending && <ViewJobsListSkeleton />}

      {!isPending && rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
          <p className="text-sm text-[#111827] text-center py-6">
            {formatMessage({ id: "client.details.jobs.empty" })}
          </p>
        </div>
      ) : (
        !isPending && (
          <ul className="flex flex-col gap-3 list-none p-0 m-0">
            {rows.map((job) => {
              const subtitle = formatPropertyLine(job);
              const name = job.title?.trim() || "";
              const locale = intl.locale.toLowerCase();
              const titleDir = locale.startsWith("ar") ? "rtl" : "ltr";
              const titleLine = (
                <span
                  dir={titleDir}
                  className="block min-w-0 truncate text-start"
                >
                  {formatMessage({
                    id: "client.details.jobs.cardTitlePrefix",
                  })}{" "}
                  <span
                    dir="ltr"
                    className="inline tabular-nums whitespace-nowrap"
                  >
                    {job.jobId}
                  </span>{" "}
                  <bdi>{name}</bdi>
                </span>
              );
              return (
                <li key={job.id}>
                  <ClientTabListCard
                    title={titleLine}
                    onTitleClick={
                      canOpenJob ? () => handleOpenJob(job) : undefined
                    }
                    articleClassName="h-[70px] min-h-[70px]"
                    trailing={
                      <>
                        <span className="text-sm font-bold tabular-nums text-[#111827] whitespace-nowrap">
                          {formatJobPrice(job, intl, currencyCode)}
                        </span>
                        <StatusBadge
                          status={job.status}
                          label={job.statusLabel}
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
          {formatMessage({ id: "client.details.jobs.loadingMore" })}
        </p>
      ) : null}
    </div>
  );
}
