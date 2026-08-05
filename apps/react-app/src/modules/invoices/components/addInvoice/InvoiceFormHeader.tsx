import { forwardRef } from "react";
import { useIntl } from "react-intl";
import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { SyncfusionButton } from "@jadwalh-field/ui";

export interface InvoiceFormHeaderProps {
  isRTL: boolean;
  containerWidth: string;
  isMobile?: boolean;
  onBack: () => void;
  onSaveDraft: () => void;
  onSend: () => void;
  onVerify: () => void;
  isSaving?: boolean;
  isEditMode?: boolean;
  titleKey?: string;
}

export const InvoiceFormHeader = forwardRef<
  HTMLDivElement,
  InvoiceFormHeaderProps
>(function InvoiceFormHeader(
  {
    isRTL,
    containerWidth,
    onBack,
    onSaveDraft,
    onSend,
    onVerify,
    isSaving,
    isEditMode,
    titleKey = "invoices.form.pageTitle",
  },
  ref,
) {
  const { formatMessage } = useIntl();

  return (
    <div
      ref={ref}
      className="sticky mb-4 top-0 z-30 flex w-full shrink-0 min-h-[64px] items-center justify-center border-b border-[#E5E7EB] bg-[#EEEEEE] md:px-6 pt-0"
    >
      <div
        className={`flex flex-col md:flex-row md:flex-wrap items-start md:items-center justify-between gap-2 ${containerWidth} min-w-0 py-4 md:py-0`}
      >
        <button
          type="button"
          className="flex min-w-0 shrink-0 gap-2 items-center border-none bg-transparent text-inherit"
          aria-label={formatMessage({ id: "addRequest.back" })}
          onClick={onBack}
        >
          {isRTL ? (
            <HiMiniArrowRight className="h-5 w-5 shrink-0 cursor-pointer text-[#111827]" />
          ) : (
            <HiMiniArrowLeft className="h-5 w-5 shrink-0 cursor-pointer text-[#111827]" />
          )}
          <p className="truncate text-[18px] font-semibold leading-[28px] text-[#111827]">
            {formatMessage({ id: titleKey })}
          </p>
        </button>
        <div className="flex w-full md:w-auto shrink-0 flex-wrap gap-2">
          <SyncfusionButton
            variant="primary"
            onClick={onSend}
            disabled={isSaving}
            className="client-form-header-primary-accent min-w-[88px]"
          >
            {formatMessage({ id: "invoices.form.saveAndSend" })}
          </SyncfusionButton>
          <SyncfusionButton
            variant="outline"
            onClick={onSaveDraft}
            disabled={isSaving}
            className="min-w-[88px]"
          >
            {isSaving
              ? formatMessage({ id: "addRequest.saving" })
              : formatMessage({ id: "invoices.form.saveDraft" })}
          </SyncfusionButton>

          <SyncfusionButton
            variant="primary"
            onClick={onVerify}
            disabled={isSaving}
            className="min-w-[88px]"
          >
            {formatMessage({ id: "invoices.form.saveAndVerify" })}
          </SyncfusionButton>
          <SyncfusionButton
            variant="outline"
            onClick={onBack}
            disabled={isSaving}
            className="min-w-[75px]"
          >
            {formatMessage({ id: "settings.cancel" })}
          </SyncfusionButton>
        </div>
      </div>
    </div>
  );
});

InvoiceFormHeader.displayName = "InvoiceFormHeader";
