import { useMemo, useRef, useEffect } from "react";
import { useIntl } from "react-intl";
import { FiPlus } from "react-icons/fi";
import { ButtonComponent } from "@syncfusion/ej2-react-buttons";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ClientsFilterToolbar } from "./components/cardList/ClientsFilterToolbar";
import { ClientsStatsRow } from "./components/cardList/ClientsStatsRow";
import { ClientsListSkeleton } from "./components/cardList/ClientsListSkeleton";
import type { Client, ClientsFilters } from "./types";
import { useGetClientsInfinite } from "@/services/client-service";
import { getEnumsData } from "@/store/enums.slice";
import { ListingItemCard } from "@jadwalh-field/ui";
import type { FilterMultiselectOption } from "@jadwalh-field/ui";
import { mapClientListItemToClient } from "./utils/clientListMapper";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_PARAM_DATE = "date";
const SEARCH_PARAM_STATUS = "status";

const DEFAULT_STATUS_OPTIONS: FilterMultiselectOption[] = [
  { value: "1", label: "Lead" },
  { value: "2", label: "Active" },
  { value: "3", label: "Archived" },
];

export function ClientsPage() {
  const intl = useIntl();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const filters: ClientsFilters = useMemo(
    () => ({
      search: searchParams.get(SEARCH_PARAM_SEARCH) ?? "",
      date: searchParams.get(SEARCH_PARAM_DATE) ?? "",
      status: searchParams.getAll(SEARCH_PARAM_STATUS).filter(Boolean),
    }),
    [searchParams]
  );

  const updateFilter = (key: keyof ClientsFilters, value: string | string[]) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (key === "status") {
        next.delete(SEARCH_PARAM_STATUS);
        const arr = value as string[];
        arr.forEach((v) => v && next.append(SEARCH_PARAM_STATUS, v));
      } else {
        const param = key === "search" ? SEARCH_PARAM_SEARCH : SEARCH_PARAM_DATE;
        const str = value as string;
        if (str === undefined || str === "") next.delete(param);
        else next.set(param, str);
      }
      return next;
    }, { replace: true });
  };

  const enumsData = useSelector(getEnumsData);
  const statusOptions: FilterMultiselectOption[] = useMemo(() => {
    const raw = enumsData?.enums?.client_status_enums;
    if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_STATUS_OPTIONS;
    return raw.filter((o: { value: string }) => o.value !== "");
  }, [enumsData?.enums?.client_status_enums]);

  const apiParams = useMemo(() => {
    const statusIds =
      Array.isArray(filters.status) && filters.status.length > 0
        ? filters.status.map(Number).filter((n) => !Number.isNaN(n))
        : undefined;
    return {
      search: (filters.search?.trim().length ?? 0) >= 3 ? filters.search!.trim() : undefined,
      date: filters.date || undefined,
      status: statusIds?.length ? statusIds : undefined,
    };
  }, [filters.search, filters.date, filters.status]);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
  } = useGetClientsInfinite(apiParams);

  const clients: Client[] = useMemo(() => {
    if (!data?.pages) return [];
    return data.pages.flatMap((page) =>
      page.data.map(mapClientListItemToClient)
    );
  }, [data?.pages]);

  const stats = data?.pages?.[0]?.stats;
  const totalCount = data?.pages?.[0]?.meta?.total ?? clients.length;

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasNextPage || isFetchingNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) fetchNextPage();
      },
      { rootMargin: "100px", threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const handleNewClient = () => {
    navigate("/clients/new");
  };

  const handleClientClick = (client: Client) => {
    navigate(`/clients/${client.id}`);
  };

  return (
    <div className="relative flex flex-col gap-6 min-h-0 isolate">
      <div className="relative flex flex-wrap items-center justify-between gap-4 shrink-0">
        <h1 className="text-2xl font-bold text-gray-900">
          {intl.formatMessage({ id: "clients.title" })}
        </h1>
        <ButtonComponent
          onClick={handleNewClient}
          cssClass="e-primary"
          style={{
            backgroundColor: "#000000",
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
          <FiPlus size={16} />
          {intl.formatMessage({ id: "clients.newClient" })}
        </ButtonComponent>
      </div>

      {isLoading ? (
        <ClientsListSkeleton />
      ) : (
        <>
          <ClientsStatsRow
            newLeadsCount={stats?.lead ?? 0}
            newClientsCount={stats?.not_lead ?? 0}
            totalNewClientsCount={stats?.all ?? 0}
          />

          <div className="relative">
            <ClientsFilterToolbar
              totalCount={totalCount}
              dateValue={filters.date ?? ""}
              statusValue={filters.status ?? []}
              searchValue={filters.search ?? ""}
              statusOptions={statusOptions}
              onDateChange={(value) => updateFilter("date", value)}
              onStatusChange={(value) => updateFilter("status", value)}
              onSearchChange={(value) => updateFilter("search", value)}
            />
          </div>
        </>
      )}

      {!isLoading && isError && (
        <div className="px-4 py-8 text-center text-sm text-red-600">
          {intl.formatMessage({ id: "auth.errorGeneric" })}
        </div>
      )}
      {!isLoading && !isError && (
        <>
          {clients.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
              <p className="text-base font-medium text-gray-700">
                {intl.formatMessage({ id: "clients.emptyState" })}
              </p>
              <p className="mt-2 max-w-md text-sm text-gray-500">
                {intl.formatMessage({ id: "clients.emptyStateHint" })}
              </p>
            </div>
          ) : (
            <>
              <div className="relative grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 min-[2500px]:grid-cols-4 gap-4">
                {clients.map((client) => (
                  <ListingItemCard
                    key={client.id}
                    variant="client"
                    status={client.status}
                    statusLabel={client.statusLabel}
                    lastActiveAt={client.lastActiveAt}
                    lastActiveLabel={intl.formatMessage({ id: "clients.lastActiveAt" })}
                    name={client.name}
                    subtitle={client.subtitle}
                    addressLabel={
                      client.addressCount === 1
                        ? intl.formatMessage({ id: "clients.oneAddress" })
                        : intl.formatMessage({ id: "clients.addresses" }, { count: client.addressCount })
                    }
                    onClick={() => handleClientClick(client)}
                  />
                ))}
              </div>
              <div ref={loadMoreRef} className="h-4 shrink-0" aria-hidden />
              {isFetchingNextPage && (
                <div className="py-4 text-center text-sm text-[#6B7280]">
                  {intl.formatMessage({ id: "loading" })}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
