import { forwardRef } from "react";
import { useIntl } from "react-intl";
import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { SyncfusionButton } from "@jadwalh-field/ui";

export interface ReceiptVoucherFormHeaderProps {
  isRTL: boolean;
  containerWidth: string;
  isEdit?: boolean;
  onBack: () => void;
  onSave: () => void;
  isSaving?: boolean;
}

export const ReceiptVoucherFormHeader = forwardRef<
  HTMLDivElement,
  ReceiptVoucherFormHeaderProps
>(function ReceiptVoucherFormHeader(
  { isRTL, containerWidth, isEdit = false, onBack, onSave, isSaving },
  ref,
) {
  const { formatMessage } = useIntl();

  return (
    <div
      ref={ref}
      className="sticky top-0 z-30 mb-4 flex w-full shrink-0 min-h-[64px] items-center justify-center border-b border-[#E5E7EB] bg-[#EEEEEE] md:px-6 pt-0"
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-3 ${containerWidth} min-w-0 py-4 md:py-0`}
      >
        <button
          type="button"
          className="flex min-w-0 shrink-0 items-center gap-2 border-none bg-transparent text-inherit"
          aria-label={formatMessage({ id: "addRequest.back" })}
          onClick={onBack}
        >
          {isRTL ? (
            <HiMiniArrowRight className="h-5 w-5 shrink-0 cursor-pointer text-[#111827]" />
          ) : (
            <HiMiniArrowLeft className="h-5 w-5 shrink-0 cursor-pointer text-[#111827]" />
          )}
          <span className="truncate text-[18px] font-semibold leading-[28px] text-[#111827]">
            {formatMessage({
              id: isEdit
                ? "receiptVouchers.form.pageTitleEdit"
                : "receiptVouchers.form.pageTitleNew",
            })}
          </span>
        </button>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <SyncfusionButton
            variant="outline"
            onClick={onBack}
            disabled={isSaving}
            className="min-w-[75px]"
          >
            {formatMessage({ id: "settings.cancel" })}
          </SyncfusionButton>
          <SyncfusionButton
            variant="primary"
            onClick={onSave}
            disabled={isSaving}
            className="client-form-header-primary-accent min-w-[88px]"
          >
            {isSaving
              ? formatMessage({ id: "addRequest.saving" })
              : formatMessage({ id: "receiptVouchers.form.save" })}
          </SyncfusionButton>
        </div>
      </div>
    </div>
  );
});

ReceiptVoucherFormHeader.displayName = "ReceiptVoucherFormHeader";
