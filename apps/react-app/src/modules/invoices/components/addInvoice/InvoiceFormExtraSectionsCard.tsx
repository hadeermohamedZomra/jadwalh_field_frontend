import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import {
  Controller,
  type Control,
  type UseFormGetValues,
  type UseFormSetValue,
  useWatch,
} from "react-hook-form";
import { FiPlus } from "react-icons/fi";
import { HiOutlineTrash } from "react-icons/hi2";
import type { AddInvoiceFormData } from "./constants";
import {
  CLIENT_MESSAGE_MAX_LENGTH,
  CONTRACT_MAX_LENGTH,
} from "./constants";

export interface InvoiceFormExtraSectionsCardProps {
  containerWidth: string;
  control: Control<AddInvoiceFormData>;
  setValue: UseFormSetValue<AddInvoiceFormData>;
  getValues: UseFormGetValues<AddInvoiceFormData>;
}

const textareaClassName =
  "min-h-[120px] w-full resize-y rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-3 text-sm text-[var(--color-text-primary)] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none placeholder:text-[#9CA3AF] focus:border-[#060606] focus:ring-0";

function RemovableTextCard({
  title,
  ariaRemove,
  children,
  onRemove,
}: {
  title: string;
  ariaRemove: string;
  children: ReactNode;
  onRemove: () => void;
}) {
  return (
    <div className="overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
      <div className="flex items-center justify-between gap-3 border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 py-3 md:px-6">
        <h2 className="m-0 text-lg font-semibold leading-7 text-[var(--color-text-primary)]">
          {title}
        </h2>
        <button
          type="button"
          className="flex shrink-0 items-center justify-center rounded p-1.5 text-[#6B7280] hover:bg-[#E5E7EB] hover:text-[#111827]"
          aria-label={ariaRemove}
          onClick={onRemove}
        >
          <HiOutlineTrash className="h-5 w-5" />
        </button>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

export function InvoiceFormExtraSectionsCard({
  containerWidth,
  control,
  setValue,
}: InvoiceFormExtraSectionsCardProps) {
  const { formatMessage } = useIntl();
  const showClientMessage = useWatch({
    control,
    name: "show_client_message_block",
  });
  const showContract = useWatch({
    control,
    name: "show_contract_block",
  });

  const showAddSectionBar = !showContract || !showClientMessage;

  const pillClassName =
    "inline-flex items-center cursor-pointer justify-center rounded-full border border-[#E5E7EB] bg-white px-4 py-1.5 text-sm font-medium text-[var(--color-text-primary)] shadow-sm transition-colors hover:bg-[#F9FAFB]";

  return (
    <div className={`${containerWidth} flex flex-col gap-4`}>
      {showAddSectionBar ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border-[0.5px] border-[#3C3C434A] bg-[#F3F4F6] px-4 py-3 md:gap-4 md:px-5">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-[var(--color-text-primary)]">
            <FiPlus className="h-4 w-4 text-[#374151]" aria-hidden />
            {formatMessage({ id: "invoices.form.addSection" })}
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 rounded-lg bg-[#E5E7EB]/70 p-1.5 sm:flex-initial">
            {!showContract ? (
              <button
                type="button"
                className={pillClassName}
                onClick={() => {
                  setValue("show_contract_block", true, { shouldDirty: true });
                }}
              >
                {formatMessage({ id: "invoices.detail.contractDisclaimer" })}
              </button>
            ) : null}
            {!showClientMessage ? (
              <button
                type="button"
                className={pillClassName}
                onClick={() => {
                  setValue("show_client_message_block", true, {
                    shouldDirty: true,
                  });
                }}
              >
                {formatMessage({ id: "invoices.detail.clientMessage" })}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {showClientMessage ? (
        <RemovableTextCard
          title={formatMessage({ id: "invoices.detail.clientMessage" })}
          ariaRemove={formatMessage({
            id: "invoices.form.removeClientMessageSection",
          })}
          onRemove={() => {
            setValue("show_client_message_block", false, { shouldDirty: true });
            setValue("client_message", "", { shouldDirty: true });
          }}
        >
          <Controller
            name="client_message"
            control={control}
            render={({ field }) => (
              <textarea
                id="invoice-client-message"
                {...field}
                value={field.value ?? ""}
                onChange={(e) =>
                  field.onChange(
                    e.target.value.slice(0, CLIENT_MESSAGE_MAX_LENGTH),
                  )
                }
                maxLength={CLIENT_MESSAGE_MAX_LENGTH}
                rows={5}
                placeholder={formatMessage({
                  id: "invoices.form.clientMessagePlaceholder",
                })}
                className={textareaClassName}
              />
            )}
          />
        </RemovableTextCard>
      ) : null}

      {showContract ? (
        <RemovableTextCard
          title={formatMessage({ id: "invoices.detail.contractDisclaimer" })}
          ariaRemove={formatMessage({ id: "invoices.form.removeContractSection" })}
          onRemove={() => {
            setValue("show_contract_block", false, { shouldDirty: true });
            setValue("contract_disclaimer", "", {
              shouldDirty: true,
            });
          }}
        >
          <Controller
            name="contract_disclaimer"
            control={control}
            render={({ field }) => (
              <textarea
                id="invoice-contract"
                {...field}
                value={field.value ?? ""}
                onChange={(e) =>
                  field.onChange(
                    e.target.value.slice(0, CONTRACT_MAX_LENGTH),
                  )
                }
                maxLength={CONTRACT_MAX_LENGTH}
                rows={5}
                placeholder={formatMessage({
                  id: "invoices.form.contractDisclaimerPlaceholder",
                })}
                className={textareaClassName}
              />
            )}
          />
        </RemovableTextCard>
      ) : null}
    </div>
  );
}
