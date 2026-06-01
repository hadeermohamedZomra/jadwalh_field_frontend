import { useEffect, useMemo, useState } from "react";
import {
  computeInvoiceFinancialSummary,
  getTaxRatePercentForInvoiceCatalog,
  getTaxRatePercentFromCatalog,
  invoiceTaxSectionShouldBeVisible,
  resolveDefaultTaxIdFromCatalog,
} from "@/modules/invoices/invoice-financial-summary";
import { combinedTaxGroupRatePercent } from "@/modules/settings/components/companyProfile/taxFormNormalize";
import {
  type InvoiceSelectSnapshot,
  resolveInvoiceSelectDisplayLabel,
} from "@/modules/invoices/invoice-show-snapshots";
import { useIntl } from "react-intl";
import {
  Controller,
  type Control,
  type UseFormSetValue,
  useWatch,
  type FieldErrors,
} from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
  FieldErrorMessage,
  SearchableSelect,
  SyncfusionInput,
  SyncfusionSelect,
} from "@jadwalh-field/ui";
import { HiOutlineTrash } from "react-icons/hi2";
import type { AddInvoiceFormData } from "./constants";
import { useGetTaxCatalog } from "@/services/settings-service";
import { AddInvoiceTaxModal } from "./AddInvoiceTaxModal";
import { useSelector } from "react-redux";
import { getProfileData } from "@/store/profile.slice";
import { buildInvoiceTaxJson } from "@/modules/invoices/invoice-tax-details";

function TaxSectionFieldError({
  errors,
}: {
  errors: FieldErrors<AddInvoiceFormData>;
}) {
  const message = errors.tax_amount?.message;
  if (message == null || String(message).trim() === "") return null;
  return (
    <FieldErrorMessage
      message={String(message)}
      className="mt-0"
      fieldName="tax_amount"
    />
  );
}

export interface InvoiceFormFinancialSummaryCardProps {
  control: Control<AddInvoiceFormData>;
  errors: FieldErrors<AddInvoiceFormData>;
  setValue: UseFormSetValue<AddInvoiceFormData>;
  serviceSubtotal: number;
  isEditMode?: boolean;
  staleTaxSnapshot?: InvoiceSelectSnapshot | null;
  onTaxSelectionFromList?: () => void;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function InvoiceFormFinancialSummaryCard({
  control,
  setValue,
  errors,
  serviceSubtotal,
  isEditMode = false,
  staleTaxSnapshot = null,
  onTaxSelectionFromList,
}: InvoiceFormFinancialSummaryCardProps) {
  const { data: taxCatalog = { rates: [], groups: [] } } = useGetTaxCatalog();
  const { formatMessage, formatNumber } = useIntl();
  const [taxModalOpen, setTaxModalOpen] = useState(false);
  const profileData = useSelector(getProfileData);
  const currency = profileData?.currency;

  const showDiscount = useWatch({ control, name: "show_discount" });
  const discountType = useWatch({ control, name: "discount_type" }) ?? "0";
  const discountAmount = useWatch({ control, name: "discount_amount" }) ?? 0;
  const showTax = useWatch({ control, name: "show_tax" });
  const selectedTaxId = useWatch({ control, name: "tax_amount" }) ?? 0;

  const defaultTaxId = useMemo(
    () => resolveDefaultTaxIdFromCatalog(taxCatalog),
    [taxCatalog],
  );

  const showTaxSection = useMemo(
    () =>
      invoiceTaxSectionShouldBeVisible({
        showTax: !!showTax,
        selectedTaxId: Number(selectedTaxId),
        taxCatalog,
        isEditMode,
      }),
    [showTax, selectedTaxId, taxCatalog, isEditMode],
  );

  const effectiveTaxId =
    Number(selectedTaxId) > 0
      ? Number(selectedTaxId)
      : showTaxSection && defaultTaxId > 0
        ? defaultTaxId
        : 0;

  const taxRatePercent = useMemo(
    () =>
      getTaxRatePercentForInvoiceCatalog(
        taxCatalog,
        effectiveTaxId,
        staleTaxSnapshot,
      ),
    [taxCatalog, effectiveTaxId, staleTaxSnapshot],
  );

  const formatMoney = (amount: number) =>
    formatNumber(round2(amount), {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const financials = useMemo(
    () =>
      computeInvoiceFinancialSummary({
        subtotal: serviceSubtotal,
        showDiscount,
        discountType,
        discountAmount,
        showTax: showTaxSection && effectiveTaxId > 0,
        taxRatePercent,
      }),
    [
      serviceSubtotal,
      showDiscount,
      discountType,
      discountAmount,
      showTaxSection,
      effectiveTaxId,
      taxRatePercent,
    ],
  );

  const {
    subtotal,
    discountValue,
    taxAmount: taxComputed,
    total,
    invoiceBalance,
  } = financials;

  const selectedTaxName = useMemo(() => {
    if (effectiveTaxId <= 0) return undefined;
    const rate = taxCatalog.rates.find((t) => Number(t.id) === effectiveTaxId);
    if (rate?.name?.trim()) return rate.name.trim();
    const group = taxCatalog.groups.find((g) => Number(g.id) === effectiveTaxId);
    if (group?.name?.trim()) return group.name.trim();
    if (
      staleTaxSnapshot != null &&
      Number(staleTaxSnapshot.id) === effectiveTaxId
    ) {
      return staleTaxSnapshot.label.trim() || undefined;
    }
    return undefined;
  }, [effectiveTaxId, taxCatalog, staleTaxSnapshot]);

  const taxGroupItems = useMemo(() => {
    if (!showTaxSection || effectiveTaxId <= 0) return [];
    const taxJson = buildInvoiceTaxJson({
      selectedTaxId: effectiveTaxId,
      catalog: taxCatalog,
      savedTaxJson: staleTaxSnapshot?.savedTaxJson ?? null,
      taxRatePercent,
      taxRateName: selectedTaxName,
      totalTaxAmount: taxComputed,
    });
    if (taxJson?.is_group !== 1 || !taxJson.items?.length) return [];
    return taxJson.items;
  }, [
    showTaxSection,
    effectiveTaxId,
    taxCatalog,
    staleTaxSnapshot,
    taxRatePercent,
    selectedTaxName,
    taxComputed,
  ]);

  const taxSelectOptions = useMemo(() => {
    const opts: { value: string; text: string }[] = [];
    for (const t of taxCatalog.rates) {
      if (t.id == null) continue;
      const rate = getTaxRatePercentFromCatalog(taxCatalog, Number(t.id));
      const name = t.name?.trim() || String(t.id);
      const rateLabel =
        rate > 0
          ? ` (${formatNumber(rate, { maximumFractionDigits: 1 })}%)`
          : "";
      opts.push({ value: String(t.id), text: `${name}${rateLabel}` });
    }
    for (const g of taxCatalog.groups) {
      if (g.id == null) continue;
      const rate = combinedTaxGroupRatePercent(g, taxCatalog.rates);
      const name = g.name?.trim() || String(g.id);
      const rateLabel =
        rate > 0
          ? ` (${formatNumber(rate, { maximumFractionDigits: 1 })}%)`
          : "";
      opts.push({ value: String(g.id), text: `${name}${rateLabel}` });
    }
    return opts;
  }, [taxCatalog, formatNumber]);

  const handleAddTax = () => {
    setValue("show_tax", true, { shouldDirty: true });
    if (defaultTaxId > 0 && (!selectedTaxId || selectedTaxId <= 0)) {
      setValue("tax_amount", defaultTaxId, { shouldDirty: true });
    }
  };

  /** Keep form state aligned when section should show (catalog default or edit hydrate). */
  useEffect(() => {
    if (!showTaxSection) return;
    if (!showTax) {
      setValue("show_tax", true, { shouldDirty: false });
    }
    if (Number(selectedTaxId) <= 0 && defaultTaxId > 0) {
      setValue("tax_amount", defaultTaxId, { shouldDirty: false });
    }
  }, [showTaxSection, showTax, selectedTaxId, defaultTaxId, setValue]);

  return (
    <div id="invoice-financial-summary" className="flex w-full flex-col gap-3">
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
            setValue("discount_type", "2", { shouldDirty: true });
            setValue("discount_amount", 0, { shouldDirty: true });
          }}
        >
          {formatMessage({ id: "invoices.form.addDiscount" })}
        </button>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-base font-normal text-[#374151]">
              {formatMessage({ id: "invoices.detail.discount" })}
            </span>
            <button
              type="button"
              className="flex items-center gap-1 border-none bg-transparent p-0 text-sm text-[#6B7280] hover:text-[#111827]"
              onClick={() => {
                setValue("show_discount", false, { shouldDirty: true });
                setValue("discount_type", "0", { shouldDirty: true });
                setValue("discount_amount", 0, { shouldDirty: true });
              }}
            >
              <HiOutlineTrash className="size-4" aria-hidden />
              {formatMessage({ id: "invoices.form.removeDiscount" })}
            </button>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <Controller
              name="discount_type"
              control={control}
              render={({ field }) => (
                <SyncfusionSelect
                  id="invoice-discount-type"
                  label={formatMessage({ id: "invoices.form.discountType" })}
                  value={String(field.value ?? 0)}
                  dataSource={[
                    {
                      value: "2",
                      text: currency,
                    },
                    {
                      value: "1",
                      text: "%",
                    },
                  ]}
                  change={(e: { value?: string }) => {
                    const raw = (e as { value?: string })?.value ?? "";
                    field.onChange(raw);
                    setValue("discount_amount", 0, { shouldDirty: true });
                  }}
                  error={!!errors.discount_type}
                  fields={{ text: "text", value: "value" }}
                />
              )}
            />
            <Controller
              name="discount_amount"
              control={control}
              rules={{
                validate: (v) => {
                  if (!showDiscount) return true;
                  const n = Number(v);
                  if (!Number.isFinite(n) || n <= 0) {
                    return formatMessage({
                      id: "invoices.form.validation.discountRequired",
                    });
                  }
                  if (discountType === "1" && Number(v) >= 100) {
                    return formatMessage({
                      id: "invoices.form.validation.discountPercentMax",
                    });
                  }
                  if (discountType === "2" && Number(v) > subtotal) {
                    return formatMessage({
                      id: "invoices.form.validation.discountExceedsSubtotal",
                    });
                  }
                  return true;
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="invoice-discount"
                  type="number"
                  htmlAttributes={{
                    min: "0",
                    max:
                      discountType === "1"
                        ? "99.99"
                        : String(Math.max(0, serviceSubtotal)),
                    step: "0.01",
                  }}
                  label={
                    discountType === "1"
                      ? formatMessage({ id: "invoices.form.discountPercent" })
                      : formatMessage({ id: "invoices.form.discountAmount" })
                  }
                  value={String(field.value ?? 0)}
                  change={(e: { value?: string }) => {
                    const v = (e as { value?: string })?.value;
                    const n = v === "" || v == null ? 0 : Number(v);
                    field.onChange(Number.isFinite(n) ? n : 0);
                  }}
                  error={!!errors.discount_amount}
                />
              )}
            />
          </div>
          <ErrorMessage
            errors={errors}
            name="discount_amount"
            render={({ message }) => (
              <FieldErrorMessage
                message={message}
                className="mt-0"
                fieldName="discount_amount"
              />
            )}
          />
          {showDiscount && Number(discountAmount) > 0 ? (
            <p className="text-sm text-[#6B7280]">
              {formatMessage({ id: "invoices.form.discountComputedLabel" })}
              {discountType === "1"
                ? ` (${formatNumber(Number(discountAmount), { maximumFractionDigits: 2 })}%)`
                : ""}
              : {formatMoney(discountValue)}
            </p>
          ) : null}
        </div>
      )}

      <div className="flex flex-col gap-2">
      {!showTaxSection ? (
        <button
          type="button"
          className="w-fit border-none bg-transparent p-0 text-start text-sm font-medium text-[#111827] underline decoration-[#111827] underline-offset-2 hover:opacity-90"
          onClick={handleAddTax}
        >
          {formatMessage({ id: "invoices.form.addTax" })}
        </button>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-base font-normal text-[#374151]">
              {formatMessage({ id: "invoices.form.tax" })}
            </span>
            <button
              type="button"
              className="flex items-center gap-1 border-none bg-transparent p-0 text-sm text-[#6B7280] hover:text-[#111827]"
              onClick={() => {
                setValue("show_tax", false, { shouldDirty: true });
                setValue("tax_amount", 0, { shouldDirty: true });
              }}
            >
              <HiOutlineTrash className="size-4" aria-hidden />
              {formatMessage({ id: "invoices.form.removeTax" })}
            </button>
          </div>
          <Controller
            name="tax_amount"
            control={control}
            rules={{
              validate: (v) => {
                if (!showTaxSection) return true;
                const n = Number(v);
                if (!Number.isFinite(n) || n <= 0) {
                  return formatMessage({
                    id: "invoices.form.validation.taxRequired",
                  });
                }
                if (!taxCatalog) {
                  return formatMessage({
                    id: "invoices.form.validation.taxDetailsRequired",
                  });
                }
                const taxJson = buildInvoiceTaxJson({
                  selectedTaxId: n,
                  catalog: taxCatalog,
                  savedTaxJson: staleTaxSnapshot?.savedTaxJson ?? null,
                  taxRatePercent,
                  totalTaxAmount: taxComputed,
                });
                if (taxJson == null) {
                  return formatMessage({
                    id: "invoices.form.validation.taxDetailsRequired",
                  });
                }
                return true;
              },
            }}
            render={({ field }) => (
              <SearchableSelect
                id="invoice-tax"
                label={formatMessage({ id: "invoices.form.taxAmount" })}
                placeholder={formatMessage({
                  id: "invoices.form.taxAmountPlaceholder",
                })}
                searchPlaceholder={formatMessage({
                  id: "addRequest.searchPlaceholder",
                })}
                value={
                  field.value != null && Number(field.value) > 0
                    ? String(field.value)
                    : ""
                }
                onChange={(value) => {
                  const n = Number.parseInt(value, 10);
                  field.onChange(Number.isFinite(n) && n > 0 ? n : 0);
                  if (taxSelectOptions.some((o) => o.value === value)) {
                    onTaxSelectionFromList?.();
                  }
                }}
                options={taxSelectOptions}
                addNewLabel={formatMessage({
                  id: "invoices.form.createTaxType",
                })}
                onAddNew={() => setTaxModalOpen(true)}
                error={!!errors?.tax_amount}
                getSelectedText={(value) =>
                  resolveInvoiceSelectDisplayLabel(
                    value,
                    taxSelectOptions,
                    staleTaxSnapshot,
                  )
                }
              />
            )}
          />
          {taxGroupItems.length > 0 ? (
            <ul className="m-0 list-none space-y-1 ps-0 text-sm text-[#6B7280]">
              {taxGroupItems.map((item) => (
                <li key={item.id} className="flex flex-wrap items-baseline gap-x-1">
                  <span>{item.name.trim() || String(item.id)}</span>
                  <span>
                    (
                    {formatNumber(item.rate, { maximumFractionDigits: 1 })}
                    %)
                  </span>
                  <span className="tabular-nums">: {formatMoney(item.value)}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {showTaxSection && effectiveTaxId > 0 ? (
            <p className="text-sm text-[#6B7280]">
              {formatMessage({ id: "invoices.form.taxComputedLabel" })}
              {taxRatePercent > 0
                ? ` (${formatNumber(taxRatePercent, { maximumFractionDigits: 1 })}%)`
                : ""}
              : {formatMoney(taxComputed)}
            </p>
          ) : null}
          <TaxSectionFieldError errors={errors} />
        </div>
      )}
      </div>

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

      <AddInvoiceTaxModal
        isOpen={taxModalOpen}
        onClose={() => setTaxModalOpen(false)}
        onCreated={(taxId) => {
          setValue("tax_amount", taxId, { shouldDirty: true });
          setValue("show_tax", true, { shouldDirty: true });
          onTaxSelectionFromList?.();
        }}
      />
    </div>
  );
}
