import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { useIntl } from "react-intl";
import {
  FieldErrorMessage,
  FormLabel,
  SyncfusionDatePicker,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import type { AddReceiptVoucherFormData } from "../../types";
import {
  DESCRIPTION_MAX,
  VOUCHER_NUMBER_MAX,
  validateVoucherAmountValue,
} from "../../allocation";
import { ClientCardSelect } from "./ClientCardSelect";
import type { ClientCardOption } from "./clientCardOption";

export interface ReceiptVoucherDetailsCardProps {
  containerWidth: string;
  control: Control<AddReceiptVoucherFormData>;
  errors: FieldErrors<AddReceiptVoucherFormData>;
  clientOptions: ClientCardOption[];
  clientChangeWarning?: string | null;
  onConfirmClientChange?: () => void;
  onKeepClient?: () => void;
  onClientSelectAttempt: (nextClientId: string) => void;
}

export function ReceiptVoucherDetailsCard({
  containerWidth,
  control,
  errors,
  clientOptions,
  clientChangeWarning,
  onConfirmClientChange,
  onKeepClient,
  onClientSelectAttempt,
}: ReceiptVoucherDetailsCardProps) {
  const { formatMessage } = useIntl();

  return (
    <section
      className={`${containerWidth} mx-auto overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}
    >
      <div className="border-b border-[#E5E7EB] bg-[var(--color-bg-input)] px-4 py-3 md:px-6">
        <h2 className="m-0 text-sm font-semibold text-[#111827]">
          {formatMessage({ id: "receiptVouchers.form.detailsSection" })}
        </h2>
      </div>

      <div className="flex flex-col gap-5 px-4 py-4 md:px-6">
        {clientChangeWarning ? (
          <div
            className="rounded-lg border border-[#F59E0B] bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]"
            role="alert"
          >
            <p className="m-0 mb-3">{clientChangeWarning}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="rounded-lg bg-[#111827] px-3 py-1.5 text-sm text-white"
                onClick={onConfirmClientChange}
              >
                {formatMessage({ id: "receiptVouchers.form.confirmClientChange" })}
              </button>
              <button
                type="button"
                className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-sm text-[#111827]"
                onClick={onKeepClient}
              >
                {formatMessage({ id: "receiptVouchers.form.keepClient" })}
              </button>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-1">
            <Controller
              name="voucher_number"
              control={control}
              rules={{
                required: formatMessage({
                  id: "receiptVouchers.form.validation.voucherNumberRequired",
                }),
                maxLength: {
                  value: VOUCHER_NUMBER_MAX,
                  message: formatMessage(
                    {
                      id: "receiptVouchers.form.validation.voucherNumberMax",
                    },
                    { max: VOUCHER_NUMBER_MAX },
                  ),
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="rv-voucher-number"
                  label={formatMessage({
                    id: "receiptVouchers.form.voucherNumber",
                  })}
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange(e.value ?? "")
                  }
                  placeholder={formatMessage({
                    id: "receiptVouchers.form.voucherNumberPlaceholder",
                  })}
                  maxLength={VOUCHER_NUMBER_MAX}
                  error={!!errors.voucher_number}
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="voucher_number"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-0" />
              )}
            />
          </div>

          <div className="flex flex-col gap-1">
            <Controller
              name="client_id"
              control={control}
              rules={{
                required: formatMessage({
                  id: "receiptVouchers.form.validation.clientRequired",
                }),
              }}
              render={({ field }) => (
                <ClientCardSelect
                  id="rv-client"
                  label={formatMessage({ id: "receiptVouchers.form.client" })}
                  placeholder={formatMessage({
                    id: "receiptVouchers.form.clientPlaceholder",
                  })}
                  value={field.value}
                  options={clientOptions}
                  error={!!errors.client_id}
                  onChange={(next) => {
                    if (next === field.value) return;
                    onClientSelectAttempt(next);
                  }}
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="client_id"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-0" />
              )}
            />
          </div>

          <div className="flex flex-col gap-1 md:col-span-2">
            <Controller
              name="description"
              control={control}
              rules={{
                maxLength: {
                  value: DESCRIPTION_MAX,
                  message: formatMessage(
                    { id: "receiptVouchers.form.validation.descriptionMax" },
                    { max: DESCRIPTION_MAX },
                  ),
                },
              }}
              render={({ field }) => (
                <div className="flex w-full flex-col">
                  <FormLabel htmlFor="rv-description">
                    {formatMessage({
                      id: "receiptVouchers.form.description",
                    })}
                  </FormLabel>
                  <textarea
                    id="rv-description"
                    {...field}
                    value={field.value ?? ""}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value.slice(0, DESCRIPTION_MAX),
                      )
                    }
                    maxLength={DESCRIPTION_MAX}
                    rows={4}
                    placeholder={formatMessage({
                      id: "receiptVouchers.form.descriptionPlaceholder",
                    })}
                    className={`min-h-[96px] w-full resize-y rounded-lg border bg-[#F9FAFB] px-3 py-3 text-sm text-[#374151] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none placeholder:text-[#9CA3AF] focus:border-[#060606] focus:ring-0 ${
                      errors.description
                        ? "border-[#f87171]"
                        : "border-[#D1D5DB]"
                    }`}
                  />
                </div>
              )}
            />
            <ErrorMessage
              errors={errors}
              name="description"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-0" />
              )}
            />
          </div>

          <div className="flex flex-col gap-1">
            <Controller
              name="issued_date"
              control={control}
              rules={{
                required: formatMessage({
                  id: "receiptVouchers.form.validation.issueDateRequired",
                }),
              }}
              render={({ field }) => (
                <SyncfusionDatePicker
                  id="rv-issue-date"
                  label={formatMessage({
                    id: "receiptVouchers.form.issueDate",
                  })}
                  value={field.value}
                  change={(iso) => field.onChange(iso)}
                  placeholder={formatMessage({
                    id: "receiptVouchers.form.issueDatePlaceholder",
                  })}
                  error={!!errors.issued_date}
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="issued_date"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-0" />
              )}
            />
          </div>

          <div className="flex flex-col gap-1">
            <Controller
              name="voucher_amount"
              control={control}
              rules={{
                validate: (value) => {
                  const key = validateVoucherAmountValue(value ?? "");
                  if (!key) return true;
                  return formatMessage({
                    id: `receiptVouchers.form.validation.${key}`,
                  });
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  id="rv-voucher-amount"
                  label={formatMessage({
                    id: "receiptVouchers.form.voucherAmount",
                  })}
                  type="number"
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange(e.value ?? "")
                  }
                  placeholder={formatMessage({
                    id: "receiptVouchers.form.voucherAmountPlaceholder",
                  })}
                  htmlAttributes={{ step: "0.01", min: "0" }}
                  error={!!errors.voucher_amount}
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="voucher_amount"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-0" />
              )}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
