import { useCallback, useEffect, useRef, useMemo } from "react";
import { useIntl } from "react-intl";
import { useSearchParams } from "react-router-dom";
import { useGetAllTeamMembers } from "@/services/team-service";
import { ViewVisitsList } from "../../../CommonTabs/visitsTab/ViewVisitsList";
import { useGetVisitsJob, type JobDetailApiResponse } from "@/services/jobs-service";
import { useHasPermission } from "@/hooks/usePermission";
import type { VisitRow } from "../../../CommonTabs/visitsTab/types";
import { ViewJobsListSkeleton } from "@/modules/CommonTabs/jobsTab/jobCardSkeleton";

export function JobVisitsTab({
  jobId,
  jobDetailRaw,
}: {
  jobId: string;
  jobDetailRaw: JobDetailApiResponse | undefined;
}) {
  const { data: teamMembers = [] } = useGetAllTeamMembers();
  const hasIndex = useHasPermission("jobs.visits.index");
  const { formatMessage } = useIntl();
  const [searchParams, setSearchParams] = useSearchParams();

  const visitStatusParam = useMemo(() => {
    const s = searchParams.get("visitStatus");
    if (s == null || s === "") return "";
    if (/^[0-6]$/.test(s)) return s;
    return "";
  }, [searchParams]);

  const onVisitStatusFilterChange = useCallback(
    (value: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value === "") {
            next.delete("visitStatus");
          } else {
            next.set("visitStatus", value);
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const visitsParams = useMemo(() => {
    const p: { limit: number; status?: number[] } = { limit: 10 };
    if (visitStatusParam !== "") {
      const n = parseInt(visitStatusParam, 10);
      if (Number.isFinite(n)) {
        p.status = [n];
      }
    }
    return p;
  }, [visitStatusParam]);

  const {
    data,
    isError,
    error,
    isPending,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useGetVisitsJob(jobId, visitsParams, {
    enabled: Boolean(jobId && hasIndex),
  });

  const rows = useMemo(
    () => data?.pages.flatMap((p: { data: unknown[] }) => p.data) ?? [],
    [data?.pages],
  );

  const summary = useMemo(() => data?.pages[0]?.summary ?? {}, [data?.pages]);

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

  const teamMemberOptions = useMemo(
    () =>
      teamMembers.map((u) => ({
        value: String(u.id),
        text: u.name?.trim() || u.email || String(u.id),
      })),
    [teamMembers],
  );

  if (isError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-6 text-center">
        <p className="text-sm font-medium text-red-700">
          {error instanceof Error ? error.message : "Something went wrong"}
        </p>
      </div>
    );
  }

  if (isPending) {
    return <ViewJobsListSkeleton />;
  }

  
  if (!hasIndex) {
    return (
      <p className="text-sm text-[#6B7280] text-center py-4">
        {formatMessage({ id: "client.details.jobs.noPermission" })}
      </p>
    );
  }
  
  return (
    !isPending && (
      <>
        <ViewVisitsList
          jobId={jobId}
          jobDetailRaw={jobDetailRaw}
          visits={rows as VisitRow[]}
          summary={summary}
          isLoading={false}
          teamMemberOptions={teamMemberOptions}
          statusFilter={visitStatusParam}
          onStatusFilterChange={onVisitStatusFilterChange}
          moduleName="job"
        />
        <div ref={loadMoreRef} className="h-4 shrink-0" aria-hidden />
      </>
    )
  );
}
