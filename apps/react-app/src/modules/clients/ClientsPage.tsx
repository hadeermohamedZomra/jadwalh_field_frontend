import { useMemo, useRef, useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { FiMoreVertical, FiPlus } from "react-icons/fi";
import { ButtonComponent } from "@syncfusion/ej2-react-buttons";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ClientsFilterToolbar } from "./components/cardList/ClientsFilterToolbar";
import { ClientsStatsRow } from "./components/cardList/ClientsStatsRow";
import type { Client, ClientsFilters } from "./types";
import {
  useGetClientsInfinite,
  useDeleteClient,
  useArchiveClient,
  useUnarchiveClient,
} from "@/services/client-service";
import { useTagsFilterOptionsQuery } from "@/services/tag-service";
import { getEnumsData } from "@/store/enums.slice";
import {
  ListingItemCard,
  DropdownMenu,
  DeleteConfirmationModal,
} from "@jadwalh-field/ui";
import type {
  FilterMultiselectOption,
  FilterSelectOption,
} from "@jadwalh-field/ui";
import { mapClientListItemToClient } from "./utils/clientListMapper";
import { useHasPermission } from "@/hooks/usePermission";
import { ListSkeleton } from "./components/cardList/ListSkeleton";
import { useQueryClient } from "@tanstack/react-query";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_PARAM_DATE = "date";
const SEARCH_PARAM_STATUS = "status";
const SEARCH_PARAM_TAG = "tag";

/** Status IDs: Lead=0, Active=1, Blocked=2. "Lead and Active" uses 0,1 */
const LEAD_STATUS_ID = 0;
const ACTIVE_STATUS_ID = 1;
const LEAD_AND_ACTIVE_VALUE = `${LEAD_STATUS_ID},${ACTIVE_STATUS_ID}`;

const DEFAULT_STATUS_OPTIONS: FilterMultiselectOption[] = [
  { value: "0", label: "Lead" },
  { value: "1", label: "Active" },
  { value: "2", label: "Blocked" },
];

export function ClientsPage() {
  const intl = useIntl();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const hasStore = useHasPermission("clients.store");
  const hasShow = useHasPermission("clients.show");
  const hasViewClient = useHasPermission("clients.viewClient");
  const hasUpdate = useHasPermission("clients.update");
  const hasDestroy = useHasPermission("clients.destroy");
  const hasArchive = useHasPermission("clients.archive");
  const canViewClient = hasShow || hasViewClient;

  const filters: ClientsFilters = useMemo(
    () => ({
      search: searchParams.get(SEARCH_PARAM_SEARCH) ?? "",
      date: searchParams.get(SEARCH_PARAM_DATE) ?? "",
      status: searchParams.getAll(SEARCH_PARAM_STATUS).filter(Boolean),
      tag: searchParams.get(SEARCH_PARAM_TAG) ?? "",
    }),
    [searchParams.toString()],
  );

  /** For display: when both Lead and Active are selected, show as "Lead and Active" so we don't show "selected 3". */
  const statusValueForDisplay = useMemo(() => {
    const s = filters.status ?? [];
    if (
      s.includes(String(LEAD_STATUS_ID)) &&
      s.includes(String(ACTIVE_STATUS_ID)) &&
      !s.includes(LEAD_AND_ACTIVE_VALUE)
    ) {
      return [
        ...s.filter(
          (v) => v !== String(LEAD_STATUS_ID) && v !== String(ACTIVE_STATUS_ID),
        ),
        LEAD_AND_ACTIVE_VALUE,
      ];
    }
    return s;
  }, [filters.status]);

  /**
   * Keep "Lead and Active" and individual "Lead"/"Active" mutually consistent:
   * - If user had "Lead and Active" and then selects Lead or Active → uncheck "Lead and Active".
   * - If user had Lead and/or Active and then selects "Lead and Active" → keep only "Lead and Active", uncheck the two individuals.
   */
  const handleStatusChange = (value: string[]) => {
    const hadLeadAndActive = (filters.status ?? []).includes(
      LEAD_AND_ACTIVE_VALUE,
    );
    const hadLeadOrActive =
      (filters.status ?? []).includes(String(LEAD_STATUS_ID)) ||
      (filters.status ?? []).includes(String(ACTIVE_STATUS_ID));
    const hasLeadAndActive = value.includes(LEAD_AND_ACTIVE_VALUE);
    const hasLeadOrActive =
      value.includes(String(LEAD_STATUS_ID)) ||
      value.includes(String(ACTIVE_STATUS_ID));

    let normalized = value;
    if (hasLeadAndActive && hasLeadOrActive) {
      if (!hadLeadAndActive && hadLeadOrActive) {
        // User just selected "Lead and Active" → keep only "Lead and Active"
        normalized = value.filter(
          (v) => v !== String(LEAD_STATUS_ID) && v !== String(ACTIVE_STATUS_ID),
        );
      } else {
        // User had "Lead and Active" and just selected Lead or Active → uncheck "Lead and Active"
        normalized = value.filter((v) => v !== LEAD_AND_ACTIVE_VALUE);
      }
    }
    // If both Lead and Active are selected individually, collapse to "Lead and Active" so we show one option instead of "selected 3"
    const hasBothLeadAndActive =
      normalized.includes(String(LEAD_STATUS_ID)) &&
      normalized.includes(String(ACTIVE_STATUS_ID));
    if (hasBothLeadAndActive && !normalized.includes(LEAD_AND_ACTIVE_VALUE)) {
      normalized = [
        ...normalized.filter(
          (v) => v !== String(LEAD_STATUS_ID) && v !== String(ACTIVE_STATUS_ID),
        ),
        LEAD_AND_ACTIVE_VALUE,
      ];
    }
    updateFilter("status", normalized);
  };

  const updateFilter = (
    key: keyof ClientsFilters,
    value: string | string[],
  ) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (key === "status") {
          next.delete(SEARCH_PARAM_STATUS);
          const arr = value as string[];
          arr.forEach((v) => v && next.append(SEARCH_PARAM_STATUS, v));
        } else if (key === "tag") {
          const str = (value as string)?.trim() ?? "";
          if (str === "") next.delete(SEARCH_PARAM_TAG);
          else next.set(SEARCH_PARAM_TAG, str);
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
  };

  const enumsData = useSelector(getEnumsData);
  const queryClient = useQueryClient();

  const statusOptions: FilterMultiselectOption[] = useMemo(() => {
    const raw = enumsData?.enums?.client_status_enums;
    const base: FilterMultiselectOption[] =
      !Array.isArray(raw) || raw.length === 0
        ? DEFAULT_STATUS_OPTIONS
        : raw
            .filter(
              (o: { value?: string | number; key?: string | number }) =>
                o != null,
            )
            .map(
              (o: {
                value?: string | number;
                label?: string;
                key?: string | number;
                name?: string;
                id?: string | number;
              }) => {
                const id = o.key ?? o.value ?? o.id;
                const label = o.label ?? o.name ?? String(id ?? "");
                return {
                  value: String(id ?? ""),
                  label: label,
                };
              },
            )
            .filter((o) => o.value !== "");
    const leadAndActiveOption: FilterMultiselectOption = {
      value: LEAD_AND_ACTIVE_VALUE,
      label: intl.formatMessage({ id: "clients.leadAndActive" }),
    };
    return [...base, leadAndActiveOption];
  }, [enumsData?.enums?.client_status_enums, intl]);

  const { data: tagListForFilter = [] } = useTagsFilterOptionsQuery();
  const tagFilterOptions: FilterSelectOption[] = useMemo(
    () =>
      tagListForFilter.map((t) => ({
        value: String(t.id),
        label: `${t.name} (${t.clients_count ?? 0})`,
        triggerLabel: t.name,
      })),
    [tagListForFilter],
  );

  const apiParams = useMemo(() => {
    const statusIds =
      Array.isArray(filters.status) && filters.status.length > 0
        ? filters.status
            .flatMap((s) =>
              s.includes(",")
                ? s
                    .split(",")
                    .map(Number)
                    .filter((n) => !Number.isNaN(n))
                : [Number(s)],
            )
            .filter((n) => !Number.isNaN(n))
        : undefined;
    const tagStr = filters.tag?.trim() ?? "";
    const tagNum = tagStr ? Number(tagStr) : NaN;
    const tag =
      tagStr !== "" && !Number.isNaN(tagNum) ? [tagNum] : undefined;
    return {
      search:
        (filters.search?.trim().length ?? 0) >= 3
          ? filters.search!.trim()
          : undefined,
      date: filters.date || undefined,
      status: statusIds?.length ? statusIds : undefined,
      tag,
    };
  }, [filters.search, filters.date, filters.status, filters.tag]);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    isPending,
  } = useGetClientsInfinite(apiParams);

  const clients: Client[] = useMemo(() => {
    if (!data?.pages) return [];
    return data.pages.flatMap((page) =>
      page.data.map(mapClientListItemToClient),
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
      { rootMargin: "100px", threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const handleNewClient = () => {
    navigate("/clients/new");
  };

  const handleClientClick = (client: Client) => {
    if (!canViewClient) return;
    navigate(`/clients/${client.id}`);
  };

  const [deleteConfirmClientId, setDeleteConfirmClientId] = useState<
    string | null
  >(null);
  const [archiveConfirmClientId, setArchiveConfirmClientId] = useState<
    string | null
  >(null);

  const deleteClientMutation = useDeleteClient(() =>
    setDeleteConfirmClientId(null),
  );
  const archiveClientMutation = useArchiveClient(() =>
    {
      setArchiveConfirmClientId(null);
      queryClient.invalidateQueries({ queryKey: ["clients"] });
    },
  );

  const unarchiveClientMutation = useUnarchiveClient();

  const handleEditClient = (client: Client) => {
    navigate(`/clients/${client.id}/edit`);
  };

  const handleOpenInNewTab = (client: Client) => {
    window.open(
      `${window.location.origin}/clients/${client.id}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const handleDeleteConfirm = () => {
    if (deleteConfirmClientId == null) return;
    deleteClientMutation.mutate(Number(deleteConfirmClientId));
  };

  const handleArchiveConfirm = () => {
    if (archiveConfirmClientId == null) return;
    archiveClientMutation.mutate(Number(archiveConfirmClientId));
  };

  return (
    <div className="relative flex flex-col gap-3 min-h-0 isolate p-6">
      <div className="relative flex flex-wrap items-center justify-between gap-4 shrink-0">
        <h1 className="text-[18px] font-semibold text-foreground">
          {intl.formatMessage({ id: "clients.title" })}
        </h1>
        {hasStore && (
          <ButtonComponent
            onClick={handleNewClient}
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
          >
            <FiPlus size={20} className="block shrink-0 text-current" />
            {intl.formatMessage({ id: "clients.newClient" })}
          </ButtonComponent>
        )}
      </div>

      <div className="w-[110%] bg-[#E5E7EB] h-[1px] relative left-[-5%]"></div>

      <>
        <ClientsStatsRow
          newLeadsCount={stats?.lead ?? 0}
          newClientsCount={stats?.active ?? 0}
          totalNewClientsCount={stats?.all ?? 0}
          onNewLeadsClick={() => updateFilter("status", ["0"])}
          onNewClientsClick={() => updateFilter("status", ["1"])}
        />

        <div className="relative py-3">
          <ClientsFilterToolbar
            totalCount={totalCount}
            dateValue={filters.date ?? ""}
            statusValue={statusValueForDisplay}
            tagValue={filters.tag ?? ""}
            tagOptions={tagFilterOptions}
            searchValue={filters.search ?? ""}
            statusOptions={statusOptions}
            onDateChange={(value) => updateFilter("date", value)}
            onStatusChange={handleStatusChange}
            onTagChange={(value) => updateFilter("tag", value)}
            onSearchChange={(value) => updateFilter("search", value)}
          />
        </div>
      </>

      {!isLoading && isError && (
        <div className="px-4 py-8 text-center text-sm text-red-600">
          {intl.formatMessage({ id: "auth.errorGeneric" })}
        </div>
      )}

      {isPending && <ListSkeleton />}

      {!isLoading && !isError && !isPending && (
        <>
          {clients.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
              {filters.search?.trim().length &&
              filters.search?.trim().length >= 3 ? (
                <p className="text-base font-medium text-gray-700">
                  {intl.formatMessage({ id: "clients.noSearchResults" })}
                </p>
              ) : (
                <>
                  <p className="text-base font-medium text-gray-700">
                    {intl.formatMessage({ id: "clients.emptyState" })}
                  </p>
                  <p className="mt-2 max-w-md text-sm text-gray-500">
                    {intl.formatMessage({ id: "clients.emptyStateHint" })}
                  </p>
                </>
              )}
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
                    lastActiveLabel={intl.formatMessage({
                      id: "clients.lastActiveAt",
                    })}
                    clientId={Number(client.id)}
                    name={`${client.title_key !== 0 ? `${client.title_value}` : ""} ${client.name}`}
                    subtitle={client.subtitle}
                    addressLabel={
                      client.addressCount === 1
                        ? intl.formatMessage({ id: "clients.oneAddress" })
                        : intl.formatMessage(
                            { id: "clients.addresses" },
                            { count: client.addressCount },
                          )
                    }
                    onClick={() => handleClientClick(client)}
                    actions={
                      hasUpdate || hasDestroy || hasArchive || canViewClient ? (
                        <DropdownMenu
                          width={160}
                          trigger={
                            <button
                              type="button"
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-300"
                              aria-label={intl.formatMessage({
                                id: "client.list.title",
                              })}
                            >
                              <FiMoreVertical size={16} />
                            </button>
                          }
                          children={(close) => (
                            <>
                              {hasUpdate && (
                                <button
                                  type="button"
                                  className="w-full cursor-pointer px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                                  onClick={() => {
                                    close();
                                    handleEditClient(client);
                                  }}
                                >
                                  {intl.formatMessage({
                                    id: "client.list.edit",
                                  })}
                                </button>
                              )}
                              {hasDestroy && (
                                <button
                                  type="button"
                                  className="w-full cursor-pointer px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                                  onClick={() => {
                                    close();
                                    setDeleteConfirmClientId(client.id);
                                  }}
                                >
                                  {intl.formatMessage({
                                    id: "client.list.delete",
                                  })}
                                </button>
                              )}
                              {hasArchive && client.statusKey !== 2 && (
                                <button
                                  type="button"
                                  className="w-full cursor-pointer px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                                  onClick={() => {
                                    close();
                                    setArchiveConfirmClientId(client.id);
                                  }}
                                >
                                  {intl.formatMessage({
                                    id: "client.list.archive",
                                  })}
                                </button>
                              )}
                              {client.statusKey === 2 && (
                                <button
                                  type="button"
                                  className="w-full cursor-pointer px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                                  onClick={() => {
                                    close();
                                    unarchiveClientMutation.mutate(
                                      Number(client.id),
                                    );
                                    queryClient.invalidateQueries({ queryKey: ["clients"] });
                                  }}
                                >
                                  {intl.formatMessage({
                                    id: "client.list.unarchive",
                                  })}
                                </button>
                              )}
                              {canViewClient && (
                                <button
                                  type="button"
                                  className="w-full cursor-pointer px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                                  onClick={() => {
                                    close();
                                    handleOpenInNewTab(client);
                                  }}
                                >
                                  {intl.formatMessage({
                                    id: "client.list.openInNewTab",
                                  })}
                                </button>
                              )}
                            </>
                          )}
                        />
                      ) : undefined
                    }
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

      <DeleteConfirmationModal
        isOpen={deleteConfirmClientId !== null}
        title={intl.formatMessage({ id: "client.list.deleteConfirmTitle" })}
        message={intl.formatMessage({ id: "client.list.deleteConfirmMessage" })}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteConfirmClientId(null)}
        cancelLabel={intl.formatMessage({ id: "client.details.deleteTag.no" })}
        confirmLabel={intl.formatMessage({
          id: "client.details.deleteTag.yes",
        })}
      />
      <DeleteConfirmationModal
        isOpen={archiveConfirmClientId !== null}
        title={intl.formatMessage({ id: "client.list.archiveConfirmTitle" })}
        message={intl.formatMessage({
          id: "client.list.archiveConfirmMessage",
        })}
        onConfirm={handleArchiveConfirm}
        onClose={() => setArchiveConfirmClientId(null)}
        cancelLabel={intl.formatMessage({ id: "client.details.deleteTag.no" })}
        confirmLabel={intl.formatMessage({
          id: "client.details.deleteTag.yes",
        })}
      />
    </div>
  );
}
