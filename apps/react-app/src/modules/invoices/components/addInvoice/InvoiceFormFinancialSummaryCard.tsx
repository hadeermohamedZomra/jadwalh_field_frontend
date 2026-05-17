import { useIntl } from "react-intl";
import {
  Controller,
  type Control,
  type UseFormSetValue,
  useWatch,
  type FieldErrors,
} from "react-hook-form";
import { SyncfusionInput, SyncfusionSelect } from "@jadwalh-field/ui";
import type { AddInvoiceFormData } from "./constants";
import { useGetTaxRates } from "@/services/settings-service";

export interface InvoiceFormFinancialSummaryCardProps {
  control: Control<AddInvoiceFormData>;
  errors: FieldErrors<AddInvoiceFormData>;
  setValue: UseFormSetValue<AddInvoiceFormData>;
  serviceSubtotal: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function InvoiceFormFinancialSummaryCard({
  control,
  setValue,
  errors,
  serviceSubtotal,
}: InvoiceFormFinancialSummaryCardProps) {
  const { data: taxRates = [] } = useGetTaxRates();
  const { formatMessage, formatNumber } = useIntl();
  const showDiscount = useWatch({ control, name: "show_discount" });
  const showTax = useWatch({ control, name: "show_tax" });
  const discountAmount = useWatch({ control, name: "discount_amount" }) ?? 0;
  const taxAmount = useWatch({ control, name: "tax_amount" }) ?? 0;

  const currencySuffix = "";

  const amountDigits = (amount: number) =>
    formatNumber(round2(amount), {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const formatMoney = (amount: number) =>
    `${currencySuffix} ${amountDigits(amount)}`;

  const subtotal = round2(serviceSubtotal);
  const total = round2(
    subtotal - (showDiscount ? discountAmount : 0) + (showTax ? taxAmount : 0),
  );
  const invoiceBalance = total;

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex w-full items-baseline justify-between gap-8">
        <span className="min-w-0 shrink text-base font-normal text-[#374151]">
          {formatMessage({ id: "invoices.detail.subtotal" })}
        </span>
        <span className="shrink-0 text-end text-base font-semibold tabular-nums text-[#111827]">
          {formatMoney(subtotal)}
        </span>
      </div>

      {!showDiscount ? (
        <button
          type="button"
          className="w-fit border-none bg-transparent p-0 text-start text-sm font-medium text-[#111827] underline decoration-[#111827] underline-offset-2 hover:opacity-90"
          onClick={() => {
            setValue("show_discount", true, { shouldDirty: true });
            setValue("discount_amount", 0, { shouldDirty: true });
          }}
        >
          {formatMessage({ id: "invoices.form.addDiscount" })}
        </button>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <span className="text-base font-normal text-[#374151]">
            {formatMessage({ id: "invoices.detail.discount" })}
          </span>
          <Controller
            name="discount_amount"
            control={control}
            render={({ field }) => (
              <SyncfusionInput
                id="invoice-discount"
                label={formatMessage({ id: "invoices.form.discountAmount" })}
                value={String(field.value ?? 0)}
                change={(e: { value?: string }) => {
                  const raw = (e as { value?: string })?.value ?? "";
                  const n = parseFloat(raw.replace(/,/g, ""));
                  field.onChange(Number.isFinite(n) ? n : 0);
                }}
              />
            )}
          />
        </div>
      )}

      {!showTax ? (
        <button
          type="button"
          className="w-fit border-none bg-transparent p-0 text-start text-sm font-medium text-[#111827] underline decoration-[#111827] underline-offset-2 hover:opacity-90"
          onClick={() => {
            setValue("show_tax", true, { shouldDirty: true });
            setValue("tax_amount", 0, { shouldDirty: true });
          }}
        >
          {formatMessage({ id: "invoices.form.addTax" })}
        </button>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <span className="text-base font-normal text-[#374151]">
            {formatMessage({ id: "invoices.form.tax" })}
          </span>
          <Controller
            name="tax_amount"
            control={control}
            render={({ field }) => (
              <SyncfusionSelect
                id="invoice-tax"
                label={formatMessage({ id: "invoices.form.taxAmount" })}
                value={field.value ?? 0}
                change={(value: number) => {
                  field.onChange(value);
                }}
                dataSource={
                  taxRates?.map((tax) => ({
                    value: String(tax.id),
                    text: tax.name,
                  })) ?? []
                }
                fields={{ text: "text", value: "value" }}
                placeholder={formatMessage({
                  id: "invoices.form.taxAmountPlaceholder",
                })}
                error={!!errors?.tax_amount}
              />
            )}
          />
        </div>
      )}
      <div className="my-1 border-t border-[#E5E7EB]" />

      <div className="flex w-full items-baseline justify-between gap-8">
        <span className="min-w-0 shrink text-base font-semibold text-[#111827]">
          {formatMessage({ id: "invoices.detail.total" })}
        </span>
        <span className="shrink-0 text-end text-base font-bold tabular-nums text-[#111827]">
          {formatMoney(total)}
        </span>
      </div>

      <div className="rounded-md bg-[#F3F4F6] px-4 py-3">
        <div className="flex w-full items-baseline justify-between gap-8">
          <span className="min-w-0 shrink text-base font-normal text-[#374151]">
            {formatMessage({ id: "invoices.detail.invoiceBalance" })}
          </span>
          <span className="shrink-0 text-end text-base font-semibold tabular-nums text-[#111827]">
            {formatMoney(invoiceBalance)}
          </span>
        </div>
      </div>
    </div>
  );
}
