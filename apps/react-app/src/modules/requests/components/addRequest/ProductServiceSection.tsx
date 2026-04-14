import { useIntl } from "react-intl";
import { HiOutlineTruck } from "react-icons/hi2";
import { FiPlus } from "react-icons/fi";
import { SyncfusionButton } from "@jadwalh-field/ui";
import type { ProductServiceItem } from "../types";
import { formatCurrency as defaultFormatCurrency } from "./constants";
import { ServiceItemCard } from "./ServiceItemCard";
import { productLineTotal, roundMoney2 } from "./moneyRounding";

export interface ProductServiceSectionProps {
  containerWidth: string;
  serviceItems: ProductServiceItem[];
  setServiceItems: React.Dispatch<React.SetStateAction<ProductServiceItem[]>>;
  editingServiceItem: ProductServiceItem | null;
  setEditingServiceItem: (v: ProductServiceItem | null) => void;
  isAddServiceModalOpen: boolean;
  setIsAddServiceModalOpen: (v: boolean) => void;
  formatCurrency?: (value: number) => string;
  /** Called before opening the add/edit product modal from UI (not when parent opens after API error). */
  onBeforeOpenAddModal?: () => void;
  /** Card title when stored title is empty (e.g. resolve name from catalog by productId). */
  getServiceLineHeadline?: (item: ProductServiceItem) => string;
  /** `item.id` → API validation text for `products.{index}.*` on last save attempt. */
  serviceItemErrors?: Record<string, string>;
  /** Optional hook to clear per-line errors when removing a row. */
  onRemoveServiceItem?: (item: ProductServiceItem) => void;
  /** While the parent request form is saving (multipart upload). */
  isSubmitting?: boolean;
}

export function ProductServiceSection({
  containerWidth,
  serviceItems,
  setServiceItems,
  setEditingServiceItem,
  setIsAddServiceModalOpen,
  formatCurrency = defaultFormatCurrency,
  onBeforeOpenAddModal,
  getServiceLineHeadline,
  serviceItemErrors,
  onRemoveServiceItem,
  isSubmitting = false,
}: ProductServiceSectionProps) {
  const { formatMessage } = useIntl();

  const serviceSubtotal = roundMoney2(
    serviceItems.reduce(
      (sum, i) => sum + productLineTotal(i.qty, i.unitPrice),
      0,
    ),
  );
  const serviceVat = 0;
  const serviceTotal = roundMoney2(serviceSubtotal + serviceVat);

  const removeItem = (item: ProductServiceItem) => {
    if (onRemoveServiceItem) {
      onRemoveServiceItem(item);
      return;
    }
    setServiceItems((prev) => prev.filter((i) => i.id !== item.id));
  };

  return (
    <div
      id="add-request-product-service"
      className={`${containerWidth} overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}
    >
      <div className="flex items-center px-4 md:px-6 gap-4 rounded-t-lg bg-[var(--color-bg-input)] border-b-[0.5px] border-[var(--color-border-subtle)]">
        <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "addRequest.productService" })}
        </h2>
      </div>
      {serviceItems.length === 0 ? (
        <div className="px-4 md:px-6 py-8 flex flex-col items-center justify-center gap-3 min-h-[140px] rounded-b-lg">
          <HiOutlineTruck className="w-6 h-6 text-[var(--color-text-muted)]" />
          <p className="text-center text-sm text-[#000000] max-w-sm">
            {formatMessage({ id: "addRequest.productServiceHint" })}
          </p>
          <SyncfusionButton
            type="button"
            variant="primary"
            className="min-w-[168px]"
            disabled={isSubmitting}
            onClick={() => {
              onBeforeOpenAddModal?.();
              setIsAddServiceModalOpen(true);
            }}
          >
            <span className="flex items-center justify-center gap-[8px]">
              <FiPlus size={20} className="block shrink-0 text-current" />
              {formatMessage({ id: "addRequest.addNewService" })}
            </span>
          </SyncfusionButton>
        </div>
      ) : (
        <div className="flex flex-col">
          <div className="flex flex-col gap-4 px-4 md:px-6 py-4">
            {serviceItems.map((item) => (
              <ServiceItemCard
                key={item.id}
                item={item}
                headline={getServiceLineHeadline?.(item)}
                formatCurrency={formatCurrency}
                validationMessage={serviceItemErrors?.[item.id]}
                isSubmitting={isSubmitting}
                onEdit={() => {
                  onBeforeOpenAddModal?.();
                  setEditingServiceItem(item);
                  setIsAddServiceModalOpen(true);
                }}
                onDelete={() => removeItem(item)}
              />
            ))}
            <SyncfusionButton
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => {
                onBeforeOpenAddModal?.();
                setEditingServiceItem(null);
                setIsAddServiceModalOpen(true);
              }}
              className="inline-block w-max"
            >
              <span className="flex items-center gap-[8px]">
                <FiPlus size={20} className="block shrink-0 text-current" />
                {formatMessage({ id: "addRequest.addNewService" })}
              </span>
            </SyncfusionButton>
          </div>
          <div className="rounded-b-lg border-t border-[#E5E7EB] bg-[#F9FAFB] px-4 md:px-6 py-4">
            <div className="flex items-center justify-between text-[16px]">
              <span className="font-light text-[#374151]">
                {formatMessage({ id: "addRequest.addServiceProduct.subtotal" })}
              </span>
              <span className="font-medium text-[var(--color-text-primary)]">
                {formatCurrency(serviceSubtotal)}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-[16px]">
              <span className="font-light text-[#374151]">
                {formatMessage({ id: "addRequest.addServiceProduct.vat" })}
              </span>
              <span className="font-medium text-[var(--color-text-primary)]">
                {formatCurrency(serviceVat)}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[#E5E7EB] pt-3 text-[16px]">
              <span className="font-semibold text-[#374151]">
                {formatMessage({ id: "addRequest.addServiceProduct.total" })}
              </span>
              <span className="font-semibold text-[var(--color-text-primary)]">
                {formatCurrency(serviceTotal)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
