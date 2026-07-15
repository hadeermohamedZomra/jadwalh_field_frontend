import { useMemo, useState, type ReactNode } from "react";
import { useIntl } from "react-intl";
import {
  Controller,
  type Control,
  type FieldErrors,
  type UseFormSetValue,
  useWatch,
} from "react-hook-form";
import {
  FieldErrorMessage,
  SearchableSelect,
  SyncfusionInput,
  SyncfusionSelect,
} from "@jadwalh-field/ui";
import { HiOutlineTrash } from "react-icons/hi2";
import { useSelector } from "react-redux";
import {
  computeInvoiceFinancialSummary,
  getTaxRatePercentForInvoiceCatalog,
  getTaxRatePercentFromCatalog,
} from "@/modules/invoices/invoice-financial-summary";
import {
  resolveInvoiceTaxGroupDisplayItems,
} from "@/modules/invoices/invoice-tax-details";
import {
  resolveInvoiceTaxSelectDisplayLabel,
  type InvoiceSelectSnapshot,
} from "@/modules/invoices/invoice-show-snapshots";
import { combinedTaxGroupRatePercent } from "@/modules/settings/components/companyProfile/taxFormNormalize";
import { AddInvoiceTaxModal } from "@/modules/invoices/components/addInvoice/AddInvoiceTaxModal";
import { useGetTaxCatalog } from "@/services/settings-service";
import { getProfileData } from "@/store/profile.slice";
import { getEnumsData } from "@/store/enums.slice";
import { resolveProfileCurrencyDisplay } from "@/utils/profile-currency";
import { computeRequiredDepositAmount } from "@/modules/quotes/deposit-payment-schedule/calculations";
import {
  isDepositOnlyMode,
  isPaymentScheduleMode,
} from "@/modules/quotes/deposit-payment-schedule/deposit-payment-schedule-enums";
import type { DepositPaymentConfig } from "@/modules/quotes/deposit-payment-schedule/types";
import type { DepositValidationResult } from "@/modules/quotes/deposit-payment-schedule/validation";
import { DepositPaymentScheduleModal } from "./DepositPaymentScheduleModal";
import { PaymentScheduleSummaryCard } from "./PaymentScheduleSummaryCard";
import type { AddQuoteFormData } from "./constants";

export interface QuoteFormFinancialSummaryCardProps {
  control: Control<AddQuoteFormData>;
  errors: FieldErrors<AddQuoteFormData>;
  setValue: UseFormSetValue<AddQuoteFormData>;
  serviceSubtotal: number;
  staleTaxSnapshot?: InvoiceSelectSnapshot | null;
  isTaxSectionOpen: boolean;
  onTaxSelectionFromList?: () => void;
  onOpenTaxSection: () => void;
  onCloseTaxSection: () => void;
  depositPaymentConfig: DepositPaymentConfig | null;
  onDepositPaymentConfigChange: (config: DepositPaymentConfig | null) => void;
  depositScheduleErrorResult?: DepositValidationResult | null;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function FinancialSummaryAmountRow({
  label,
  amount,
  formatMoney,
  labelClassName = "text-base font-normal text-[#374151]",
  amountClassName = "text-base font-semibold text-[#111827]",
}: {
  label: ReactNode;
  amount: number;
  formatMoney: (amount: number) => string;
  labelClassName?: string;
  amountClassName?: string;
}) {
  return (
    <div className="flex w-full items-baseline justify-between gap-8">
      <span className={`min-w-0 shrink ${labelClassName}`}>{label}</span>
      <span className={`shrink-0 text-end tabular-nums ${amountClassName}`}>
        {formatMoney(amount)}
      </span>
    </div>
  );
}

export function QuoteFormFinancialSummaryCard({
  control,
  errors,
  setValue,
  serviceSubtotal,
  staleTaxSnapshot = null,
  isTaxSectionOpen,
  onTaxSelectionFromList,
  onOpenTaxSection,
  onCloseTaxSection,
  depositPaymentConfig,
  onDepositPaymentConfigChange,
  depositScheduleErrorResult,
}: QuoteFormFinancialSummaryCardProps) {
  const { data: taxCatalog = { rates: [], groups: [] } } = useGetTaxCatalog();
  const { formatMessage, formatNumber, locale } = useIntl();
  const [taxModalOpen, setTaxModalOpen] = useState(false);
  const [taxModalKey, setTaxModalKey] = useState(0);
  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const profileData = useSelector(getProfileData);
  const enumsState = useSelector(getEnumsData);
  const enums = enumsState?.enums as Record<string, unknown> | undefined;
  const currency = resolveProfileCurrencyDisplay(profileData?.currency, locale);
  const isRTL = locale === "ar";

  const showDiscount = useWatch({ control, name: "show_discount" });
  const discountType = useWatch({ control, name: "discount_type" }) ?? "0";
  const discountAmount = useWatch({ control, name: "discount_amount" }) ?? 0;
  const selectedTaxId = useWatch({ control, name: "tax_amount" }) ?? 0;
  const effectiveTaxId =
    isTaxSectionOpen && Number(selectedTaxId) > 0 ? Number(selectedTaxId) : 0;

  const taxRatePercent = useMemo(
    () =>
      getTaxRatePercentForInvoiceCatalog(
        taxCatalog,
        effectiveTaxId,
        staleTaxSnapshot,
      ),
    [taxCatalog, effectiveTaxId, staleTaxSnapshot],
  );

  const financials = useMemo(
    () =>
      computeInvoiceFinancialSummary({
        subtotal: serviceSubtotal,
        showDiscount,
        discountType,
        discountAmount,
        showTax: isTaxSectionOpen && effectiveTaxId > 0,
        taxRatePercent,
      }),
    [
      serviceSubtotal,
      showDiscount,
      discountType,
      discountAmount,
      isTaxSectionOpen,
      effectiveTaxId,
      taxRatePercent,
    ],
  );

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
    if (!isTaxSectionOpen || effectiveTaxId <= 0) return [];
    return resolveInvoiceTaxGroupDisplayItems({
      selectedTaxId: effectiveTaxId,
      catalog: taxCatalog,
      savedTaxJson: staleTaxSnapshot?.savedTaxJson ?? null,
      taxRatePercent,
      taxRateName: selectedTaxName,
      totalTaxAmount: financials.taxAmount,
    });
  }, [
    isTaxSectionOpen,
    effectiveTaxId,
    taxCatalog,
    staleTaxSnapshot,
    taxRatePercent,
    selectedTaxName,
    financials.taxAmount,
  ]);

  const taxSelectOptions = useMemo(() => {
    const options: { value: string; text: string }[] = [];
    for (const t of taxCatalog.rates) {
      if (t.id == null) continue;
      const rate = getTaxRatePercentFromCatalog(taxCatalog, Number(t.id));
      const name = t.name?.trim() || String(t.id);
      const rateLabel =
        rate > 0
          ? ` (${formatNumber(rate, { maximumFractionDigits: 0 })}%)`
          : "";
      options.push({ value: String(t.id), text: `${name}${rateLabel}` });
    }
    for (const g of taxCatalog.groups) {
      if (g.id == null) continue;
      const rate = combinedTaxGroupRatePercent(g, taxCatalog.rates);
      const name = g.name?.trim() || String(g.id);
      const rateLabel =
        rate > 0
          ? ` (${formatNumber(rate, { maximumFractionDigits: 0 })}%)`
          : "";
      options.push({ value: String(g.id), text: `${name}${rateLabel}` });
    }
    return options;
  }, [taxCatalog, formatNumber]);

  const formatMoney = (amount: number) =>
    formatNumber(round2(amount), {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const formatMoneyWithCurrency = (amount: number) =>
    `${formatMoney(amount)} ${currency}`;

  const requiredDepositAmount = useMemo(() => {
    if (!depositPaymentConfig) return null;
    const amount = computeRequiredDepositAmount(
      depositPaymentConfig,
      financials.total,
      enums,
    );
    if (amount <= 0) return null;
    return amount;
  }, [depositPaymentConfig, financials.total, enums]);

  const showRequiredDepositRow = useMemo(() => {
    if (!depositPaymentConfig) return false;
    if (isDepositOnlyMode(depositPaymentConfig.mode, enums)) return true;
    if (
      isPaymentScheduleMode(depositPaymentConfig.mode, enums) &&
      depositPaymentConfig.isDepositRequired
    ) {
      return requiredDepositAmount != null && requiredDepositAmount > 0;
    }
    return false;
  }, [depositPaymentConfig, enums, requiredDepositAmount]);

  const showPaymentScheduleCard = useMemo(() => {
    if (!depositPaymentConfig) return false;
    return isPaymentScheduleMode(depositPaymentConfig.mode, enums);
  }, [depositPaymentConfig, enums]);

  const handleDeleteDeposit = () => {
    onDepositPaymentConfigChange(null);
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <FinancialSummaryAmountRow
        label={formatMessage({ id: "invoices.detail.subtotal" })}
        amount={financials.subtotal}
        formatMoney={formatMoney}
      />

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
              className="flex h-[16px] items-center gap-1 border-none bg-transparent p-0 text-sm text-[#6B7280] hover:text-[#111827]"
              onClick={() => {
                setValue("show_discount", false, { shouldDirty: true });
                setValue("discount_type", "0", { shouldDirty: true });
                setValue("discount_amount", 0, { shouldDirty: true });
              }}
            >
              <HiOutlineTrash className="size-4" aria-hidden />
              <span className={`text-sm leading-[16px] text-[#111827] ${!isRTL ? "pt-1" : ""}`}>
                {formatMessage({ id: "invoices.form.removeDiscount" })}
              </span>
            </button>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <Controller
              name="discount_type"
              control={control}
              render={({ field }) => (
                <SyncfusionSelect
                  id="quote-discount-type"
                  label={formatMessage({ id: "invoices.form.discountType" })}
                  value={String(field.value ?? 0)}
                  dataSource={[
                    { value: "2", text: currency },
                    { value: "1", text: "%" },
                  ]}
                  change={(e: { value?: string }) => {
                    const raw = e?.value ?? "";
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
                  if (discountType === "2" && Number(v) > financials.subtotal) {
                    return formatMessage({
                      id: "invoices.form.validation.discountExceedsSubtotal",
                    });
                  }
                  return true;
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="quote-discount"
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
                    const value = e?.value;
                    const next = value === "" || value == null ? 0 : Number(value);
                    field.onChange(Number.isFinite(next) ? next : 0);
                  }}
                  error={!!errors.discount_amount}
                />
              )}
            />
          </div>
          {errors.discount_amount?.message ? (
            <FieldErrorMessage
              message={String(errors.discount_amount.message)}
              className="mt-0"
              fieldName="discount_amount"
            />
          ) : null}
          <FinancialSummaryAmountRow
            label={
              <>
                {formatMessage({ id: "invoices.form.discountComputedLabel" })}
                {discountType === "1" && Number(discountAmount) > 0
                  ? ` (${formatNumber(Number(discountAmount), {
                      maximumFractionDigits: 2,
                    })}%)`
                  : ""}
              </>
            }
            amount={financials.discountValue}
            formatMoney={formatMoney}
          />
        </div>
      )}

      <div className="flex flex-col gap-2">
        {!isTaxSectionOpen ? (
          <button
            type="button"
            className="w-fit border-none bg-transparent p-0 text-start text-sm font-medium text-[#111827] underline decoration-[#111827] underline-offset-2 hover:opacity-90"
            onClick={onOpenTaxSection}
          >
            {formatMessage({ id: "invoices.form.addTax" })}
          </button>
        ) : null}

        {isTaxSectionOpen ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-base font-normal text-[#374151]">
                {formatMessage({ id: "invoices.form.tax" })}
              </span>
              <button
                type="button"
                className="flex items-center gap-1 border-none bg-transparent p-0 text-sm text-[#6B7280] hover:text-[#111827]"
                onClick={onCloseTaxSection}
              >
                <HiOutlineTrash className="size-4" aria-hidden />
                <span className={`text-sm leading-[16px] text-[#111827] ${!isRTL ? "pt-1" : ""}`}>
                  {formatMessage({ id: "invoices.form.removeTax" })}
                </span>
              </button>
            </div>
            <Controller
              name="tax_amount"
              control={control}
              render={({ field }) => (
                <SearchableSelect
                  id="quote-tax"
                  dropdownPlacement="inline"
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
                    if (value && taxSelectOptions.some((option) => option.value === value)) {
                      onTaxSelectionFromList?.();
                    }
                  }}
                  options={taxSelectOptions}
                  addNewLabel={formatMessage({
                    id: "invoices.form.createTaxType",
                  })}
                  onAddNew={() => {
                    setTaxModalKey((key) => key + 1);
                    setTaxModalOpen(true);
                  }}
                  getSelectedText={(value) =>
                    resolveInvoiceTaxSelectDisplayLabel(
                      value,
                      taxSelectOptions,
                      staleTaxSnapshot,
                      (rate) =>
                        formatNumber(rate, { maximumFractionDigits: 0 }),
                    )
                  }
                />
              )}
            />
            {taxGroupItems.length > 0 ? (
              <div className="flex flex-col gap-1 ps-3">
                {taxGroupItems.map((item) => (
                  <FinancialSummaryAmountRow
                    key={item.id}
                    label={
                      <>
                        {item.name.trim() || String(item.id)}
                        {item.rate > 0
                          ? ` (${formatNumber(item.rate, {
                              maximumFractionDigits: 0,
                            })}%)`
                          : ""}
                      </>
                    }
                    amount={item.value}
                    formatMoney={formatMoney}
                    labelClassName="text-sm font-normal text-[#6B7280]"
                    amountClassName="text-sm font-medium text-[#374151]"
                  />
                ))}
              </div>
            ) : null}
            {effectiveTaxId > 0 ? (
              <FinancialSummaryAmountRow
                label={
                  <>
                    {formatMessage({ id: "invoices.form.taxComputedLabel" })}
                    {taxRatePercent > 0
                      ? ` (${formatNumber(taxRatePercent, {
                          maximumFractionDigits: 0,
                        })}%)`
                      : ""}
                  </>
                }
                amount={financials.taxAmount}
                formatMoney={formatMoney}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="my-1 border-t border-[#E5E7EB]" />

      <FinancialSummaryAmountRow
        label={formatMessage({ id: "invoices.detail.total" })}
        amount={financials.total}
        formatMoney={formatMoney}
        labelClassName="text-base font-semibold text-[#111827]"
        amountClassName="text-base font-bold text-[#111827]"
      />

      {depositScheduleErrorResult != null ? (
        <FieldErrorMessage
          message={
            depositScheduleErrorResult.messageValues?.total === "__TOTAL__"
              ? formatMessage(
                  { id: depositScheduleErrorResult.messageId },
                  { total: formatMoney(financials.total) },
                )
              : formatMessage({ id: depositScheduleErrorResult.messageId })
          }
          className="mt-0"
        />
      ) : null}

      {!depositPaymentConfig ? (
        <button
          type="button"
          className="w-fit border-none bg-transparent p-0 text-start text-sm font-medium text-[#111827] underline decoration-[#111827] underline-offset-2 hover:opacity-90"
          onClick={() => setDepositModalOpen(true)}
        >
          {formatMessage({ id: "quotes.form.depositSchedule.addLink" })}
        </button>
      ) : null}

      {showRequiredDepositRow && requiredDepositAmount != null ? (
        <>
          <div className="my-1 border-t border-[#E5E7EB]" />
          <div className="flex w-full items-center justify-between gap-4">
            <button
              type="button"
              className="border-none bg-transparent p-0 text-start text-base font-normal text-[#111827] underline decoration-[#111827] underline-offset-2 hover:opacity-90"
              onClick={() => setDepositModalOpen(true)}
            >
              {formatMessage({ id: "quotes.form.depositSchedule.requiredDeposit" })}
            </button>
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-base font-semibold tabular-nums text-[#111827]">
                {formatMoneyWithCurrency(requiredDepositAmount)}
              </span>
              <button
                type="button"
                className="flex size-8 items-center justify-center border-none bg-transparent p-0 text-[#DC2626] hover:opacity-80"
                onClick={handleDeleteDeposit}
                aria-label={formatMessage({ id: "quotes.form.depositSchedule.delete" })}
              >
                <HiOutlineTrash className="size-4" />
              </button>
            </div>
          </div>
        </>
      ) : null}

      {showPaymentScheduleCard && depositPaymentConfig ? (
        <PaymentScheduleSummaryCard
          config={depositPaymentConfig}
          jobTotal={financials.total}
          onEdit={() => setDepositModalOpen(true)}
        />
      ) : null}

      <DepositPaymentScheduleModal
        isOpen={depositModalOpen}
        savedConfig={depositPaymentConfig}
        jobTotal={financials.total}
        onClose={() => setDepositModalOpen(false)}
        onSave={(config) => {
          onDepositPaymentConfigChange(config);
          setDepositModalOpen(false);
        }}
        onDelete={handleDeleteDeposit}
      />

      <AddInvoiceTaxModal
        key={taxModalKey}
        isOpen={taxModalOpen}
        onClose={() => setTaxModalOpen(false)}
        onCreated={(taxId) => {
          if (!isTaxSectionOpen) {
            onOpenTaxSection();
          }
          setValue("tax_amount", taxId, {
            shouldDirty: true,
            shouldValidate: false,
          });
          onTaxSelectionFromList?.();
        }}
      />
    </div>
  );
}
