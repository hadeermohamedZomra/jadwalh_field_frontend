import { forwardRef } from "react";
import { useIntl } from "react-intl";
import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { SyncfusionButton } from "@jadwalh-field/ui";
import { useParams } from "react-router-dom";

export interface AddRequestFormHeaderProps {
  isRTL: boolean;
  containerWidth: string;
  isMobile?: boolean;
  onBack: () => void;
  onSave: (e: unknown) => void;
  isSaving?: boolean;
  /** When set (e.g. "addRequest.editTitle"), used as the header title instead of "addRequest.title". */
  titleKey?: string;
  /** Primary button label when creating (no `id` in route). Defaults to `addRequest.saveRequest`. */
  saveSubmitLabelId?: string;
  /**
   * When true, primary action uses the update label (same as routes with `:id`).
   * Use for edit URLs whose param is not named `id` (e.g. jobs `/:jobId/edit`).
   */
  isEditMode?: boolean;
}

/**
 * Fixed below app header + main padding (`Layout` inner `p-6`).
 * Matches `ClientFormHeader`: fixed + spacer in parent keeps the bar pinned.
 */
export const AddRequestFormHeader = forwardRef<
  HTMLDivElement,
  AddRequestFormHeaderProps
>(function AddRequestFormHeader(
  {
    isRTL,
    containerWidth,
    onBack,
    onSave,
    isSaving,
    titleKey = "addRequest.title",
    saveSubmitLabelId = "addRequest.saveRequest",
    isEditMode: isEditModeProp,
  },
  ref,
) {
  const { formatMessage } = useIntl();
  const { id } = useParams();
  const treatAsEdit = isEditModeProp ?? Boolean(id);

  return (
    <div
      ref={ref}
      className="fixed top-[64px] min-h-[64px] left-0 right-0 z-30 flex w-full items-center justify-center border-b border-[#E5E7EB] bg-[#EEEEEE] px-6 pt-0 [top:calc(4rem+1.5rem)]"
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-2 ${containerWidth} min-w-0`}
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
        <div className="flex shrink-0 flex-wrap gap-2">
          <SyncfusionButton
            variant="primary"
            onClick={onSave}
            disabled={isSaving}
            className="client-form-header-primary-accent min-w-[120px]"
          >
            {treatAsEdit
              ? isSaving
                ? formatMessage({ id: "addRequest.saving" })
                : formatMessage({ id: "update" })
              : isSaving
                ? formatMessage({ id: "addRequest.saving" })
                : formatMessage({ id: saveSubmitLabelId })}
          </SyncfusionButton>
          <SyncfusionButton
            variant="outline"
            onClick={onBack}
            className="min-w-[75px]"
          >
            {formatMessage({ id: "settings.cancel" })}
          </SyncfusionButton>
        </div>
      </div>
    </div>
  );
});

AddRequestFormHeader.displayName = "AddRequestFormHeader";
