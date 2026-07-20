import {
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type {
  CSSProperties,
  Dispatch,
  ReactNode,
  SetStateAction,
} from "react";
import { useIntl } from "react-intl";
import { HiOutlineTruck } from "react-icons/hi2";
import { FiPlus } from "react-icons/fi";
import { RxDragHandleDots2 } from "react-icons/rx";
import {
  FieldErrorMessage,
  SyncfusionButton,
  SyncfusionCheckbox,
} from "@jadwalh-field/ui";
import { ServiceItemCard } from "@/modules/requests/components/addRequest/ServiceItemCard";
import {
  formatCurrency as defaultFormatCurrency,
} from "@/modules/requests/components/addRequest/constants";
import { computeQuoteProductsSubtotal } from "@/modules/quotes/quote-create-payload";
import type { QuoteProductServiceItem } from "./types";

export interface QuoteProductServiceSectionProps {
  containerWidth: string;
  serviceItems: QuoteProductServiceItem[];
  setServiceItems: Dispatch<SetStateAction<QuoteProductServiceItem[]>>;
  editingServiceItem: QuoteProductServiceItem | null;
  setEditingServiceItem: (v: QuoteProductServiceItem | null) => void;
  setIsAddServiceModalOpen: (v: boolean) => void;
  formatCurrency?: (value: number) => string;
  getServiceLineHeadline?: (item: QuoteProductServiceItem) => string;
  serviceItemErrors?: Record<string, string>;
  sectionError?: string;
  isSubmitting?: boolean;
  onBeforeOpenAddModal?: () => void;
  onRemoveServiceItem?: (item: QuoteProductServiceItem) => void;
  replaceFooter?: ReactNode;
  sectionHeaderTrailing?: ReactNode;
  onOpenTextOnlyModal?: () => void;
  onEditTextOnlyItem?: (item: QuoteProductServiceItem) => void;
}

function SortableQuoteLine({
  item,
  headline,
  formatCurrency,
  validationMessage,
  isSubmitting,
  onEdit,
  onDelete,
  onToggleOptional,
  onToggleSelected,
  hidePricing,
}: {
  item: QuoteProductServiceItem;
  headline?: string;
  formatCurrency: (value: number) => string;
  validationMessage?: string;
  isSubmitting?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onToggleOptional: (checked: boolean) => void;
  onToggleSelected: (selected: boolean) => void;
  hidePricing?: boolean;
}) {
  const { formatMessage } = useIntl();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex flex-col gap-3 ${isDragging ? "z-10 opacity-95" : ""}`}
    >
      <div className="flex gap-3">
        <div className="flex min-w-8 shrink-0 flex-col items-center gap-3 pt-3">
          {item.is_optional ? (
            <SyncfusionCheckbox
              checked={item.is_selected === true}
              change={(checked) => onToggleSelected(checked)}
              htmlAttributes={{
                "aria-label": formatMessage({ id: "quotes.form.optionalLine" }),
              }}
            />
          ) : (
            <span className="h-4 w-4" aria-hidden />
          )}
          <span
            className="inline-flex min-h-10 min-w-8 cursor-grab items-start justify-center text-[#9CA3AF] touch-none active:cursor-grabbing"
            aria-label={formatMessage({ id: "quotes.form.reorderLine" })}
            {...attributes}
            {...listeners}
          >
            <RxDragHandleDots2 className="h-5 w-5" />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <ServiceItemCard
            item={item}
            headline={headline}
            formatCurrency={formatCurrency}
            validationMessage={validationMessage}
            isSubmitting={isSubmitting}
            onEdit={onEdit}
            onDelete={onDelete}
            hidePricing={hidePricing}
            showImage={false}
            showAttachments={false}
          />
        </div>
      </div>
      {!hidePricing && (
        <div className="ps-11">
          <SyncfusionCheckbox
            checked={item.is_optional === true}
            change={(checked) => onToggleOptional(checked)}
            label={formatMessage({ id: "quotes.form.markAsOptional" })}
          />
        </div>
      )}
    </div>
  );
}

export function QuoteProductServiceSection({
  containerWidth,
  serviceItems,
  setServiceItems,
  setEditingServiceItem,
  setIsAddServiceModalOpen,
  formatCurrency = defaultFormatCurrency,
  getServiceLineHeadline,
  serviceItemErrors,
  sectionError,
  isSubmitting = false,
  onBeforeOpenAddModal,
  onRemoveServiceItem,
  replaceFooter,
  sectionHeaderTrailing,
  onOpenTextOnlyModal,
  onEditTextOnlyItem,
}: QuoteProductServiceSectionProps) {
  const { formatMessage } = useIntl();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const serviceSubtotal = computeQuoteProductsSubtotal(serviceItems);

  const removeItem = (item: QuoteProductServiceItem) => {
    if (onRemoveServiceItem) {
      onRemoveServiceItem(item);
      return;
    }
    setServiceItems((prev) => prev.filter((i) => i.id !== item.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setServiceItems((items) => {
      const oldIndex = items.findIndex((i) => i.id === active.id);
      const newIndex = items.findIndex((i) => i.id === over.id);
      if (oldIndex < 0 || newIndex < 0) return items;
      return arrayMove(items, oldIndex, newIndex);
    });
  };

  return (
    <div
      id="quote-product-service"
      className={`${containerWidth} rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}
    >
      <div className="flex min-h-[52px] items-center justify-between gap-3 rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 py-3 md:px-6">
        <h2 className="text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "quotes.form.productService" })}
        </h2>
        {sectionHeaderTrailing}
      </div>
      {sectionError?.trim() ? (
        <div className="px-6 pt-3">
          <FieldErrorMessage message={sectionError} />
        </div>
      ) : null}
      {serviceItems.length === 0 ? (
        <div className="flex min-h-[140px] flex-col items-center justify-center gap-3 rounded-b-lg p-6">
          <HiOutlineTruck className="h-6 w-6 text-[var(--color-text-muted)]" />
          <p className="max-w-sm text-center text-sm text-[#000000]">
            {formatMessage({ id: "quotes.form.productServiceHint" })}
          </p>
          <div className="flex w-full min-w-0 flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center sm:justify-center">
            <SyncfusionButton
              type="button"
              variant="primary"
              className="w-full rounded-lg sm:min-w-[168px] sm:w-auto"
              disabled={isSubmitting}
              onClick={() => {
                onBeforeOpenAddModal?.();
                setEditingServiceItem(null);
                setIsAddServiceModalOpen(true);
              }}
            >
              <span className="flex items-center justify-center gap-[8px]">
                <FiPlus size={20} className="block shrink-0 text-current" />
                {formatMessage({ id: "addRequest.addNewService" })}
              </span>
            </SyncfusionButton>
            <SyncfusionButton
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenTextOnlyModal?.()}
              className="w-full rounded-lg sm:min-w-[168px] sm:w-auto"
            >
              <span className="flex items-center justify-center gap-[8px]">
                <FiPlus size={20} className="block shrink-0 text-current" />
                {formatMessage({ id: "quotes.form.addTextOnly" })}
              </span>
            </SyncfusionButton>
          </div>
        </div>
      ) : (
        <div className="flex flex-col">
          <div className="flex flex-col gap-4 p-6">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCorners}
              modifiers={[restrictToVerticalAxis]}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={serviceItems.map((i) => i.id)}
                strategy={verticalListSortingStrategy}
              >
                {serviceItems.map((item) => (
                  <SortableQuoteLine
                    key={item.id}
                    item={item}
                    headline={getServiceLineHeadline?.(item)}
                    formatCurrency={formatCurrency}
                    validationMessage={serviceItemErrors?.[item.id]}
                    isSubmitting={isSubmitting}
                    hidePricing={item.is_text === true}
                    onEdit={() => {
                      onBeforeOpenAddModal?.();
                      if (item.is_text) {
                        onEditTextOnlyItem?.(item);
                      } else {
                        setEditingServiceItem(item);
                        setIsAddServiceModalOpen(true);
                      }
                    }}
                    onDelete={() => removeItem(item)}
                    onToggleOptional={(checked) => {
                      setServiceItems((prev) =>
                        prev.map((row) =>
                          row.id === item.id
                            ? checked
                              ? {
                                  ...row,
                                  is_optional: true,
                                  is_selected: false,
                                }
                              : {
                                  ...row,
                                  is_optional: undefined,
                                  is_selected: true,
                                }
                            : row,
                        ),
                      );
                    }}
                    onToggleSelected={(selected) => {
                      setServiceItems((prev) =>
                        prev.map((row) =>
                          row.id === item.id
                            ? { ...row, is_selected: selected }
                            : row,
                        ),
                      );
                    }}
                  />
                ))}
              </SortableContext>
            </DndContext>
            <div className="flex w-full min-w-0 flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <SyncfusionButton
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => {
                  onBeforeOpenAddModal?.();
                  setEditingServiceItem(null);
                  setIsAddServiceModalOpen(true);
                }}
                className="w-full sm:w-auto"
              >
                <span className="flex items-center justify-center gap-[8px] sm:justify-start">
                  <FiPlus size={20} className="block shrink-0 text-current" />
                  {formatMessage({ id: "addRequest.addNewService" })}
                </span>
              </SyncfusionButton>
              <SyncfusionButton
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => onOpenTextOnlyModal?.()}
                className="w-full sm:w-auto"
              >
                <span className="flex items-center justify-center gap-[8px] sm:justify-start">
                  <FiPlus size={20} className="block shrink-0 text-current" />
                  {formatMessage({ id: "quotes.form.addTextOnly" })}
                </span>
              </SyncfusionButton>
            </div>
          </div>
          <div className="rounded-b-lg border-t border-[#E5E7EB] bg-[#F9FAFB] p-6">
            {replaceFooter ?? (
              <>
                <div className="flex items-center justify-between text-[16px]">
                  <span className="font-light text-[#374151]">
                    {formatMessage({ id: "addRequest.addServiceProduct.subtotal" })}
                  </span>
                  <span className="font-medium text-[var(--color-text-primary)]">
                    {formatCurrency(serviceSubtotal)}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#E5E7EB] pt-3 text-[16px]">
                  <span className="font-semibold text-[#374151]">
                    {formatMessage({ id: "addRequest.addServiceProduct.total" })}
                  </span>
                  <span className="font-semibold text-[var(--color-text-primary)]">
                    {formatCurrency(serviceSubtotal)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
