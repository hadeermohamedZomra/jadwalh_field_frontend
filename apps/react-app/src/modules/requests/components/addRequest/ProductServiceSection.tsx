import { useEffect, useState } from "react";
import { useIntl } from "react-intl";
import type { ReactNode } from "react";
import { HiOutlineTruck, HiXMark } from "react-icons/hi2";
import { FiPlus } from "react-icons/fi";
import {
  FieldErrorMessage,
  SyncfusionButton,
  SyncfusionDatePicker,
} from "@jadwalh-field/ui";
import type { ProductServiceItem } from "../types";
import { formatCurrency as defaultFormatCurrency } from "./constants";
import { ServiceItemCard } from "./ServiceItemCard";
import { productLineTotal, roundMoney2 } from "./moneyRounding";
import {
  formatIsoDateWithRegionalPattern,
  normalizeDateToApiYmd,
} from "@/utils/date";

/** Syncfusion DatePicker display format; value stays `yyyy-MM-dd` (see SyncfusionDatePicker). */
const SERVICE_DATE_PICKER_FORMAT = "dd/MM/yyyy";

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
  /** Shown under the section title (e.g. no line items on save). */
  sectionError?: string;
  /** Scroll target id; defaults to `add-request-product-service`. */
  sectionId?: string;
  /** Optional hook to clear per-line errors when removing a row. */
  onRemoveServiceItem?: (item: ProductServiceItem) => void;
  /** While the parent request form is saving (multipart upload). */
  isSubmitting?: boolean;
  /** When set, replaces the default subtotal/VAT/total footer (e.g. invoice summary). */
  replaceFooter?: ReactNode;
  /** Invoice form: show service date below each line (link opens date picker). */
  showServiceDatePerLine?: boolean;
  onServiceDateChange?: (lineId: string, isoDate: string) => void;
  /** Company profile `regional_settings.date_format` for display. */
  profileDateFormat?: string;
  /** Optional content on the right of the section title row (e.g. invoice client view). */
  sectionHeaderTrailing?: ReactNode;
  /** Invoice form: hide product image / attachment hints on line cards. */
  hideLineCardMedia?: boolean;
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
  sectionError,
  sectionId = "add-request-product-service",
  onRemoveServiceItem,
  isSubmitting = false,
  replaceFooter,
  showServiceDatePerLine = false,
  onServiceDateChange,
  profileDateFormat,
  sectionHeaderTrailing,
  hideLineCardMedia = false,
}: ProductServiceSectionProps) {
  const { formatMessage, locale } = useIntl();
  const isRtl = locale.startsWith("ar");
  const displayLocale: "en" | "ar" = isRtl ? "ar" : "en";

  const formatServiceDateDisplay = (iso: string) =>
    formatIsoDateWithRegionalPattern(iso, profileDateFormat, displayLocale);

  const [serviceDateExpandedByLineId, setServiceDateExpandedByLineId] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    const ids = new Set(serviceItems.map((i) => i.id));
    setServiceDateExpandedByLineId((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const k of Object.keys(next)) {
        if (!ids.has(k)) {
          delete next[k];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [serviceItems]);

  const clearLineServiceDate = (lineId: string) => {
    if (!onServiceDateChange) return;
    onServiceDateChange(lineId, "");
    setServiceDateExpandedByLineId((prev) => {
      const next = { ...prev };
      delete next[lineId];
      return next;
    });
  };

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
      id={sectionId}
      className={`${containerWidth} rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}
    >
      <div
        className={`flex flex-wrap items-center gap-4 rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 md:px-6 ${
          sectionHeaderTrailing ? "justify-between" : ""
        }`}
      >
        <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "addRequest.productService" })}
        </h2>
        {sectionHeaderTrailing ? (
          <div className="flex flex-wrap items-center gap-3 py-2 md:py-0">
            {sectionHeaderTrailing}
          </div>
        ) : null}
      </div>
      {sectionError?.trim() ? (
        <div className="px-6 pt-3">
          <FieldErrorMessage message={sectionError} />
        </div>
      ) : null}
      {serviceItems.length === 0 ? (
        <div className="p-6 flex min-h-[140px] flex-col items-center justify-center gap-3 rounded-b-lg">
          <HiOutlineTruck className="w-6 h-6 text-[var(--color-text-muted)]" />
          <p className="text-center text-sm text-[#000000] max-w-sm">
            {formatMessage({ id: "addRequest.productServiceHint" })}
          </p>
          <SyncfusionButton
            type="button"
            variant="primary"
            className="min-w-[168px] rounded-lg"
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
          <div className="flex flex-col gap-4 p-6">
            {serviceItems.map((item) => {
              const showDateBelow =
                showServiceDatePerLine && onServiceDateChange;
              const expanded = serviceDateExpandedByLineId[item.id] === true;
              const hasServiceDate = Boolean(item.serviceDate?.trim());
              const linkLabel = hasServiceDate
                ? formatServiceDateDisplay(item.serviceDate!)
                : formatMessage({ id: "invoices.form.addServiceDate" });

              return (
                <div key={item.id} className="flex flex-col gap-2">
                  <ServiceItemCard
                    item={item}
                    headline={getServiceLineHeadline?.(item)}
                    formatCurrency={formatCurrency}
                    validationMessage={serviceItemErrors?.[item.id]}
                    isSubmitting={isSubmitting}
                    showImage={!hideLineCardMedia}
                    showAttachments={!hideLineCardMedia}
                    serviceDateLabel={
                      showDateBelow && hasServiceDate
                        ? formatMessage(
                            { id: "invoices.detail.serviceDate" },
                            { date: linkLabel },
                          )
                        : undefined
                    }
                    onClearServiceDate={
                      showDateBelow && hasServiceDate
                        ? () => clearLineServiceDate(item.id)
                        : undefined
                    }
                    onEdit={() => {
                      onBeforeOpenAddModal?.();
                      setEditingServiceItem(item);
                      setIsAddServiceModalOpen(true);
                    }}
                    onDelete={() => removeItem(item)}
                  />
                  {showDateBelow ? (
                    <div className="flex flex-col gap-2">
                      {!expanded ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            className="w-fit border-none bg-transparent p-0 text-left text-sm font-medium text-[#111827] underline decoration-[#111827] underline-offset-2 hover:opacity-90 rtl:text-right"
                            onClick={() =>
                              setServiceDateExpandedByLineId((prev) => ({
                                ...prev,
                                [item.id]: true,
                              }))
                            }
                          >
                            {linkLabel}
                          </button>
                          {hasServiceDate ? (
                            <button
                              type="button"
                              aria-label={formatMessage({ id: "remove" })}
                              className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-[#6B7280] hover:bg-[#E5E7EB] hover:text-[#374151]"
                              onClick={() => clearLineServiceDate(item.id)}
                            >
                              <HiXMark className="h-3.5 w-3.5" />
                            </button>
                          ) : null}
                        </div>
                      ) : (
                        <div
                          className="max-w-md rounded-lg border border-[#E5E7EB] bg-white px-4 py-3 shadow-sm"
                          dir={isRtl ? "rtl" : "ltr"}
                        >
                          <SyncfusionDatePicker
                            key={`invoice-service-date-${item.id}-${normalizeDateToApiYmd(item.serviceDate) ?? "empty"}`}
                            id={`invoice-service-date-${item.id}`}
                            label={formatMessage({
                              id: "invoices.form.serviceDateLabel",
                            })}
                            value={normalizeDateToApiYmd(item.serviceDate) ?? ""}
                            format={SERVICE_DATE_PICKER_FORMAT}
                            change={(iso) => {
                              onServiceDateChange(
                                item.id,
                                normalizeDateToApiYmd(iso) ?? "",
                              );
                              setServiceDateExpandedByLineId((prev) => {
                                const next = { ...prev };
                                delete next[item.id];
                                return next;
                              });
                            }}
                            placeholder={formatMessage({
                              id: "invoices.form.serviceDatePlaceholder",
                            })}
                          />
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })}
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
                {/* <div className="mt-2 flex items-center justify-between text-[16px]">
                  <span className="font-light text-[#374151]">
                    {formatMessage({ id: "addRequest.addServiceProduct.vat" })}
                  </span>
                  <span className="font-medium text-[var(--color-text-primary)]">
                    {formatCurrency(serviceVat)}
                  </span>
                </div> */}
                <div className="mt-3 flex items-center justify-between border-t border-[#E5E7EB] pt-3 text-[16px]">
                  <span className="font-semibold text-[#374151]">
                    {formatMessage({ id: "addRequest.addServiceProduct.total" })}
                  </span>
                  <span className="font-semibold text-[var(--color-text-primary)]">
                    {formatCurrency(serviceTotal)}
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
