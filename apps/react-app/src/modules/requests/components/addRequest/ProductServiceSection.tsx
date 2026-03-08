import { useIntl } from "react-intl";
import { HiOutlineTruck } from "react-icons/hi2";
import { SyncfusionButton } from "@jadwalh-field/ui";
import type { RefObject } from "react";
import type { ProductServiceItem } from "../types";
import { formatCurrency as defaultFormatCurrency } from "./constants";
import { ServiceItemCard } from "./ServiceItemCard";

export interface ProductServiceSectionProps {
  containerWidth: string;
  serviceItems: ProductServiceItem[];
  setServiceItems: React.Dispatch<React.SetStateAction<ProductServiceItem[]>>;
  editingServiceItem: ProductServiceItem | null;
  setEditingServiceItem: (v: ProductServiceItem | null) => void;
  isAddServiceModalOpen: boolean;
  setIsAddServiceModalOpen: (v: boolean) => void;
  serviceMenuOpenId: string | null;
  setServiceMenuOpenId: (v: string | null) => void;
  serviceMenuRef: RefObject<HTMLDivElement | null>;
  formatCurrency?: (value: number) => string;
}

export function ProductServiceSection({
  containerWidth,
  serviceItems,
  setServiceItems,
  editingServiceItem,
  setEditingServiceItem,
  isAddServiceModalOpen,
  setIsAddServiceModalOpen,
  serviceMenuOpenId,
  setServiceMenuOpenId,
  serviceMenuRef,
  formatCurrency = defaultFormatCurrency,
}: ProductServiceSectionProps) {
  const { formatMessage } = useIntl();

  const serviceSubtotal = serviceItems.reduce(
    (sum, i) => sum + i.qty * i.unitPrice,
    0,
  );
  const serviceVat = 0;
  const serviceTotal = serviceSubtotal + serviceVat;

  return (
    <div
      className={`${containerWidth} bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29`}
    >
      <div className="px-4 py-3 rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]/29">
        <h2 className="text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "addRequest.productService" })}
        </h2>
      </div>
      {serviceItems.length === 0 ? (
        <div className="p-8 flex flex-col items-center justify-center gap-3 min-h-[140px]">
          <HiOutlineTruck className="w-6 h-6 text-[var(--color-text-muted)]" />
          <p className="text-sm text-[var(--color-text-secondary)] text-center max-w-sm">
            {formatMessage({ id: "addRequest.productServiceHint" })}
          </p>
          <SyncfusionButton
            type="button"
            variant="primary"
            onClick={() => setIsAddServiceModalOpen(true)}
          >
            <span className="flex items-center gap-2">
              <span>+</span>
              {formatMessage({ id: "addRequest.addNewService" })}
            </span>
          </SyncfusionButton>
        </div>
      ) : (
        <div className="flex flex-col">
          <div className="flex flex-col gap-4 p-4">
            {serviceItems.map((item) => (
              <ServiceItemCard
                key={item.id}
                item={item}
                formatCurrency={formatCurrency}
                menuOpen={serviceMenuOpenId === item.id}
                onMenuToggle={() =>
                  setServiceMenuOpenId((id) => (id === item.id ? null : item.id))
                }
                onEdit={() => {
                  setEditingServiceItem(item);
                  setIsAddServiceModalOpen(true);
                  setServiceMenuOpenId(null);
                }}
                onDelete={() => {
                  setServiceItems((prev) => prev.filter((i) => i.id !== item.id));
                  setServiceMenuOpenId(null);
                }}
                menuRef={serviceMenuOpenId === item.id ? serviceMenuRef : undefined}
              />
            ))}
            <SyncfusionButton
              type="button"
              variant="outline"
              onClick={() => {
                setEditingServiceItem(null);
                setIsAddServiceModalOpen(true);
              }}
              className="inline-flex w-max items-center gap-2"
            >
              <span className="text-base leading-none">+</span>
              {formatMessage({ id: "addRequest.addNewService" })}
            </SyncfusionButton>
          </div>
          <div className="border-t border-[#E5E7EB] bg-[#F9FAFB] px-4 py-4">
            <div className="flex items-center justify-between text-[16px] text-[var(--color-text-primary)]">
              <span>
                {formatMessage({ id: "addRequest.addServiceProduct.subtotal" })}
              </span>
              <span className="font-medium">{formatCurrency(serviceSubtotal)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-[16px] text-[var(--color-text-primary)]">
              <span>{formatMessage({ id: "addRequest.addServiceProduct.vat" })}</span>
              <span className="font-medium">{formatCurrency(serviceVat)}</span>
            </div>
            <div className="mt-3 flex items-center justify-between text-[16px] font-semibold text-[var(--color-text-primary)]">
              <span>{formatMessage({ id: "addRequest.addServiceProduct.total" })}</span>
              <span>{formatCurrency(serviceTotal)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
