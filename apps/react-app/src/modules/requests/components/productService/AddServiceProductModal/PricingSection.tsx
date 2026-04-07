import { Controller } from "react-hook-form";
import type { Control, FieldErrors } from "react-hook-form";
import { FormLabel, SyncfusionInput, FieldErrorMessage } from "@jadwalh-field/ui";
import { ErrorMessage } from "@hookform/error-message";
import type { MutableRefObject } from "react";
import type { ProductServiceFormValues } from "../../types";

export function PricingSection({
  formatMessage,
  control,
  errors,
  unitPriceDetailsRef,
  unitPrice,
  total,
  clearErrors,
  trigger,
  qtyUserTouchedRef,
}: {
  formatMessage: (descriptor: { id: string }) => string;
  control: Control<ProductServiceFormValues>;
  errors: FieldErrors<ProductServiceFormValues>;
  unitPriceDetailsRef: MutableRefObject<HTMLDetailsElement | null>;
  unitPrice: number;
  total: number;
  clearErrors: (name?: keyof ProductServiceFormValues | (keyof ProductServiceFormValues)[]) => void;
  trigger: (name?: keyof ProductServiceFormValues | (keyof ProductServiceFormValues)[]) => Promise<boolean>;
  qtyUserTouchedRef: MutableRefObject<boolean>;
}) {
  return (
    <div>
      <div className="mb-2 text-sm font-medium text-(--color-text-primary)">
        {formatMessage({ id: "addRequest.addServiceProduct.pricing" })}
      </div>
      <div className="add-service-pricing-grid grid grid-cols-3 gap-2">
        <Controller
          name="qty"
          control={control}
          rules={{
            validate: (value) => {
              const q = Number(value);
              if (!Number.isFinite(q) || q < 0) {
                return formatMessage({
                  id: "addRequest.addServiceProduct.validation.qtyMin",
                });
              }
              return true;
            },
          }}
          render={({ field }) => (
            <SyncfusionInput
              id="add-service-qty"
              type="number"
              label={formatMessage({
                id: "addRequest.addServiceProduct.qty",
              })}
              value={field.value === 0 ? "" : String(field.value)}
              change={(e: { value?: string }) => {
                const v = (e as { value?: string })?.value;
                const nextQty =
                  v === "" || v == null ? 0 : Number(v) || 0;
                field.onChange(nextQty);
                qtyUserTouchedRef.current = true;
                clearErrors("qty");
                void trigger("unitPrice");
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
          <details
            ref={unitPriceDetailsRef}
            className="unit-price-details group"
          >
            <summary
              className={`box-border flex h-[38px] min-h-[38px] w-full cursor-pointer list-none items-center justify-between gap-2 rounded border bg-[#F9FAFB] px-3 text-left text-sm leading-5 text-label outline-none hover:border-[#9ca3af] focus:bg-[#F9FAFB] [&::-webkit-details-marker]:hidden ${
                errors.unitPrice || errors.qty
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
            <div className="absolute z-50 mt-1 w-[159px] min-w-[159px] max-w-[159px] start-0 box-border rounded-lg border border-[#E5E7EB] bg-white p-4 space-y-3 shadow-lg">
              <Controller
                name="unitCost"
                control={control}
                render={({ field }) => (
                  <SyncfusionInput
                    id="add-service-unit-cost"
                    type="number"
                    label={formatMessage({
                      id: "addRequest.addServiceProduct.unitCost",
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
                      clearErrors("unitPrice");
                    }}
                    error={!!errors.unitCost}
                  />
                )}
              />
              <Controller
                name="markupPercent"
                control={control}
                render={({ field }) => (
                  <SyncfusionInput
                    id="add-service-markup"
                    type="number"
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
                      clearErrors("unitPrice");
                    }}
                    error={!!errors.markupPercent}
                  />
                )}
              />
              <p className="wrap-break-word text-xs leading-snug text-(--color-text-muted)">
                {formatMessage({
                  id: "addRequest.addServiceProduct.calculationsDisclaimer",
                })}
              </p>
            </div>
          </details>
        </div>
        <div className="flex flex-col gap-1">
          <FormLabel className="mb-0!">
            {formatMessage({ id: "addRequest.addServiceProduct.total" })}
          </FormLabel>
          <div
            className={`flex h-[38px] min-h-[38px] items-center rounded border bg-[#F9FAFB] px-3 text-sm text-(--color-text-primary) ${
              errors.unitPrice || errors.qty
                ? "border-red-400"
                : "border-[#D1D5DB]"
            }`}
          >
            {Number.isNaN(total) ? "\u2014" : total.toFixed(2)}
          </div>
        </div>
      </div>
      <Controller
        name="unitPrice"
        control={control}
        rules={{
          validate: (value) => {
            const p = Number(value);
            if (!Number.isFinite(p) || p < 0) {
              return formatMessage({
                id: "addRequest.addServiceProduct.validation.unitPriceMin",
              });
            }
            return true;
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
