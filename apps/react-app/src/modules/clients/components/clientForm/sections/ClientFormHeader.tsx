import { useIntl } from "react-intl";
import { HiMiniArrowRight, HiMiniArrowLeft } from "react-icons/hi2";
import { SyncfusionButton } from "@jadwalh-field/ui";

interface ClientFormHeaderProps {
  isEditMode: boolean;
  isMobile: boolean;
  isSaving: boolean;
  onBack: () => void;
  onSave: () => void;
  onSaveAndCreate?: () => void;
}

export function ClientFormHeader({
  isEditMode,
  isMobile,
  isSaving,
  onBack,
  onSave,
  onSaveAndCreate,
}: ClientFormHeaderProps) {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";

  // Layout main has p-6 (24px). -mt-2 compensates so header top is 16px from main top; mb-7 = 28px to form.
  return (
    <div className="w-full flex items-center justify-center -mt-2 mb-7">
      <div className={`flex items-center justify-between ${isMobile ? 'w-full' : 'w-[960px]'}`}>
        <div className="flex gap-2 items-center cursor-pointer" onClick={onBack}>
          {isRTL ? (
            <HiMiniArrowRight className="w-4 h-4" />
          ) : (
            <HiMiniArrowLeft className="w-4 h-4" />
          )}
          <p className="text-[18px] leading-[28px] text-[#111827] font-semibold">
            {formatMessage({
              id: isEditMode ? "editClient.title" : "addClient.title",
            })}
          </p>
        </div>

        <div className="flex gap-2">
          {isEditMode ? (
            <>
              <SyncfusionButton
                type="submit"
                variant="primary"
                disabled={isSaving}
              >
                {formatMessage({ id: "editClient.update" })}
              </SyncfusionButton>
              <SyncfusionButton
                variant="outline"
                onClick={() => onBack()}
                disabled={isSaving}
              >
                {formatMessage({ id: "cancel" })}
              </SyncfusionButton>
            </>
          ) : (
            <>
              <SyncfusionButton
                type="button"
                variant="outline"
                onClick={onSaveAndCreate}
                disabled={isSaving}
              >
                {formatMessage({ id: "addClient.saveAndCreateAnother" })}
              </SyncfusionButton>
              <SyncfusionButton
                type="submit"
                variant="primary"
                disabled={isSaving}
              >
                {formatMessage({ id: "addClient.saveClient" })}
              </SyncfusionButton>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
