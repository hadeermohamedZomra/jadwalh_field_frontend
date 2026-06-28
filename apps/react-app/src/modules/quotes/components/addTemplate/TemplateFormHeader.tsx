import { forwardRef } from "react";
import { useIntl } from "react-intl";
import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { SyncfusionButton } from "@jadwalh-field/ui";

export interface TemplateFormHeaderProps {
  isRTL: boolean;
  containerWidth: string;
  onBack: () => void;
  onSave: () => void;
  onDelete: () => void;
  isSaving?: boolean;
  isDeleting?: boolean;
}

export const TemplateFormHeader = forwardRef<
  HTMLDivElement,
  TemplateFormHeaderProps
>(function TemplateFormHeader(
  {
    isRTL,
    containerWidth,
    onBack,
    onSave,
    onDelete,
    isSaving,
    isDeleting,
  },
  ref,
) {
  const { formatMessage } = useIntl();
  const busy = isSaving || isDeleting;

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
          className="flex min-w-0 shrink-0 items-center gap-2 border-none bg-transparent text-start text-inherit"
          aria-label={formatMessage({ id: "addRequest.back" })}
          onClick={onBack}
        >
          {isRTL ? (
            <HiMiniArrowRight className="h-5 w-5 shrink-0 cursor-pointer text-[#111827]" />
          ) : (
            <HiMiniArrowLeft className="h-5 w-5 shrink-0 cursor-pointer text-[#111827]" />
          )}
          <span className="truncate text-[18px] font-semibold leading-[28px] text-[#111827]">
            {formatMessage({ id: "quotes.templates.pageTitleNew" })}
          </span>
        </button>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <SyncfusionButton
            variant="primary"
            className="client-form-header-primary-accent min-w-[132px]"
            onClick={onSave}
            disabled={busy}
          >
            {isSaving
              ? formatMessage({ id: "addRequest.saving" })
              : formatMessage({ id: "quotes.templates.saveTemplate" })}
          </SyncfusionButton>
          <SyncfusionButton
            variant="outline"
            onClick={onBack}
            disabled={busy}
            className="min-w-[88px]"
          >
            {formatMessage({ id: "settings.cancel" })}
          </SyncfusionButton>
          <SyncfusionButton
            variant="outline"
            onClick={onDelete}
            disabled={busy}
            className="min-w-[88px] !border-red-300 !text-red-700 hover:!bg-red-50"
          >
            {isDeleting
              ? formatMessage({ id: "addRequest.saving" })
              : formatMessage({ id: "quotes.templates.delete" })}
          </SyncfusionButton>
        </div>
      </div>
    </div>
  );
});

TemplateFormHeader.displayName = "TemplateFormHeader";
