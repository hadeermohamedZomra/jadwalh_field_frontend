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
          <FormLabel htmlFor="add-service-unit-price" className="mb-0!">
            {formatMessage({
              id: "addRequest.addServiceProduct.unitPrice",
            })}
          </FormLabel>
          {showCosts ? (
            <details
              ref={unitPriceDetailsRef}
              className="unit-price-details group"
            >
              <summary
                className={`box-border flex h-[38px] min-h-[38px] w-full cursor-pointer list-none items-center justify-between gap-2 rounded border bg-[#F9FAFB] px-3 text-left text-sm leading-5 text-label outline-none hover:border-[#9ca3af] focus:bg-[#F9FAFB] [&::-webkit-details-marker]:hidden ${
                  pricingError
                    ? "border-red-400 focus:border-red-500"
                    : "border-border focus:border-[#060606]"
                }`}
              >
                <span className={unitPrice > 0 ? "" : "text-[#9ca3af]"}>
                  {unitPrice > 0 ? String(unitPrice) : "0"}
                </span>
                <svg
                  className="shrink-0 w-4 h-4 text-muted transition-transform group-open:rotate-180"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </summary>
              <div className="absolute z-50 mt-1 w-[159px] min-w-[159px] max-w-[159px] start-0 box-border rounded-lg border border-[#E5E7EB] bg-white p-3 space-y-3 shadow-lg">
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
                        clearErrors(["unitPrice", "unitCost", "lineTotal"]);
                        void trigger("unitCost");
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
                        clearErrors(["unitPrice", "markupPercent", "lineTotal"]);
                        void trigger("markupPercent");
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
          ) : (
            <div
              className={`box-border flex h-[38px] min-h-[38px] w-full items-center rounded border bg-[#F9FAFB] px-3 text-left text-sm leading-5 text-label ${
                pricingError ? "border-red-400" : "border-border"
              }`}
            >
              <span className={unitPrice > 0 ? "" : "text-[#9ca3af]"}>
                {unitPrice > 0 ? String(unitPrice) : "0"}
              </span>
            </div>
          )}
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
          <input
            type="hidden"
            name={field.name}
            ref={field.ref}
            value={
              field.value === undefined || field.value === null
                ? ""
                : String(field.value)
            }
            onChange={(e) => {
              const raw = e.target.value;
              const n = raw === "" ? 0 : Number(raw);
              field.onChange(Number.isFinite(n) ? n : 0);
            }}
            onBlur={field.onBlur}
          />
        )}
      />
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
