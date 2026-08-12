import { useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useIntl } from "react-intl";
import { useNavigate, useParams } from "react-router-dom";
import { StatusBadge, FilterMultiselect, ListPagePrimaryActionButton } from "@jadwalh-field/ui";
import type {
  AddRequestFormLocationState,
  Request,
  ViewRequestsListPrefill,
} from "@/modules/requests/types";
import { useInfiniteServiceRequests } from "@/services";
import { useHasPermission } from "@/hooks/usePermission";
import { getEnumsData } from "@/store/enums.slice";
import { getServiceRequestStatusFilterOptionsFromEnums } from "@/modules/requests/service-request-status";
import { ViewRequestsListSkeleton } from "./CardSkeleton";
import { ClientTabListCard } from "../../clients/components/ClientTabListCard";

function formatPropertyLine(r: Request): string {
  const parts = [r.street, r.city, r.province].filter(Boolean);
  return parts.length ? parts.join(", ") : (r.location ?? "");
}

export function ViewRequestsList({
  prefill,
}: {
  prefill?: ViewRequestsListPrefill;
} = {}) {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const { clientId, propertyId } = useParams<{
    clientId: string;
    propertyId: string;
  }>();
  const clientIdNum = Number(clientId);
  const propertyIdNum = Number(propertyId);

  const enumsData = useSelector(getEnumsData);
  const [statusFilter, setStatusFilter] = useState<string>("");

  const hasIndex = useHasPermission("clients.service_requests.index");
  const hasStore = useHasPermission("clients.service_requests.store");
  const hasShow = useHasPermission("clients.service_requests.show");
  const hasView = useHasPermission("clients.service_requests.view");
  const canOpenRequest = hasShow || hasView;
  const isRTL = useIntl().locale === "ar";

  const statusOptions = useMemo(() => {
    const fromEnums = getServiceRequestStatusFilterOptionsFromEnums(
      enumsData?.enums,
    );
    return [
      {
        value: "",
        label: formatMessage({ id: "requests.filter.status.all" }),
      },
      ...fromEnums.map((o) => ({ value: o.value, label: o.label })),
    ];
  }, [enumsData?.enums, formatMessage]);

  const apiParams = useMemo(() => {
    if (!Number.isFinite(clientIdNum) || clientIdNum <= 0) return undefined;
    const statusKeys =
      statusFilter !== ""
        ? [Number(statusFilter)].filter((n) => !Number.isNaN(n))
        : [];
    return {
      client: propertyId ? undefined : clientIdNum,
      address: propertyId ? propertyIdNum : undefined,
      ...(statusKeys.length ? { status: statusKeys } : {}),
    };
  }, [clientIdNum, statusFilter, propertyId, propertyIdNum]);

  const {
    data,
    isPending,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteServiceRequests(apiParams, {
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

  const handleOpenRequest = (r: Request) => {
    if (!canOpenRequest) return;
    navigate(`/requests/${r.id}`);
  };

  const handleAddRequest = () => {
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
    navigate(`/requests/new?${params.toString()}`, { state });
  };

  if (!Number.isFinite(clientIdNum) || clientIdNum <= 0) {
    return (
      <p className="text-sm text-[#6B7280] text-center py-4">
        {formatMessage({ id: "client.details.requests.invalidClient" })}
      </p>
    );
  }

  if (!hasIndex) {
    return (
      <p className="text-sm text-[#6B7280] text-center py-4">
        {formatMessage({ id: "client.details.requests.noPermission" })}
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
            label={formatMessage({ id: "client.details.requests.addRequest" })}
            onClick={handleAddRequest}
          />
        ) : null}

        <div className="flex flex-wrap items-end gap-2 flex-1 min-w-0 justify-end sm:justify-start">
          <FilterMultiselect
            options={statusOptions}
            value={statusFilter ? [statusFilter] : [""]}
            singleSelect
            exclusiveValue=""
            onChange={(next: string[]) => setStatusFilter(next[0] ?? "")}
            placeholder={formatMessage({ id: "requests.status" })}
            className="h-[30px]"
            dropdownMinWidth={isRTL ? "114px" : "200px"}
          />
        </div>
      </div>

      {isPending && <ViewRequestsListSkeleton />}

      {!isPending && rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
          <p className="text-sm text-[#111827] text-center py-6">
            {formatMessage({ id: "client.details.requests.empty" })}
          </p>
        </div>
      ) : (
        !isPending && (
          <ul className="flex flex-col gap-3 list-none p-0 m-0">
            {rows.map((r) => {
              const subtitle = formatPropertyLine(r);
              const titleText =
                r.title ||
                formatMessage({ id: "client.details.requests.noTitle" });
              return (
                <li key={r.id}>
                  <ClientTabListCard
                    title={titleText}
                    onTitleClick={
                      canOpenRequest ? () => handleOpenRequest(r) : undefined
                    }
                    articleClassName="h-[70px] min-h-[70px]"
                    trailing={
                      <StatusBadge
                        status={r.status}
                        label={r.statusLabel}
                        className="shrink-0 h-[18px]! min-h-[18px]!"
                        fontSize={10}
                        lineHeight="14px"
                      />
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
          {formatMessage({ id: "client.details.requests.loadingMore" })}
        </p>
      ) : null}
    </div>
  );
}
