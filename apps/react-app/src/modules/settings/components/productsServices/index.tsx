import { useMemo, useRef, useState } from "react";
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
import { SwitchComponent } from "@syncfusion/ej2-react-buttons";
import {
  FiMoreHorizontal,
  FiPlus,
} from "react-icons/fi";
import {
  SyncfusionButton,
  SyncfusionInput,
  DropdownMenu,
  DeleteConfirmationModal,
} from "@jadwalh-field/ui";
import { AddProductServiceModal } from "./AddProductServiceModal";
import type {
  ProductServiceSettingsPayload,
  ProductServiceSettingsInitialData,
} from "./types";
import "../manageTeam/teamManagementGrid.css";
import "./productsServicesGrid.css";

type ProductServiceItem = ProductServiceSettingsPayload & {
  id: number;
};

const PAGE_SIZE = 5;

const INITIAL_ITEMS: ProductServiceItem[] = [
  {
    id: 1,
    itemType: "service",
    name: "AC Maintenance Visit",
    description:
      "Routine HVAC inspection, filter cleaning, airflow check, and basic preventive maintenance.",
    cost: 120,
    markupPercent: 20,
    unitPrice: 144,
    exemptFromTax: false,
    onlineBooking: true,
    bookServiceAs: "job",
    serviceDuration: "1h",
    allowQuantity: false,
    minQuantity: 1,
    maxQuantity: 1,
    imageFile: null,
  },
  {
    id: 2,
    itemType: "product",
    name: "Smart Thermostat",
    description:
      "Wi-Fi enabled thermostat with app scheduling, usage tracking, and remote control.",
    cost: 240,
    markupPercent: 15,
    unitPrice: 276,
    exemptFromTax: false,
    onlineBooking: false,
    bookServiceAs: "job",
    serviceDuration: "1h",
    allowQuantity: true,
    minQuantity: 1,
    maxQuantity: 10,
    imageFile: null,
  },
  {
    id: 3,
    itemType: "service",
    name: "Duct Cleaning",
    description:
      "Full duct line cleaning and sanitization for improved indoor air quality and efficiency.",
    cost: 300,
    markupPercent: 18,
    unitPrice: 354,
    exemptFromTax: false,
    onlineBooking: true,
    bookServiceAs: "job",
    serviceDuration: "2h",
    allowQuantity: false,
    minQuantity: 1,
    maxQuantity: 1,
    imageFile: null,
  },
  {
    id: 4,
    itemType: "product",
    name: "HEPA Filter",
    description:
      "High-efficiency replacement filter compatible with most residential AC units.",
    cost: 70,
    markupPercent: 25,
    unitPrice: 87.5,
    exemptFromTax: false,
    onlineBooking: false,
    bookServiceAs: "job",
    serviceDuration: "30m",
    allowQuantity: true,
    minQuantity: 1,
    maxQuantity: 20,
    imageFile: null,
  },
  {
    id: 5,
    itemType: "service",
    name: "Emergency Repair",
    description:
      "Urgent troubleshooting and repair for cooling failures and electrical control issues.",
    cost: 450,
    markupPercent: 22,
    unitPrice: 549,
    exemptFromTax: false,
    onlineBooking: true,
    bookServiceAs: "assessment",
    serviceDuration: "3h",
    allowQuantity: false,
    minQuantity: 1,
    maxQuantity: 1,
    imageFile: null,
  },
  {
    id: 6,
    itemType: "product",
    name: "Copper Pipe Set",
    description:
      "Standard copper tubing kit for split AC installation and refrigerant line replacement.",
    cost: 160,
    markupPercent: 17,
    unitPrice: 187.2,
    exemptFromTax: false,
    onlineBooking: false,
    bookServiceAs: "job",
    serviceDuration: "1h 30m",
    allowQuantity: true,
    minQuantity: 1,
    maxQuantity: 15,
    imageFile: null,
  },
];

export default function ProductsServicesTab() {
  const { formatMessage, locale } = useIntl();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const isRTL = locale === "ar";
  const containerWidthClass = isMobile ? "w-full" : "w-[760px] max-w-[760px]";
  const [items, setItems] = useState<ProductServiceItem[]>(INITIAL_ITEMS);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ProductServiceItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<ProductServiceItem | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isCostsEnabled, setIsCostsEnabled] = useState(true);
  const gridRef = useRef<GridComponent | null>(null);

  const filteredItems = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    if (!normalizedQuery) return items;
    return items.filter((item) =>
      item.name.toLowerCase().includes(normalizedQuery),
    );
  }, [items, searchQuery]);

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
    if (editingItem) {
      setItems((prev) =>
        prev.map((item) => (item.id === editingItem.id ? { ...item, ...data } : item)),
      );
    } else {
      setItems((prev) => [{ id: Date.now(), ...data }, ...prev]);
      setCurrentPage(1);
      gridRef.current?.goToPage(1);
    }
    setEditingItem(null);
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: ProductServiceItem) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const confirmDelete = () => {
    if (!deletingItem) return;
    setItems((prev) => prev.filter((item) => item.id !== deletingItem.id));
    setDeletingItem(null);
  };

  const initialData: ProductServiceSettingsInitialData | null = editingItem
    ? {
        itemType: editingItem.itemType,
        name: editingItem.name,
        description: editingItem.description,
        cost: editingItem.cost,
        markupPercent: editingItem.markupPercent,
        unitPrice: editingItem.unitPrice,
        exemptFromTax: editingItem.exemptFromTax,
        onlineBooking: editingItem.onlineBooking,
        bookServiceAs: editingItem.bookServiceAs,
        serviceDuration: editingItem.serviceDuration,
        allowQuantity: editingItem.allowQuantity,
        minQuantity: editingItem.minQuantity,
        maxQuantity: editingItem.maxQuantity,
        imageFile: editingItem.imageFile ?? null,
      }
    : null;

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

      <div className={`px-4 py-3 flex gap-3 ${isMobile ? "flex-col items-stretch" : "flex-row items-center"}`}>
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
            width: "106px",
            minWidth: "106px",
            maxWidth: "106px",
          }}
        >
          <FiPlus size={16} />
          {formatMessage({ id: "settings.addNew" })}
        </SyncfusionButton>

        <div className="w-[148px] min-w-[148px] max-w-[148px]">
          <SyncfusionInput
            width={148}
            fullWidth={false}
            className="input-compact team-search-input"
            placeholder={formatMessage({ id: "productsServices.searchPlaceholder" })}
            value={searchQuery}
            input={(e: { value?: string }) => {
              setSearchQuery(e.value || "");
              setCurrentPage(1);
              gridRef.current?.goToPage(1);
            }}
          />
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="px-4 py-8 text-center text-sm text-[#6B7280]">
          {formatMessage({ id: "settings.noResults" })}
        </div>
      ) : (
        <>
          <div className="hidden sm:block overflow-x-auto">
            <GridComponent
              ref={gridRef}
              dataSource={filteredItems}
              allowSorting={true}
              allowPaging={true}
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
                  headerText={formatMessage({ id: "productsServices.description" })}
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
                  field="itemType"
                  headerText={formatMessage({ id: "productsServices.type" })}
                  template={(props: ProductServiceItem) => (
                    <div className="text-sm text-foreground">
                      {props.itemType === "product"
                        ? formatMessage({ id: "productsServices.typeProduct" })
                        : formatMessage({ id: "productsServices.typeService" })}
                    </div>
                  )}
                />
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
                          aria-label={formatMessage({ id: "settings.actions" })}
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
                          <FiMoreHorizontal size={16} className="text-gray-600" />
                        </button>
                      }
                    >
                      {(close) => (
                        <div className="py-1">
                          <button
                            onClick={() => {
                              close();
                              openEditModal(props);
                            }}
                            className="w-full text-start px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                          >
                            {formatMessage({ id: "productsServices.edit" })}
                          </button>
                          <button
                            onClick={() => {
                              close();
                              setDeletingItem(props);
                            }}
                            className="w-full text-start px-4 py-2 text-sm text-red-600 hover:bg-gray-50 cursor-pointer"
                          >
                            {formatMessage({ id: "productsServices.delete" })}
                          </button>
                        </div>
                      )}
                    </DropdownMenu>
                  )}
                  customAttributes={{ class: "actions-col" }}
                />
              </ColumnsDirective>
              <Inject services={[Page, Sort]} />
            </GridComponent>
          </div>

          <div className="sm:hidden divide-y divide-[#F3F4F6]">
            {filteredItems.map((item) => (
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
                    {item.itemType === "product"
                      ? formatMessage({ id: "productsServices.typeProduct" })
                      : formatMessage({ id: "productsServices.typeService" })}
                  </div>
                </div>
                <DropdownMenu
                  width={170}
                  isRTL={isRTL}
                  trigger={
                    <button
                      className="hover:bg-gray-100 rounded cursor-pointer"
                      aria-label={formatMessage({ id: "settings.actions" })}
                    >
                      <FiMoreHorizontal size={16} className="text-gray-600" />
                    </button>
                  }
                >
                  {(close) => (
                    <div className="py-1">
                      <button
                        onClick={() => {
                          close();
                          openEditModal(item);
                        }}
                        className="w-full text-start px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                      >
                        {formatMessage({ id: "productsServices.edit" })}
                      </button>
                      <button
                        onClick={() => {
                          close();
                          setDeletingItem(item);
                        }}
                        className="w-full text-start px-4 py-2 text-sm text-red-600 hover:bg-gray-50 cursor-pointer"
                      >
                        {formatMessage({ id: "productsServices.delete" })}
                      </button>
                    </div>
                  )}
                </DropdownMenu>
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
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-medium text-foreground">
              {formatMessage({ id: "productsServices.costsToggleTitle" })}
            </div>
            <p className="text-xs text-[#6B7280] mt-1">
              {formatMessage({ id: "productsServices.costsToggleDescription" })}
            </p>
          </div>
          <SwitchComponent
            checked={isCostsEnabled}
            change={(e: { checked?: boolean; target?: { checked?: boolean } }) =>
              setIsCostsEnabled(Boolean(e?.target?.checked ?? e?.checked))
            }
          />
        </div>
      </div>
      </div>

      {isModalOpen && (
        <AddProductServiceModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingItem(null);
          }}
          onSave={handleSave}
          initialData={initialData}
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
