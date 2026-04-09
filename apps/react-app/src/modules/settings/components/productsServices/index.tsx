import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import {
  GridComponent,
  ColumnsDirective,
  ColumnDirective,
  Inject,
  Page,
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
import type { ProductServiceItemMapped } from "./mappers";
import type { ProductServiceSettingsPayload } from "./types";
import "../manageTeam/teamManagementGrid.css";
import "./productsServicesGrid.css";

type ProductServiceItem = ProductServiceItemMapped;

const PAGE_SIZE = 5;

export default function ProductsServicesTab() {
  const { formatMessage, locale } = useIntl();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const isRTL = locale === "ar";
  const containerWidthClass = isMobile ? "w-full" : "w-[630px] max-w-[630px]";
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingItem, setDeletingItem] = useState<ProductServiceItem | null>(
    null,
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [apiErrors, setApiErrors] = useState<Record<string, string[]> | null>(
    null,
  );
  const gridRef = useRef<GridComponent | null>(null);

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
  const getItemTypeDisplay = (item: ProductServiceItem) => {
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
  };

  const forceActionsColumnWidth = () => {
    const grid = gridRef.current;
    if (!grid) return;
    const el = grid.element;
    if (!el) return;
    el.querySelectorAll("colgroup").forEach((cg) => {
      const lastCol = cg.querySelector("col:last-child");
      if (lastCol) (lastCol as HTMLElement).style.width = "65px";
    });
  };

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
          gridRef.current?.goToPage(1);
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
        className={`${containerWidthClass} bg-white rounded-lg border-[0.5px] border-[#3C3C434A] overflow-hidden`}
      >
        <div className="flex items-center px-4 gap-4 relative rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
          <h2 className="text-lg font-medium text-foreground py-[12px]">
            {formatMessage({ id: "productsServices.pageTitle" })}
          </h2>
        </div>

        <div className="px-4 py-3 border-b-[0.5px] border-[#3C3C434A]">
          <p className="text-sm text-[#000000] leading-relaxed">
            {formatMessage({ id: "productsServices.pageDescription" })}
          </p>
        </div>

        <div
          className={`px-4 py-3 flex gap-3 ${isMobile ? "flex-col items-stretch" : "flex-row items-center"}`}
        >
          {hasStore && (
            <SyncfusionButton
              variant="primary"
              onClick={openCreateModal}
              fullWidth={false}
              className="syncfusion-btn-compact"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
            >
              <FiPlus size={16} />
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
                gridRef.current?.goToPage(1);
              }}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="px-4 py-8 text-center text-sm text-[#6B7280]">
            {formatMessage({ id: "loading" })}
          </div>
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
            <div className="hidden sm:block overflow-x-auto">
              <GridComponent
                ref={gridRef}
                dataSource={items}
                allowSorting={true}
                allowPaging={true}
                enableRtl={isRTL}
                locale={locale}
                height={420}
                cssClass="team-management-grid products-services-grid"
                pageSettings={{ pageSize: PAGE_SIZE, currentPage }}
                actionComplete={(args: any) => {
                  if (args?.requestType === "paging") {
                    setCurrentPage(args.currentPage ?? 1);
                  }
                }}
                dataBound={forceActionsColumnWidth}
                created={forceActionsColumnWidth}
              >
                <ColumnsDirective>
                  <ColumnDirective
                    field="name"
                    headerText={formatMessage({ id: "productsServices.name" })}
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
                    template={(props: ProductServiceItem) => (
                      <div
                        className="text-sm text-[#6B7280] truncate max-w-[220px]"
                        title={props.description}
                      >
                        {props.description || "-"}
                      </div>
                    )}
                  />
                  <ColumnDirective
                    field="item_type"
                    headerText={formatMessage({ id: "productsServices.type" })}
                    template={(props: ProductServiceItem) => (
                      <div className="text-sm text-foreground">
                        {getItemTypeDisplay(props)}
                      </div>
                    )}
                  />
                  {hasActions && (
                    <ColumnDirective
                      headerText={formatMessage({ id: "settings.actions" })}
                      width={65}
                      minWidth={65}
                      maxWidth={65}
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
                    />
                  )}
                </ColumnsDirective>
                <Inject services={[Page, Sort]} />
              </GridComponent>
            </div>

            <div className="sm:hidden divide-y divide-[#F3F4F6]">
              {items.map((item) => (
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
          </>
        )}
      </div>

      <div
        className={`${containerWidthClass} bg-white rounded-lg border-[0.5px] border-[#3C3C434A] overflow-hidden mt-4 mb-12`}
      >
        <div className="px-4 py-4">
          <div className="flex touch-manipulation items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-medium text-foreground">
                {formatMessage({ id: "productsServices.costsToggleTitle" })}
              </div>
              <p className="text-xs text-[#6B7280] mt-1">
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
