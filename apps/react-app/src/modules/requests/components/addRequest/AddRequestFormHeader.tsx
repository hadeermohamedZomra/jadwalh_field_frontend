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

export function AddRequestFormHeader({
  isRTL,
  containerWidth,
  onBack,
  onSave,
  isSaving,
  titleKey = "addRequest.title",
  saveSubmitLabelId = "addRequest.saveRequest",
  isEditMode: isEditModeProp,
}: AddRequestFormHeaderProps) {
  const { formatMessage } = useIntl();
  const { id } = useParams();
  const treatAsEdit = isEditModeProp ?? Boolean(id);

  return (
    <div className="w-full flex items-center justify-center -mt-2 mb-7">
      <div
        className={`flex flex-wrap items-center justify-between gap-2 ${containerWidth} min-w-0`}
      >
        <button
          type="button"
          className="flex gap-2 items-center bg-transparent border-none text-inherit min-w-0 shrink-0"
          aria-label={formatMessage({ id: "addRequest.back" })}
        >
          {isRTL ? (
            <HiMiniArrowRight
              onClick={onBack}
              className="h-5 w-5 shrink-0 cursor-pointer text-[#111827]"
            />
          ) : (
            <HiMiniArrowLeft
              onClick={onBack}
              className="h-5 w-5 shrink-0 cursor-pointer text-[#111827]"
            />
          )}
          <p className="text-[18px] leading-[28px] text-[#111827] font-semibold truncate">
            {formatMessage({ id: titleKey })}
          </p>
        </button>
        <div className="flex flex-wrap gap-2 shrink-0">
          <SyncfusionButton
            variant="primary"
            onClick={onSave}
            disabled={isSaving}
            className="client-form-header-primary-accent"
          >
            {treatAsEdit
              ? isSaving
                ? formatMessage({ id: "addRequest.saving" })
                : formatMessage({ id: "update" })
              : isSaving
                ? formatMessage({ id: "addRequest.saving" })
                : formatMessage({ id: saveSubmitLabelId })}
          </SyncfusionButton>
          <SyncfusionButton variant="outline" onClick={onBack}>
            {formatMessage({ id: "settings.cancel" })}
          </SyncfusionButton>
        </div>
      </div>
    </div>
  );
}
