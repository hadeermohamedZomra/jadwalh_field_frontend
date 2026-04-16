import { Controller } from "react-hook-form";
import type { Control, FieldErrors } from "react-hook-form";
import { FormLabel, SyncfusionInput, FieldErrorMessage } from "@jadwalh-field/ui";
import { ErrorMessage } from "@hookform/error-message";
import type { MutableRefObject } from "react";
import type { ProductServiceFormValues } from "../../types";
import {
  formatBoundedNumericError,
  formatLineItemQtyError,
  formatLineTotalQtyZeroError,
  LINE_TOTAL_MAX,
  MARKUP_PERCENT_MAX,
  MARKUP_PERCENT_MIN,
  QTY_MAX,
  UNIT_COST_MAX,
  UNIT_PRICE_MAX,
  validateLineTotalWithQty,
  validateMarkupField,
  validateQty,
  validateUnitCostField,
  validateUnitPrice,
} from "./lineItemBoundedNumericValidation";

export function PricingSection({
  formatMessage,
  control,
  errors,
  showCosts = true,
  unitPriceDetailsRef,
  unitPrice,
  clearErrors,
  trigger,
  qtyUserTouchedRef,
  applyLineTotalEdit,
  markPricingFieldEdited,
}: {
  formatMessage: (descriptor: { id: string }) => string;
  control: Control<ProductServiceFormValues>;
  errors: FieldErrors<ProductServiceFormValues>;
  showCosts?: boolean;
  unitPriceDetailsRef: MutableRefObject<HTMLDetailsElement | null>;
  unitPrice: number;
  clearErrors: (name?: keyof ProductServiceFormValues | (keyof ProductServiceFormValues)[]) => void;
  trigger: (name?: keyof ProductServiceFormValues | (keyof ProductServiceFormValues)[]) => Promise<boolean>;
  qtyUserTouchedRef: MutableRefObject<boolean>;
  applyLineTotalEdit: (totalValue: number) => void;
  markPricingFieldEdited: (
    field: "unitCost" | "markupPercent" | "unitPrice",
  ) => void;
}) {
  const pricingError =
    !!errors.unitPrice ||
    !!errors.qty ||
    !!errors.unitCost ||
    !!errors.markupPercent ||
    !!errors.lineTotal;

  return (
    <div>
      <div className="mb-2 text-[18px] font-medium text-(--color-text-primary)">
        {formatMessage({ id: "addRequest.addServiceProduct.pricing" })}
      </div>
      <div className="add-service-pricing-grid grid grid-cols-3 gap-2">
        <Controller
          name="qty"
          control={control}
          rules={{
            validate: (value) => {
              const result = validateQty(Number(value));
              if (result === true) return true;
              return formatLineItemQtyError(result, formatMessage);
            },
          }}
          render={({ field }) => (
            <SyncfusionInput
              id="add-service-qty"
              type="number"
              htmlAttributes={{
                min: "0",
                max: String(QTY_MAX),
                step: "0.01",
              }}
              label={formatMessage({
                id: "addRequest.addServiceProduct.qty",
              })}
              value={String(field.value ?? 0)}
              change={(e: { value?: string }) => {
                const v = (e as { value?: string })?.value;
                const nextQty =
                  v === "" || v == null ? 0 : Number(v) || 0;
                field.onChange(nextQty);
                qtyUserTouchedRef.current = true;
                clearErrors("qty");
                void trigger("unitPrice");
                void trigger("lineTotal");
              }}
              error={!!errors.qty}
            />
          )}
        />
        <div className="relative flex flex-col gap-1">
          <Controller
            name="unitPrice"
            control={control}
            rules={{
              validate: (value) => {
                const result = validateUnitPrice(Number(value));
                if (result === true) return true;
                return formatBoundedNumericError(
                  "unitPrice",
                  result,
                  formatMessage,
                );
              },
            }}
            render={({ field }) => (
              <SyncfusionInput
                id="add-service-unit-price"
                type="number"
                htmlAttributes={{
                  min: "0",
                  max: String(UNIT_PRICE_MAX),
                  step: "0.01",
                }}
                label={formatMessage({
                  id: "addRequest.addServiceProduct.unitPrice",
                })}
                value={String(field.value ?? 0)}
                change={(e: { value?: string }) => {
                  const raw = (e as { value?: string })?.value;
                  const nextPrice =
                    raw === "" || raw == null ? 0 : Number(raw) || 0;
                  field.onChange(nextPrice);
                  markPricingFieldEdited("unitPrice");
                  clearErrors(["unitPrice", "markupPercent", "unitCost", "lineTotal"]);
                  void trigger(["unitPrice", "markupPercent", "unitCost", "lineTotal"]);
                }}
                error={!!errors.unitPrice}
              />
            )}
          />
          {showCosts ? (
            <details ref={unitPriceDetailsRef} className="unit-price-details group">
              <summary className="mt-1 cursor-pointer list-none text-[12px] font-medium leading-4 text-label [&::-webkit-details-marker]:hidden">
                {formatMessage({
                  id: "addRequest.addServiceProduct.editCostMarkup",
                })}
              </summary>
              <div className="absolute z-50 mt-2 w-[159px] min-w-[159px] max-w-[159px] start-0 box-border rounded-lg border border-[#E5E7EB] bg-white p-3 space-y-3 shadow-lg">
                <Controller
                  name="unitCost"
                  control={control}
                  rules={{
                    validate: (value) => {
                      const result = validateUnitCostField(value);
                      if (result === true) return true;
                      return formatBoundedNumericError(
                        "unitCost",
                        result,
                        formatMessage,
                      );
                    },
                  }}
                  render={({ field }) => (
                    <SyncfusionInput
                      id="add-service-unit-cost"
                      type="number"
                      htmlAttributes={{
                        min: "0",
                        max: String(UNIT_COST_MAX),
                        step: "0.01",
                      }}
                      labelClassName="!text-[12px] !font-normal !leading-[18px] !text-[#374151]"
                      label={formatMessage({
                        id: "addRequest.addServiceProduct.unitCost",
                      })}
                      value={String(
                        field.value == null || field.value === ""
                          ? 0
                          : field.value,
                      )}
                      change={(e: { value?: string }) => {
                        const raw = (e as { value?: string })?.value;
                        field.onChange(
                          raw === "" || raw == null ? 0 : raw,
                        );
                        markPricingFieldEdited("unitCost");
                        clearErrors(["unitPrice", "unitCost", "lineTotal"]);
                        void trigger(["unitCost", "unitPrice", "lineTotal"]);
                      }}
                      error={!!errors.unitCost}
                    />
                  )}
                />
                <Controller
                  name="markupPercent"
                  control={control}
                  rules={{
                    validate: (value) => {
                      const result = validateMarkupField(value);
                      if (result === true) return true;
                      return formatBoundedNumericError(
                        "markupPercent",
                        result,
                        formatMessage,
                      );
                    },
                  }}
                  render={({ field }) => (
                    <SyncfusionInput
                      id="add-service-markup"
                      type="number"
                      htmlAttributes={{
                        min: String(MARKUP_PERCENT_MIN),
                        max: String(MARKUP_PERCENT_MAX),
                        step: "0.01",
                      }}
                      labelClassName="!text-[12px] !font-normal !leading-[18px] !text-[#374151]"
                      label={formatMessage({
                        id: "addRequest.addServiceProduct.markupPercent",
                      })}
                      value={
                        field.value == null || field.value === ""
                          ? ""
                          : String(field.value)
                      }
                      change={(e: { value?: string }) => {
                        field.onChange(
                          (e as { value?: string })?.value ?? "",
                        );
                        markPricingFieldEdited("markupPercent");
                        clearErrors(["unitPrice", "markupPercent", "lineTotal"]);
                        void trigger(["markupPercent", "unitPrice", "unitCost", "lineTotal"]);
                      }}
                      error={!!errors.markupPercent}
                    />
                  )}
                />
                <p className="wrap-break-word text-[12px] font-normal leading-[18px] text-[#374151]">
                  {formatMessage({
                    id: "addRequest.addServiceProduct.calculationsDisclaimer",
                  })}
                </p>
              </div>
            </details>
          ) : null}
        </div>
        <Controller
          name="lineTotal"
          control={control}
          rules={{
            validate: (value, formValues) => {
              const q = Number(formValues.qty) || 0;
              const result = validateLineTotalWithQty(Number(value), q);
              if (result === true) return true;
              if (result === "qtyZero") {
                return formatLineTotalQtyZeroError(formatMessage);
              }
              return formatBoundedNumericError(
                "lineTotal",
                result,
                formatMessage,
              );
            },
          }}
          render={({ field }) => (
            <div className="flex flex-col gap-1">
              <SyncfusionInput
                id="add-service-line-total"
                type="number"
                readonly={true}
                htmlAttributes={{
                  min: "0",
                  max: String(LINE_TOTAL_MAX),
                  step: "0.01",
                  readonly: "readonly",
                }}
                label={formatMessage({
                  id: "addRequest.addServiceProduct.total",
                })}
                value={String(field.value ?? 0)}
                error={!!errors.lineTotal}
              />
            </div>
          )}
        />
      </div>
      <ErrorMessage
        errors={errors}
        name="qty"
        render={({ message }) => (
          <FieldErrorMessage message={message} className="mt-1" />
        )}
      />
      <ErrorMessage
        errors={errors}
        name="unitPrice"
        render={({ message }) => (
          <FieldErrorMessage message={message} className="mt-1" />
        )}
      />
      <ErrorMessage
        errors={errors}
        name="lineTotal"
        render={({ message }) => (
          <FieldErrorMessage message={message} className="mt-1" />
        )}
      />
      <ErrorMessage
        errors={errors}
        name="unitCost"
        render={({ message }) => (
          <FieldErrorMessage message={message} className="mt-1" />
        )}
      />
      <ErrorMessage
        errors={errors}
        name="markupPercent"
        render={({ message }) => (
          <FieldErrorMessage message={message} className="mt-1" />
        )}
      />
    </div>
  );
}
