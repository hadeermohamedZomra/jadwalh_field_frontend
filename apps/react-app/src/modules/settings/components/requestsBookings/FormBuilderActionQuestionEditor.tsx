import { useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { FiCalendar, FiInfo, FiPlus } from "react-icons/fi";
import {
  MultiSelectChipCombobox,
  SyncfusionButton,
  SyncfusionDatePicker,
  type MultiSelectChipComboboxChip,
} from "@jadwalh-field/ui";
import { AddServiceProductModal } from "@/modules/requests/components/productService/AddServiceProductModal";
import type {
  AddServiceProductInitialData,
  AddServiceProductSavePayload,
} from "@/modules/requests/components/productService/AddServiceProductModal";
import { ServiceItemCard } from "@/modules/requests/components/addRequest/ServiceItemCard";
import { formatCurrency } from "@/modules/requests/components/addRequest/constants";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import { useGetAllTeamMembers } from "@/services/team-service";
import { FormQuestionType } from "./form-question-type-enum";

export interface FormBuilderBookableUser {
  id: string;
  name: string;
  email?: string;
}

export interface FormBuilderActionQuestionEditorProps {
  type: string;
  settings?: unknown;
  products?: ProductServiceItem[];
  bookableUsers?: FormBuilderBookableUser[];
  displayMode: "idle" | "focusIn" | "focusOut" | "live";
  onProductsChange?: (products: ProductServiceItem[]) => void;
  onBookableUsersChange?: (users: FormBuilderBookableUser[]) => void;
}

function userNameFromRaw(raw: unknown): string {
  if (!raw || typeof raw !== "object") return "";
  const r = raw as Record<string, unknown>;
  const fullName = String(r.full_name ?? r.fullName ?? r.name ?? "").trim();
  if (fullName) return fullName;
  return [r.first_name, r.last_name]
    .map((v) => String(v ?? "").trim())
    .filter(Boolean)
    .join(" ");
}

function userFromRaw(raw: unknown): FormBuilderBookableUser | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = r.id != null ? String(r.id) : "";
  if (!id) return null;
  const name = userNameFromRaw(raw) || String(r.email ?? id);
  return {
    id,
    name,
    email: r.email != null ? String(r.email) : undefined,
  };
}

function productFromSavePayload(
  payload: AddServiceProductSavePayload,
  existing?: ProductServiceItem | null,
): ProductServiceItem {
  return {
    id:
      existing?.id ??
      `builder_product_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    productId: payload.productId,
    name: payload.name,
    is_private: payload.is_private,
    item_type: payload.item_type,
    title: payload.title,
    description: payload.description,
    qty: payload.qty,
    unitPrice: payload.unitPrice,
    unitCost: payload.unitCost,
    markupPercent: payload.markupPercent,
    attachments: payload.attachments,
  };
}

export function normalizeBuilderProduct(raw: unknown): ProductServiceItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const idValue =
    r.id ?? r.line_id ?? r.uuid ?? r.product_id ?? r.product_and_service_id;
  const id =
    idValue != null
      ? String(idValue)
      : `builder_product_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const title = String(r.title ?? r.name ?? r.product_name ?? "").trim();
  if (!title && r.product_id == null && r.product_and_service_id == null) return null;
  return {
    id,
    productId:
      r.product_id != null
        ? Number(r.product_id)
        : r.product_and_service_id != null
          ? Number(r.product_and_service_id)
          : r.id != null
            ? Number(r.id)
            : undefined,
    title,
    name: r.name != null ? String(r.name) : undefined,
    description: String(r.description ?? ""),
    qty: Number(r.qty ?? r.quantity ?? 1) || 1,
    unitPrice: Number(r.unit_price ?? r.unitPrice ?? r.price ?? 0) || 0,
    unitCost:
      r.unit_cost != null || r.unitCost != null
        ? Number(r.unit_cost ?? r.unitCost) || 0
        : undefined,
    markupPercent:
      r.markup != null || r.markupPercent != null
        ? Number(r.markup ?? r.markupPercent) || 0
        : undefined,
    attachments: Array.isArray(r.attachments) ? r.attachments as ProductServiceItem["attachments"] : [],
  };
}

export function normalizeBuilderBookableUser(
  raw: unknown,
): FormBuilderBookableUser | null {
  return userFromRaw(raw);
}

export function FormBuilderActionQuestionEditor({
  type,
  settings,
  products = [],
  bookableUsers = [],
  displayMode,
  onProductsChange,
  onBookableUsersChange,
}: FormBuilderActionQuestionEditorProps) {
  if (type === FormQuestionType.ProductsServices) {
    return (
      <ProductsServicesBuilderControl
        products={products}
        displayMode={displayMode}
        onProductsChange={onProductsChange}
      />
    );
  }

  if (
    type === FormQuestionType.JobBooking ||
    type === FormQuestionType.AssessmentBooking
  ) {
    return (
      <BookingBuilderControl
        type={type}
        settings={settings}
        bookableUsers={bookableUsers}
        displayMode={displayMode}
        onBookableUsersChange={onBookableUsersChange}
      />
    );
  }

  return null;
}

function ProductsServicesBuilderControl({
  products,
  displayMode,
  onProductsChange,
}: {
  products: ProductServiceItem[];
  displayMode: "idle" | "focusIn" | "focusOut" | "live";
  onProductsChange?: (products: ProductServiceItem[]) => void;
}) {
  const intl = useIntl();
  const editable = displayMode === "focusIn" && !!onProductsChange;
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ProductServiceItem | null>(null);

  const initialData: AddServiceProductInitialData | null = editingItem
    ? {
        lineId: editingItem.id,
        productId: editingItem.productId,
        title: editingItem.title,
        description: editingItem.description,
        qty: editingItem.qty,
        unitPrice: editingItem.unitPrice,
        unitCost: editingItem.unitCost,
        markupPercent: editingItem.markupPercent,
        attachments: editingItem.attachments,
      }
    : null;

  const openAdd = () => {
    if (!editable) return;
    setEditingItem(null);
    setModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-3">
      {products.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#D1D5DB] bg-white px-4 py-5 text-center">
          <p className="mb-3 text-sm text-[#6B7280]">
            {intl.formatMessage({
              id: "settings.requestsBookings.productsServices.empty",
            })}
          </p>
          {editable ? (
            <SyncfusionButton type="button" variant="outline" onClick={openAdd}>
              <span className="flex items-center gap-2">
                <FiPlus size={16} />
                {intl.formatMessage({
                  id: "settings.requestsBookings.productsServices.addServices",
                })}
              </span>
            </SyncfusionButton>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {products.map((item) => (
            <ServiceItemCard
              key={item.id}
              item={item}
              formatCurrency={formatCurrency}
              showImage={false}
              showAttachments={false}
              showActionsMenu={editable}
              onEdit={() => {
                setEditingItem(item);
                setModalOpen(true);
              }}
              onDelete={() =>
                onProductsChange?.(products.filter((p) => p.id !== item.id))
              }
            />
          ))}
          {editable ? (
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
            >
              <FiPlus size={16} />
              {intl.formatMessage({
                id: "settings.requestsBookings.productsServices.addServices",
              })}
            </button>
          ) : null}
        </div>
      )}

      {editable ? (
        <AddServiceProductModal
          isOpen={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setEditingItem(null);
          }}
          initialData={initialData}
          onSave={(payload) => {
            const nextItem = productFromSavePayload(payload, editingItem);
            if (editingItem) {
              onProductsChange?.(
                products.map((item) =>
                  item.id === editingItem.id ? nextItem : item,
                ),
              );
            } else {
              onProductsChange?.([...products, nextItem]);
            }
            setModalOpen(false);
            setEditingItem(null);
          }}
        />
      ) : null}
    </div>
  );
}

function BookingBuilderControl({
  type,
  settings,
  bookableUsers,
  displayMode,
  onBookableUsersChange,
}: {
  type: string;
  settings?: unknown;
  bookableUsers: FormBuilderBookableUser[];
  displayMode: "idle" | "focusIn" | "focusOut" | "live";
  onBookableUsersChange?: (users: FormBuilderBookableUser[]) => void;
}) {
  const intl = useIntl();
  const editable = displayMode === "focusIn" && !!onBookableUsersChange;
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { data: usersRaw = [] } = useGetAllTeamMembers({
    enabled: editable,
    showVerifiedOnly: true,
  });

  const allUsers = useMemo(
    () => usersRaw.map(userFromRaw).filter(Boolean) as FormBuilderBookableUser[],
    [usersRaw],
  );
  const selectedIds = useMemo(
    () => new Set(bookableUsers.map((u) => u.id)),
    [bookableUsers],
  );
  const chips: MultiSelectChipComboboxChip[] = bookableUsers.map((u) => ({
    id: u.id,
    label: u.name,
  }));
  const settingsRecord =
    settings && typeof settings === "object"
      ? (settings as Record<string, unknown>)
      : {};
  const infoNote =
    String(settingsRecord.info_note ?? "").trim() ||
    intl.formatMessage({
      id: "settings.requestsBookings.booking.infoNote",
    });

  const visibleUsers = (query: string) => {
    const q = query.trim().toLowerCase();
    return allUsers.filter((u) => {
      if (selectedIds.has(u.id)) return false;
      if (!q) return true;
      return `${u.name} ${u.email ?? ""}`.toLowerCase().includes(q);
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <SyncfusionDatePicker
        disabled
        placeholder={intl.formatMessage({
          id: "settings.requestsBookings.preview.dateArrivalPlaceholder",
        })}
        className="w-full"
      />

      <MultiSelectChipCombobox
        comboboxId={`booking-users-${type}`}
        listboxId={`booking-users-list-${type}`}
        label={intl.formatMessage({
          id: "settings.requestsBookings.booking.bookableMembers",
        })}
        open={open}
        onOpenChange={setOpen}
        chips={chips}
        onRemoveChip={(id, event) => {
          event.preventDefault();
          onBookableUsersChange?.(bookableUsers.filter((u) => u.id !== id));
        }}
        removeChipAriaLabel={intl.formatMessage({ id: "remove" })}
        searchValue={search}
        onSearchChange={setSearch}
        placeholder={intl.formatMessage({
          id: "settings.requestsBookings.booking.searchTeamMembers",
        })}
        searchInputReadOnly={!editable}
        dropdownPlacement="inline"
        renderDropdown={(query) => (
          <div role="listbox" aria-multiselectable>
            {bookableUsers.length > 0 ? (
              <div className="flex items-center justify-between border-b border-[#E5E7EB] px-3 py-2">
                <span className="text-sm font-semibold text-[#111827]">
                  {intl.formatMessage(
                    { id: "settings.requestsBookings.booking.selectedCount" },
                    { count: bookableUsers.length },
                  )}
                </span>
                <button
                  type="button"
                  className="text-sm font-medium text-[#15803D] underline cursor-pointer bg-transparent border-0"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onBookableUsersChange?.([])}
                >
                  {intl.formatMessage({
                    id: "settings.requestsBookings.booking.clear",
                  })}
                </button>
              </div>
            ) : null}
            {visibleUsers(query).map((user) => (
              <button
                key={user.id}
                type="button"
                role="option"
                aria-selected={false}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-start text-sm text-[#111827] hover:bg-[#F9FAFB] cursor-pointer bg-transparent border-0"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onBookableUsersChange?.([...bookableUsers, user]);
                  setSearch("");
                }}
              >
                <span className="min-w-0 truncate">{user.name}</span>
              </button>
            ))}
            {visibleUsers(query).length === 0 ? (
              <div className="px-3 py-3 text-sm text-[#6B7280]">
                {intl.formatMessage({
                  id: "settings.requestsBookings.booking.noMembers",
                })}
              </div>
            ) : null}
          </div>
        )}
      />

      <p className="text-xs leading-relaxed text-[#374151]">
        {intl.formatMessage({
          id: "settings.requestsBookings.booking.privateDetails",
        })}{" "}
        <a
          href="/settings/manage-team"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#15803D] underline"
        >
          {intl.formatMessage({
            id: "settings.requestsBookings.booking.editTeamMembers",
          })}
        </a>
      </p>
      <p className="flex items-start gap-1 text-xs leading-relaxed text-[#374151]">
        <FiInfo className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>{infoNote}</span>
      </p>
      {type === FormQuestionType.AssessmentBooking ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#374151]">
            <span className="block text-xs text-[#6B7280]">
              {intl.formatMessage({
                id: "settings.requestsBookings.booking.assessmentDuration",
              })}
            </span>
            <span className="font-medium">1h</span>
          </div>
          <div className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#374151]">
            <span className="block text-xs text-[#6B7280]">
              {intl.formatMessage({
                id: "settings.requestsBookings.booking.assessmentPrice",
              })}
            </span>
            <span className="font-medium">LE0.00</span>
          </div>
        </div>
      ) : null}
      {!editable && bookableUsers.length > 0 ? (
        <p className="flex items-center gap-1 text-sm font-medium text-[#111827]">
          <FiCalendar className="h-4 w-4 text-[#6B7280]" />
          {bookableUsers.map((u) => u.name).join(", ")}
        </p>
      ) : null}
    </div>
  );
}
