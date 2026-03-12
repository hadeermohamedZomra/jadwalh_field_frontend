import { useIntl } from "react-intl";
import { HiMiniArrowLeft, HiMiniArrowRight } from "react-icons/hi2";
import { SyncfusionButton } from "@jadwalh-field/ui";

export interface AddRequestFormHeaderProps {
  isRTL: boolean;
  containerWidth: string;
  onBack: () => void;
  onSave: (e: unknown) => void;
  isSaving?: boolean;
}

export function AddRequestFormHeader({ isRTL, containerWidth, onBack, onSave, isSaving }: AddRequestFormHeaderProps) {
  const { formatMessage } = useIntl();
  return (
    <div className="w-full flex items-center justify-center -mt-2 mb-7">
      <div className={`flex items-center justify-between ${containerWidth}`}>
        <button
          type="button"
          className="flex gap-2 items-center cursor-pointer bg-transparent border-none text-inherit"
          onClick={onBack}
          aria-label={formatMessage({ id: "addRequest.back" })}
        >
          {isRTL ? (
            <HiMiniArrowRight className="w-4 h-4 text-[#111827]" />
          ) : (
            <HiMiniArrowLeft className="w-4 h-4 text-[#111827]" />
          )}
          <p className="text-[18px] leading-[28px] text-[#111827] font-semibold">
            {formatMessage({ id: "addRequest.title" })}
          </p>
        </button>
        <div className="flex gap-2">
          <SyncfusionButton variant="outline" onClick={onBack}>
            {formatMessage({ id: "settings.cancel" })}
          </SyncfusionButton>
          <SyncfusionButton variant="primary" onClick={onSave} disabled={isSaving}>
            {isSaving ? formatMessage({ id: "addRequest.saving" }) : formatMessage({ id: "addRequest.saveRequest" })}
          </SyncfusionButton>
        </div>
      </div>
    </div>
  );
}
