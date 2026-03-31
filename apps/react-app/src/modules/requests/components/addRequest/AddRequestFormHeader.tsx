import { useIntl } from "react-intl";
import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { SyncfusionButton } from "@jadwalh-field/ui";

export interface AddRequestFormHeaderProps {
  isRTL: boolean;
  containerWidth: string;
  isMobile?: boolean;
  onBack: () => void;
  onSave: (e: unknown) => void;
  isSaving?: boolean;
  /** When set (e.g. "addRequest.editTitle"), used as the header title instead of "addRequest.title". */
  titleKey?: string;
}

export function AddRequestFormHeader({
  isRTL,
  containerWidth,
  onBack,
  onSave,
  isSaving,
  titleKey = "addRequest.title",
}: AddRequestFormHeaderProps) {
  const { formatMessage } = useIntl();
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
              className="w-4 h-4 text-[#111827] shrink-0 cursor-pointer"
            />
          ) : (
            <HiMiniArrowLeft
              onClick={onBack}
              className="w-4 h-4 text-[#111827] shrink-0 cursor-pointer"
            />
          )}
          <p className="text-[18px] leading-[28px] text-[#111827] font-semibold truncate">
            {formatMessage({ id: titleKey })}
          </p>
        </button>
        <div className="flex flex-wrap gap-2 shrink-0">
          <SyncfusionButton variant="outline" onClick={onBack}>
            {formatMessage({ id: "settings.cancel" })}
          </SyncfusionButton>
          <SyncfusionButton
            variant="primary"
            onClick={onSave}
            disabled={isSaving}
          >
            {isSaving
              ? formatMessage({ id: "addRequest.saving" })
              : formatMessage({ id: "addRequest.saveRequest" })}
          </SyncfusionButton>
        </div>
      </div>
    </div>
  );
}
