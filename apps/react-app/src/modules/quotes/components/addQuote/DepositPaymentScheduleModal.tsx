import { useLayoutEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { RadioButtonComponent } from "@syncfusion/ej2-react-buttons";
import {
  FieldErrorMessage,
  Modal,
  SyncfusionButton,
  SyncfusionCheckbox,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import { FiPlus } from "react-icons/fi";
import { HiOutlineTrash } from "react-icons/hi2";
import { getEnumsData } from "@/store/enums.slice";
import { getProfileData } from "@/store/profile.slice";
import { resolveProfileCurrencyDisplay } from "@/utils/profile-currency";
import {
  computePercentageFromMonetaryAmount,
  computeRowMonetaryTotal,
  computeScheduleAllocation,
  createDefaultScheduleRow,
  paymentPlaceholder,
} from "@/modules/quotes/deposit-payment-schedule/calculations";
import {
  buildModeRadioOptions,
  buildValueTypePillOptions,
  isDepositOnlyMode,
  isPaymentScheduleMode,
  isPercentageValueType,
  resolvePaymentScheduleModeValues,
} from "@/modules/quotes/deposit-payment-schedule/deposit-payment-schedule-enums";
import type { DepositPaymentConfig } from "@/modules/quotes/deposit-payment-schedule/types";
import {
  configToDraft,
  createDepositOnlyModeDraft,
  createEmptyDraft,
  createScheduleModeDraft,
  draftToConfig,
  validateDepositDraft,
} from "@/modules/quotes/deposit-payment-schedule/validation";
import {
  DepositValueTypeToggle,
} from "./DepositValueTypeToggle";

export interface DepositPaymentScheduleModalProps {
  isOpen: boolean;
  savedConfig: DepositPaymentConfig | null;
  jobTotal: number;
  onClose: () => void;
  onSave: (config: DepositPaymentConfig) => void;
  onDelete: () => void;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function DepositPaymentScheduleModal({
  isOpen,
  savedConfig,
  jobTotal,
  onClose,
  onSave,
  onDelete,
}: DepositPaymentScheduleModalProps) {
  const { formatMessage, formatNumber, locale } = useIntl();
  const profileData = useSelector(getProfileData);
  const enumsState = useSelector(getEnumsData);
  const enums = enumsState?.enums as Record<string, unknown> | undefined;
  const currency = resolveProfileCurrencyDisplay(profileData?.currency, locale);

  const [draft, setDraft] = useState(() => createEmptyDraft(enums));
  const [modeError, setModeError] = useState<string | null>(null);
  const [valueError, setValueError] = useState<string | null>(null);
  const [scheduleBannerError, setScheduleBannerError] = useState<string | null>(
    null,
  );

  const modeOptions = useMemo(
    () => buildModeRadioOptions(enums),
    [enums],
  );
  const valueTypeOptions = useMemo(
    () => buildValueTypePillOptions(enums, currency),
    [enums, currency],
  );
  const modeValues = useMemo(
    () => resolvePaymentScheduleModeValues(enums),
    [enums],
  );

  const formatMoney = (amount: number) =>
    `${formatNumber(round2(amount), {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${currency}`;

  useLayoutEffect(() => {
    if (!isOpen) {
      setModeError(null);
      setValueError(null);
      setScheduleBannerError(null);
      return;
    }
    setDraft(configToDraft(savedConfig, enums));
    setModeError(null);
    setValueError(null);
    setScheduleBannerError(null);
  }, [isOpen, savedConfig, enums]);

  const allocation = useMemo(() => {
    if (draft.mode == null || !isPaymentScheduleMode(draft.mode, enums)) {
      return null;
    }
    const config = draftToConfig(draft);
    if (!config) return null;
    return computeScheduleAllocation(config, jobTotal, enums);
  }, [draft, jobTotal, enums]);

  const handleModeChange = (nextMode: number) => {
    if (nextMode === modeValues.depositOnly) {
      setDraft(createDepositOnlyModeDraft(enums));
    } else if (nextMode === modeValues.paymentSchedule) {
      setDraft(createScheduleModeDraft(enums));
    }
    setModeError(null);
    setValueError(null);
    setScheduleBannerError(null);
  };

  const handleValueTypeChange = (nextType: string) => {
    const parsed = Number.parseInt(nextType, 10);
    if (!Number.isFinite(parsed)) return;
    setDraft((prev) => ({
      ...prev,
      valueType: parsed,
      value: 0,
      rows: prev.rows.map((row) => ({ ...row, value: 0 })),
    }));
    setValueError(null);
    setScheduleBannerError(null);
  };

  const handleSave = () => {
    const result = validateDepositDraft(draft, jobTotal, enums);
    if (result) {
      const formattedTotal = formatMoney(jobTotal);
      const message =
        result.messageValues?.total === "__TOTAL__"
          ? formatMessage(
              { id: result.messageId },
              { total: formattedTotal },
            )
          : formatMessage({ id: result.messageId });

      if (result.field === "mode") {
        setModeError(message);
      } else if (result.field === "value") {
        setValueError(message);
      } else if (result.field === "schedule") {
        setScheduleBannerError(message);
      }
      return;
    }

    const config = draftToConfig(draft);
    if (!config) return;
    onSave(config);
  };

  const handleDelete = () => {
    onDelete();
    onClose();
  };

  const showDepositOnly =
    draft.mode != null && isDepositOnlyMode(draft.mode, enums);
  const showSchedule =
    draft.mode != null && isPaymentScheduleMode(draft.mode, enums);
  const isPercentage = isPercentageValueType(draft.valueType, enums);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({ id: "quotes.form.depositSchedule.title" })}
      maxWidth="520px"
      className="deposit-payment-schedule-modal"
      closeButtonLabel={formatMessage({ id: "quotes.form.depositSchedule.cancel" })}
    >
      <div className="flex flex-col gap-4 py-1">
        {scheduleBannerError ? (
          <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">
            {scheduleBannerError}
          </div>
        ) : null}

        <div className="flex flex-col gap-1">
          {modeOptions.map((option) => {
            const modeNum = Number.parseInt(option.value, 10);
            const selected = draft.mode === modeNum;
            return (
              <div key={option.value} className="flex flex-col gap-2">
                <label
                  className="flex cursor-pointer items-start gap-3 py-1"
                  onClick={() => handleModeChange(modeNum)}
                >
                  <div className="deposit-payment-radio mt-0.5">
                    <RadioButtonComponent
                      name="deposit-payment-mode"
                      value={option.value}
                      checked={selected}
                      change={() => handleModeChange(modeNum)}
                    />
                  </div>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm font-medium text-[#111827]">
                      {formatMessage({ id: option.titleId })}
                    </span>
                    <span className="text-sm text-[#6B7280]">
                      {formatMessage({ id: option.subtitleId })}
                    </span>
                  </span>
                </label>

                {selected && showDepositOnly ? (
                  <div className="ms-8 flex flex-col gap-2">
                    <div className="flex flex-wrap items-end gap-3">
                      <DepositValueTypeToggle
                        valueType={draft.valueType}
                        options={valueTypeOptions}
                        onValueTypeChange={handleValueTypeChange}
                      />
                      <div className="min-w-[140px] flex-1">
                        <SyncfusionInput
                          id="deposit-only-value"
                          type="number"
                          htmlAttributes={{
                            min: "0",
                            max: isPercentage ? "100" : String(jobTotal),
                            step: "0.01",
                          }}
                          value={String(draft.value)}
                          change={(e: { value?: string }) => {
                            const raw = e?.value ?? "";
                            const next =
                              raw === "" ? 0 : Number.parseFloat(raw);
                            setDraft((prev) => ({
                              ...prev,
                              value: Number.isFinite(next) ? next : 0,
                            }));
                            setValueError(null);
                          }}
                          error={!!valueError}
                          placeholder={
                            isPercentage
                              ? formatMessage({
                                  id: "quotes.form.depositSchedule.zeroPercent",
                                })
                              : formatMessage(
                                  {
                                    id: "quotes.form.depositSchedule.zeroFixed",
                                  },
                                  { currency },
                                )
                          }
                        />
                      </div>
                    </div>
                    {valueError ? (
                      <FieldErrorMessage message={valueError} className="mt-0" />
                    ) : null}
                  </div>
                ) : null}

                {selected && showSchedule ? (
                  <div className="ms-8 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-sm text-[#374151]">
                        {formatMessage({
                          id: "quotes.form.depositSchedule.splitPaymentsBy",
                        })}
                      </span>
                      <DepositValueTypeToggle
                        valueType={draft.valueType}
                        options={valueTypeOptions}
                        onValueTypeChange={handleValueTypeChange}
                      />
                    </div>

                    <div className="max-h-[280px] overflow-y-auto">
                      <div
                        className={`grid gap-2 pb-2 ${
                          isPercentage
                            ? "grid-cols-[minmax(80px,1fr)_minmax(120px,1.5fr)_minmax(100px,1fr)_auto]"
                            : "grid-cols-[minmax(140px,1.5fr)_minmax(100px,1fr)_auto]"
                        }`}
                      >
                        {isPercentage ? (
                          <span className="text-xs font-medium uppercase tracking-wide text-[#9CA3AF]">
                            {formatMessage({
                              id: "quotes.form.depositSchedule.amount",
                            })}
                          </span>
                        ) : null}
                        <span className="text-xs font-medium uppercase tracking-wide text-[#9CA3AF]">
                          {formatMessage({
                            id: "quotes.form.depositSchedule.description",
                          })}
                        </span>
                        <span className="text-xs font-medium uppercase tracking-wide text-[#9CA3AF]">
                          {formatMessage({
                            id: "quotes.form.depositSchedule.total",
                          })}
                        </span>
                        <span className="w-8" />

                        {/* Payment 1 (top-level) */}
                        {isPercentage ? (
                          <SyncfusionInput
                            id="schedule-payment-1-amount"
                            type="number"
                            htmlAttributes={{ min: "0", max: "100", step: "0.01" }}
                            value={String(draft.value)}
                            change={(e: { value?: string }) => {
                              const raw = e?.value ?? "";
                              const next =
                                raw === "" ? 0 : Number.parseFloat(raw);
                              setDraft((prev) => ({
                                ...prev,
                                value: Number.isFinite(next) ? next : 0,
                              }));
                              setScheduleBannerError(null);
                            }}
                          />
                        ) : null}
                        <div className="flex flex-col gap-2">
                          <SyncfusionInput
                            id="schedule-payment-1-description"
                            value={draft.description}
                            placeholder={paymentPlaceholder(0)}
                            change={(e: { value?: string }) => {
                              setDraft((prev) => ({
                                ...prev,
                                description: e?.value ?? "",
                              }));
                            }}
                          />
                          <SyncfusionCheckbox
                            id="schedule-required-deposit"
                            label={formatMessage({
                              id: "quotes.form.depositSchedule.requiredQuoteDeposit",
                            })}
                            checked={draft.isDepositRequired}
                            change={(checked: boolean) => {
                              setDraft((prev) => ({
                                ...prev,
                                isDepositRequired: checked,
                              }));
                            }}
                          />
                        </div>
                        {isPercentage ? (
                          <SyncfusionInput
                            id="schedule-payment-1-total"
                            type="number"
                            htmlAttributes={{
                              min: "0",
                              max: String(jobTotal),
                              step: "0.01",
                            }}
                            value={String(
                              computeRowMonetaryTotal(
                                draft.value,
                                draft.valueType,
                                jobTotal,
                                enums,
                              ),
                            )}
                            change={(e: { value?: string }) => {
                              const raw = e?.value ?? "";
                              const next =
                                raw === "" ? 0 : Number.parseFloat(raw);
                              const pct = computePercentageFromMonetaryAmount(
                                Number.isFinite(next) ? next : 0,
                                jobTotal,
                              );
                              setDraft((prev) => ({
                                ...prev,
                                value: pct,
                              }));
                              setScheduleBannerError(null);
                            }}
                          />
                        ) : (
                          <SyncfusionInput
                            id="schedule-payment-1-total"
                            type="number"
                            htmlAttributes={{
                              min: "0",
                              max: String(jobTotal),
                              step: "0.01",
                            }}
                            value={String(draft.value)}
                            change={(e: { value?: string }) => {
                              const raw = e?.value ?? "";
                              const next =
                                raw === "" ? 0 : Number.parseFloat(raw);
                              setDraft((prev) => ({
                                ...prev,
                                value: Number.isFinite(next) ? next : 0,
                              }));
                              setScheduleBannerError(null);
                            }}
                          />
                        )}
                        <span className="w-8" />

                        {draft.rows.map((row, rowIndex) => {
                          const displayIndex = rowIndex + 1;
                          return (
                            <div
                              key={row.id}
                              className={`contents`}
                            >
                              {isPercentage ? (
                                <SyncfusionInput
                                  id={`schedule-row-${row.id}-amount`}
                                  type="number"
                                  htmlAttributes={{
                                    min: "0",
                                    max: "100",
                                    step: "0.01",
                                  }}
                                  value={String(row.value)}
                                  change={(e: { value?: string }) => {
                                    const raw = e?.value ?? "";
                                    const next =
                                      raw === "" ? 0 : Number.parseFloat(raw);
                                    setDraft((prev) => ({
                                      ...prev,
                                      rows: prev.rows.map((r) =>
                                        r.id === row.id
                                          ? {
                                              ...r,
                                              value: Number.isFinite(next)
                                                ? next
                                                : 0,
                                            }
                                          : r,
                                      ),
                                    }));
                                    setScheduleBannerError(null);
                                  }}
                                />
                              ) : null}
                              <SyncfusionInput
                                id={`schedule-row-${row.id}-description`}
                                value={row.description ?? ""}
                                placeholder={paymentPlaceholder(displayIndex)}
                                change={(e: { value?: string }) => {
                                  setDraft((prev) => ({
                                    ...prev,
                                    rows: prev.rows.map((r) =>
                                      r.id === row.id
                                        ? { ...r, description: e?.value ?? "" }
                                        : r,
                                    ),
                                  }));
                                }}
                              />
                              {isPercentage ? (
                                <SyncfusionInput
                                  id={`schedule-row-${row.id}-total`}
                                  type="number"
                                  htmlAttributes={{
                                    min: "0",
                                    max: String(jobTotal),
                                    step: "0.01",
                                  }}
                                  value={String(
                                    computeRowMonetaryTotal(
                                      row.value,
                                      draft.valueType,
                                      jobTotal,
                                      enums,
                                    ),
                                  )}
                                  change={(e: { value?: string }) => {
                                    const raw = e?.value ?? "";
                                    const next =
                                      raw === "" ? 0 : Number.parseFloat(raw);
                                    const pct =
                                      computePercentageFromMonetaryAmount(
                                        Number.isFinite(next) ? next : 0,
                                        jobTotal,
                                      );
                                    setDraft((prev) => ({
                                      ...prev,
                                      rows: prev.rows.map((r) =>
                                        r.id === row.id
                                          ? { ...r, value: pct }
                                          : r,
                                      ),
                                    }));
                                    setScheduleBannerError(null);
                                  }}
                                />
                              ) : (
                                <SyncfusionInput
                                  id={`schedule-row-${row.id}-total`}
                                  type="number"
                                  htmlAttributes={{
                                    min: "0",
                                    max: String(jobTotal),
                                    step: "0.01",
                                  }}
                                  value={String(row.value)}
                                  change={(e: { value?: string }) => {
                                    const raw = e?.value ?? "";
                                    const next =
                                      raw === "" ? 0 : Number.parseFloat(raw);
                                    setDraft((prev) => ({
                                      ...prev,
                                      rows: prev.rows.map((r) =>
                                        r.id === row.id
                                          ? {
                                              ...r,
                                              value: Number.isFinite(next)
                                                ? next
                                                : 0,
                                            }
                                          : r,
                                      ),
                                    }));
                                    setScheduleBannerError(null);
                                  }}
                                />
                              )}
                              <button
                                type="button"
                                className="flex h-9 w-8 items-center justify-center border-none bg-transparent p-0 text-[#DC2626] hover:opacity-80"
                                onClick={() => {
                                  setDraft((prev) => ({
                                    ...prev,
                                    rows: prev.rows.filter(
                                      (r) => r.id !== row.id,
                                    ),
                                  }));
                                  setScheduleBannerError(null);
                                }}
                                aria-label={formatMessage({
                                  id: "quotes.form.depositSchedule.delete",
                                })}
                              >
                                <HiOutlineTrash className="size-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-4 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F9FAFB]"
                      onClick={() => {
                        setDraft((prev) => ({
                          ...prev,
                          rows: [
                            ...prev.rows,
                            createDefaultScheduleRow(prev.rows.length + 1),
                          ],
                        }));
                      }}
                    >
                      <FiPlus className="size-4 text-[#059669]" />
                      {formatMessage({
                        id: "quotes.form.depositSchedule.addInvoice",
                      })}
                    </button>

                    {allocation ? (
                      <div className="rounded-lg bg-[#F3F4F6] px-4 py-3">
                        <div className="flex items-baseline justify-between gap-4">
                          <span className="text-sm text-[#374151]">
                            {formatMessage({
                              id: "quotes.form.depositSchedule.jobTotal",
                            })}
                          </span>
                          <span className="text-sm font-semibold tabular-nums text-[#111827]">
                            {formatMoney(jobTotal)}
                          </span>
                        </div>
                        <div className="mt-2 flex items-baseline justify-between gap-4">
                          <span
                            className={`text-sm ${
                              allocation.excess > 0
                                ? "text-[#DC2626]"
                                : "text-[#6B7280]"
                            }`}
                          >
                            {allocation.excess > 0
                              ? formatMessage({
                                  id: "quotes.form.depositSchedule.excess",
                                })
                              : formatMessage({
                                  id: "quotes.form.depositSchedule.remaining",
                                })}
                          </span>
                          <span
                            className={`text-sm tabular-nums ${
                              allocation.excess > 0
                                ? "font-medium text-[#DC2626]"
                                : "text-[#6B7280]"
                            }`}
                          >
                            {allocation.isPercentage
                              ? `${formatNumber(allocation.excess > 0 ? allocation.excess : allocation.remaining, {
                                  minimumFractionDigits: 0,
                                  maximumFractionDigits: 2,
                                })}%`
                              : formatMoney(
                                  allocation.excess > 0
                                    ? allocation.excess
                                    : allocation.remaining,
                                )}
                          </span>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        {modeError ? (
          <FieldErrorMessage message={modeError} className="mt-0" />
        ) : null}

        <div className="flex w-full items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4">
          {savedConfig ? (
            <button
              type="button"
              className="cursor-pointer rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm font-medium text-[#DC2626] shadow-sm hover:bg-[#FEF2F2]"
              onClick={handleDelete}
            >
              {formatMessage({ id: "quotes.form.depositSchedule.delete" })}
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center justify-end gap-2">
            <SyncfusionButton type="button" variant="outline" onClick={onClose}>
              {formatMessage({ id: "quotes.form.depositSchedule.cancel" })}
            </SyncfusionButton>
            <SyncfusionButton type="button" variant="primary" onClick={handleSave}>
              {formatMessage({ id: "quotes.form.depositSchedule.save" })}
            </SyncfusionButton>
          </div>
        </div>
      </div>

      <style>{`
        .deposit-payment-radio .e-radio-wrapper {
          display: block !important;
          width: 16px !important;
          height: 16px !important;
          flex-shrink: 0 !important;
        }
        .deposit-payment-radio .e-radio + label {
          width: 16px !important;
          height: 16px !important;
          min-height: 16px !important;
          padding: 0 !important;
          margin: 0 !important;
          display: block !important;
        }
        .deposit-payment-radio .e-radio + label .e-label {
          display: none !important;
        }
        .deposit-payment-radio .e-radio + label .e-ripple-container {
          display: none !important;
        }
        .e-dialog.custom-modal-dialog.deposit-payment-schedule-modal {
          height: auto !important;
          max-height: min(720px, calc(var(--app-viewport-height, 100vh) - 24px)) !important;
        }
        .e-dialog.custom-modal-dialog.deposit-payment-schedule-modal .e-dlg-content {
          height: auto !important;
          max-height: none !important;
          overflow: visible !important;
        }
      `}</style>
    </Modal>
  );
}
