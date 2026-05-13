import { useCallback, useEffect, useRef, useMemo } from "react";
import { useGetAllTeamMembers } from "@/services/team-service";
import { ViewVisitsList } from "../../../CommonTabs/visitsTab/ViewVisitsList";
import { useGetVisitsProperty } from "@/services/client-service";
import { useHasPermission } from "@/hooks/usePermission";
import type { VisitRow } from "../../../CommonTabs/visitsTab/types";
import { ViewJobsListSkeleton } from "@/modules/CommonTabs/jobsTab/jobCardSkeleton";
import { useIntl } from "react-intl";
import { useSearchParams } from "react-router-dom";

export function PropertyVisitsTab({
  id,
  addressId,
}: {
  id: string;
  addressId: string;
}) {
  const { data: teamMembers = [] } = useGetAllTeamMembers();
  const hasIndex = useHasPermission("clients.addresses.visits.list");

  const [searchParams, setSearchParams] = useSearchParams();
  const { formatMessage } = useIntl();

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
    const p: { status?: number[] } = {};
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
    isPending,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useGetVisitsProperty(id, addressId, visitsParams, {
    enabled: Boolean(id && hasIndex),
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

  if (!hasIndex) {
    return (
      <p className="text-sm text-[#6B7280] text-center py-4">
        {formatMessage({ id: "client.details.addresses.noPermission" })}
      </p>
    );
  }

  if (isPending) {
    return <ViewJobsListSkeleton />;
  }

  return (
    !isPending && (
      <>
        <ViewVisitsList
          jobId={id}
          listJobIdIsVisitParentJob={false}
          visits={rows as VisitRow[]}
          summary={summary}
          isLoading={false}
          teamMemberOptions={teamMemberOptions}
          hideActions={true}
          statusFilter={visitStatusParam}
          onStatusFilterChange={onVisitStatusFilterChange}
          moduleName="property"
        />
        <div ref={loadMoreRef} className="h-4 shrink-0" aria-hidden />
      </>
    )
  );
}
