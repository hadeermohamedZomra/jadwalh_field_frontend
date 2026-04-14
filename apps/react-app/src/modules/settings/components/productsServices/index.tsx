import { useCallback, useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import {
  GridComponent,
  ColumnsDirective,
  ColumnDirective,
  Inject,
  Sort,
} from "@syncfusion/ej2-react-grids";
import { FiMoreHorizontal, FiPlus } from "react-icons/fi";
import {
  SyncfusionButton,
  SyncfusionInput,
  SyncfusionSwitch,
  DropdownMenu,
  DeleteConfirmationModal,
} from "@jadwalh-field/ui";
import {
  useGetProductServices,
  useGetProductService,
  useCreateProductService,
  useUpdateProductService,
  useDeleteProductService,
  useGetProductsAndServicesSettings,
  useUpdateProductsAndServicesSettings,
} from "@/services/product-service";
import { useAppSelector } from "@/store/hooks";
import { useHasPermission } from "@/hooks/usePermission";
import { AddProductServiceModal } from "./AddProductServiceModal";
import { ProductsServicesListSkeleton } from "./ProductsServicesListSkeleton";
import type { ProductServiceItemMapped } from "./mappers";
import type { ProductServiceSettingsPayload } from "./types";
import { SettingsPagination } from "../SettingsPagination";
import "../manageTeam/teamManagementGrid.css";
import "./productsServicesGrid.css";

type ProductServiceItem = ProductServiceItemMapped;
type ProductServiceSortField = "name" | "description" | "item_type";
type ProductServiceSortDirection = "Ascending" | "Descending";

const PAGE_SIZE = 5;
const PRODUCTS_SERVICES_VISIBLE_PAGER_COUNT = 4;

/** Use desktop ratios so the grid always fills the available container width. */
const PS_COL_RATIO_NAME = 181;
const PS_COL_RATIO_DESCRIPTION = 297;
const PS_COL_RATIO_TYPE = 87;
const PS_COL_RATIO_ACTIONS = 65;

export default function ProductsServicesTab() {
  const { formatMessage, locale } = useIntl();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const isRTL = locale === "ar";
  const containerWidthClass = isMobile ? "w-full" : "w-[630px] max-w-[630px]";
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortState, setSortState] = useState<{
    field: ProductServiceSortField;
    direction: ProductServiceSortDirection;
  } | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingItem, setDeletingItem] = useState<ProductServiceItem | null>(
    null,
  );
  const [apiErrors, setApiErrors] = useState<Record<string, string[]> | null>(
    null,
  );
  const hasStore = useHasPermission("products-and-services.store");
  const hasUpdate = useHasPermission("products-and-services.update");
  const hasDestroy = useHasPermission("products-and-services.destroy");
  const hasActions = hasUpdate || hasDestroy;

  const { data: productsServicesSettings } =
    useGetProductsAndServicesSettings();
  const updateSettingsMutation = useUpdateProductsAndServicesSettings();
  const isCostsEnabled = productsServicesSettings?.show_costs ?? true;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const listParams = debouncedSearch ? { search: debouncedSearch } : undefined;
  const enums = useAppSelector((state) => state.enumsData.enums);
  const {
    data: items = [],
    isLoading,
    isError,
  } = useGetProductServices(listParams);

  const showQuery = useGetProductService(editingId);
  const createMutation = useCreateProductService();
  const updateMutation = useUpdateProductService();
  const deleteMutation = useDeleteProductService();

  /** Type column: show backend item_type_value as-is when present; otherwise fallback label. */
  const getItemTypeDisplay = useCallback(
    (item: ProductServiceItem) => {
      if (
        item.item_type_value != null &&
        String(item.item_type_value).trim() !== ""
      ) {
        return String(item.item_type_value);
      }
      const list = enums?.item_type_enum;
      if (Array.isArray(list) && list.length > 0) {
        const entry = list.find(
          (e: { label: string; value: string }) =>
            String(e.value) === (item.item_type === "product" ? "1" : "2"),
        );
        if (entry) return entry.label;
      }
      return item.item_type === "product"
        ? formatMessage({ id: "productsServices.typeProduct" })
        : formatMessage({ id: "productsServices.typeService" });
    },
    [enums?.item_type_enum, formatMessage],
  );

  const collator = useMemo(
    () => new Intl.Collator(locale, { numeric: true, sensitivity: "base" }),
    [locale],
  );

  const sortedItems = useMemo(() => {
    if (!sortState) {
      return items;
    }

    const sorted = [...items];
    const multiplier = sortState.direction === "Ascending" ? 1 : -1;

    sorted.sort((left, right) => {
      const getSortableValue = (
        item: ProductServiceItem,
        field: ProductServiceSortField,
      ) => {
        switch (field) {
          case "name":
            return item.name ?? "";
          case "description":
            return item.description ?? "";
          case "item_type":
            return getItemTypeDisplay(item);
          default:
            return "";
        }
      };

      return (
        collator.compare(
          getSortableValue(left, sortState.field),
          getSortableValue(right, sortState.field),
        ) * multiplier
      );
    });

    return sorted;
  }, [collator, getItemTypeDisplay, items, sortState]);

  const productsServicesTotalPages = Math.max(
    1,
    Math.ceil(sortedItems.length / PAGE_SIZE),
  );

  const pagedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return sortedItems.slice(startIndex, startIndex + PAGE_SIZE);
  }, [currentPage, sortedItems]);

  const productsServicesSortSettings = useMemo(
    () => ({
      columns: sortState ? [sortState] : [],
    }),
    [sortState],
  );

  const productsServicesColumnWidths = useMemo(() => {
    const ratioTotal = hasActions
      ? PS_COL_RATIO_NAME +
        PS_COL_RATIO_DESCRIPTION +
        PS_COL_RATIO_TYPE +
        PS_COL_RATIO_ACTIONS
      : PS_COL_RATIO_NAME + PS_COL_RATIO_DESCRIPTION + PS_COL_RATIO_TYPE;
    const toPercent = (ratio: number) => `${((ratio / ratioTotal) * 100).toFixed(2)}%`;

    return {
      name: toPercent(PS_COL_RATIO_NAME),
      description: toPercent(PS_COL_RATIO_DESCRIPTION),
      type: toPercent(PS_COL_RATIO_TYPE),
      actions: hasActions ? toPercent(PS_COL_RATIO_ACTIONS) : undefined,
    };
  }, [hasActions]);

  useEffect(() => {
    setCurrentPage((prevPage) => Math.max(1, Math.min(prevPage, productsServicesTotalPages)));
  }, [productsServicesTotalPages]);

  const handleSortActionBegin = useCallback((args: any) => {
    if (args?.requestType !== "sorting") return;

    const field = args?.columnName as ProductServiceSortField | undefined;
    if (!field || !["name", "description", "item_type"].includes(field)) {
      return;
    }

    args.cancel = true;
    setCurrentPage(1);
    setSortState((prevState) => {
      if (!prevState || prevState.field !== field) {
        return { field, direction: "Ascending" };
      }

      if (prevState.direction === "Ascending") {
        return { field, direction: "Descending" };
      }

      return null;
    });
  }, []);

  const handleSave = (data: ProductServiceSettingsPayload) => {
    setApiErrors(null);
    if (editingId != null) {
      updateMutation.mutate(
        { id: editingId, payload: data },
        {
          onSuccess: () => {
            setIsModalOpen(false);
            setEditingId(null);
          },
          onError: (err: any) => {
            const errors = err?.response?.data?.errors;
            if (errors && typeof errors === "object") setApiErrors(errors);
          },
        },
      );
    } else {
      createMutation.mutate(data, {
        onSuccess: () => {
          setIsModalOpen(false);
          setEditingId(null);
          setCurrentPage(1);
        },
        onError: (err: any) => {
          const errors = err?.response?.data?.errors;
          if (errors && typeof errors === "object") setApiErrors(errors);
        },
      });
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setApiErrors(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: ProductServiceItem) => {
    setEditingId(item.id);
    setApiErrors(null);
    setIsModalOpen(true);
  };

  const confirmDelete = () => {
    if (!deletingItem) return;
    deleteMutation.mutate(deletingItem.id, {
      onSuccess: () => setDeletingItem(null),
    });
  };

  return (
    <>
      <div
        className={`${containerWidthClass} min-h-[688px] bg-white rounded-lg border-[0.5px] border-[#3C3C434A] overflow-hidden flex flex-col`}
      >
        <div className="relative flex items-center gap-4 rounded-t-lg border-b-[0.5px] border-[#3C3C434A] bg-[var(--color-bg-input)] px-4">
          <h2 className="text-lg font-medium text-foreground py-[12px]">
            {formatMessage({ id: "productsServices.pageTitle" })}
          </h2>
        </div>

        <div
          className={`box-border flex bg-[#F9FAFB] px-4 ${
            isMobile
              ? "min-h-[64px] items-start py-3"
              : "h-[64px] min-h-[64px] max-h-[64px] items-center overflow-hidden"
          }`}
        >
          <p className="text-sm leading-relaxed text-[#000000]">
            {formatMessage({ id: "productsServices.pageDescription" })}
          </p>
        </div>

        <div
          className={`flex gap-3 bg-[#F9FAFB] px-4 py-3 ${isMobile ? "flex-col items-stretch" : "flex-row items-center"}`}
        >
          {hasStore && (
            <SyncfusionButton
              variant="primary"
              onClick={openCreateModal}
              fullWidth={false}
              className="syncfusion-btn-compact min-w-[106px]"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <FiPlus size={16} className="block shrink-0 text-current" />
              {formatMessage({ id: "settings.addNew" })}
            </SyncfusionButton>
          )}

          <div className="w-[148px] min-w-[148px] max-w-[148px]">
            <SyncfusionInput
              width={148}
              fullWidth={false}
              className="input-compact team-search-input"
              placeholder={formatMessage({
                id: "productsServices.searchPlaceholder",
              })}
              value={searchQuery}
              input={(e: { value?: string }) => {
                setSearchQuery(e.value || "");
                setCurrentPage(1);
              }}
            />
          </div>
        </div>

        {isLoading ? (
          <ProductsServicesListSkeleton />
        ) : isError ? (
          <div className="px-4 py-8 text-center text-sm text-red-600">
            {formatMessage({ id: "productsServices.errorLoading" })}
          </div>
        ) : items.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-[#6B7280]">
            {formatMessage({ id: "settings.noResults" })}
          </div>
        ) : (
          <>
            <div
              className="hidden sm:flex w-full min-w-0 flex-1 min-h-0"
            >
              <GridComponent
                dataSource={pagedItems}
                allowSorting={true}
                enableRtl={isRTL}
                locale={locale}
                width="100%"
                height="100%"
                cssClass="team-management-grid products-services-fixed-columns"
                sortSettings={productsServicesSortSettings}
                actionBegin={handleSortActionBegin}
              >
                <ColumnsDirective>
                  <ColumnDirective
                    field="name"
                    headerText={formatMessage({ id: "productsServices.name" })}
                    width={productsServicesColumnWidths.name}
                    template={(props: ProductServiceItem) => (
                      <div className="text-sm font-medium text-foreground truncate">
                        {props.name}
                      </div>
                    )}
                  />
                  <ColumnDirective
                    field="description"
                    headerText={formatMessage({
                      id: "productsServices.description",
                    })}
                    width={productsServicesColumnWidths.description}
                    template={(props: ProductServiceItem) => (
                      <div
                        className="max-w-full truncate text-sm text-[#6B7280]"
                        title={props.description}
                      >
                        {props.description || "-"}
                      </div>
                    )}
                  />
                  <ColumnDirective
                    field="item_type"
                    headerText={formatMessage({ id: "productsServices.type" })}
                    width={productsServicesColumnWidths.type}
                    template={(props: ProductServiceItem) => (
                      <div
                        className="truncate text-sm text-foreground"
                        title={getItemTypeDisplay(props)}
                      >
                        {getItemTypeDisplay(props)}
                      </div>
                    )}
                  />
                  {hasActions && (
                    <ColumnDirective
                      headerText={formatMessage({ id: "settings.actions" })}
                      width={productsServicesColumnWidths.actions}
                      textAlign="Left"
                      template={(props: ProductServiceItem) => (
                        <DropdownMenu
                          width={170}
                          isRTL={isRTL}
                          trigger={
                            <button
                              className="hover:bg-gray-100 rounded cursor-pointer"
                              aria-label={formatMessage({
                                id: "settings.actions",
                              })}
                              style={{
                                width: "18px",
                                minWidth: "18px",
                                maxWidth: "18px",
                                height: "18px",
                                minHeight: "18px",
                                maxHeight: "18px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                padding: "0",
                              }}
                            >
                              <FiMoreHorizontal
                                size={16}
                                className="text-gray-600"
                              />
                            </button>
                          }
                        >
                          {(close) => (
                            <div className="py-1">
                              {hasUpdate && (
                                <button
                                  onClick={() => {
                                    close();
                                    openEditModal(props);
                                  }}
                                  className="w-full text-start px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                                >
                                  {formatMessage({
                                    id: "productsServices.edit",
                                  })}
                                </button>
                              )}
                              {hasDestroy && (
                                <button
                                  onClick={() => {
                                    close();
                                    setDeletingItem(props);
                                  }}
                                  className="w-full text-start px-4 py-2 text-sm text-red-600 hover:bg-gray-50 cursor-pointer"
                                >
                                  {formatMessage({
                                    id: "productsServices.delete",
                                  })}
                                </button>
                              )}
                            </div>
                          )}
                        </DropdownMenu>
                      )}
                      customAttributes={{ class: "actions-col" }}
                      allowSorting={false}
                    />
                  )}
                </ColumnsDirective>
                <Inject services={[Sort]} />
              </GridComponent>
            </div>

            <div className="sm:hidden divide-y divide-[#F3F4F6]">
              {pagedItems.map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-3 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-foreground truncate">
                      {item.name}
                    </div>
                    <div className="text-xs text-[#6B7280] mt-0.5 truncate">
                      {item.description}
                    </div>
                    <div className="text-xs text-[#9CA3AF] mt-0.5">
                      {getItemTypeDisplay(item)}
                    </div>
                  </div>
                  {hasActions && (
                    <DropdownMenu
                      width={170}
                      isRTL={isRTL}
                      trigger={
                        <button
                          className="hover:bg-gray-100 rounded cursor-pointer"
                          aria-label={formatMessage({ id: "settings.actions" })}
                        >
                          <FiMoreHorizontal
                            size={16}
                            className="text-gray-600"
                          />
                        </button>
                      }
                    >
                      {(close) => (
                        <div className="py-1">
                          {hasUpdate && (
                            <button
                              onClick={() => {
                                close();
                                openEditModal(item);
                              }}
                              className="w-full text-start px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                            >
                              {formatMessage({ id: "productsServices.edit" })}
                            </button>
                          )}
                          {hasDestroy && (
                            <button
                              onClick={() => {
                                close();
                                setDeletingItem(item);
                              }}
                              className="w-full text-start px-4 py-2 text-sm text-red-600 hover:bg-gray-50 cursor-pointer"
                            >
                              {formatMessage({ id: "productsServices.delete" })}
                            </button>
                          )}
                        </div>
                      )}
                    </DropdownMenu>
                  )}
                </div>
              ))}
            </div>

            <SettingsPagination
              currentPage={currentPage}
              pageSize={PAGE_SIZE}
              totalItems={sortedItems.length}
              onPageChange={setCurrentPage}
              maxVisiblePages={PRODUCTS_SERVICES_VISIBLE_PAGER_COUNT}
            />
          </>
        )}
      </div>

      <div
        className={`${containerWidthClass} bg-white rounded-lg border-[0.5px] border-[#3C3C434A] overflow-hidden mt-4 mb-12`}
      >
        <div
          className={`box-border px-4 py-4 ${
            isMobile ? "min-h-[78px]" : "h-[78px]"
          }`}
        >
          <div className="flex touch-manipulation items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-medium text-foreground">
                {formatMessage({ id: "productsServices.costsToggleTitle" })}
              </div>
              <p className="mt-1 text-xs text-[#374151]">
                {formatMessage({
                  id: "productsServices.costsToggleDescription",
                })}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center pt-0.5">
              <SyncfusionSwitch
                checked={isCostsEnabled}
                disabled={updateSettingsMutation.isPending}
                change={() => {
                  if (updateSettingsMutation.isPending) return;
                  updateSettingsMutation.mutate({
                    show_costs: !isCostsEnabled,
                  });
                }}
              />
            </span>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <AddProductServiceModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingId(null);
            setApiErrors(null);
          }}
          onSave={handleSave}
          editingId={editingId}
          initialData={editingId != null ? showQuery.data : null}
          editLoading={
            !!editingId && (showQuery.isLoading || showQuery.isFetching)
          }
          editError={!!editingId && !!showQuery.isError}
          apiErrors={apiErrors}
          showCosts={isCostsEnabled}
        />
      )}

      <DeleteConfirmationModal
        isOpen={!!deletingItem}
        title={formatMessage({ id: "productsServices.deleteTitle" })}
        message={formatMessage({ id: "productsServices.deleteConfirmMessage" })}
        onConfirm={confirmDelete}
        onClose={() => setDeletingItem(null)}
        cancelLabel={formatMessage({ id: "productsServices.cancel" })}
        confirmLabel={formatMessage({ id: "client.details.deleteTag.yes" })}
      />
    </>
  );
}
