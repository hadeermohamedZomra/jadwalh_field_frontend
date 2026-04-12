import { forwardRef } from "react";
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

/**
 * Fixed below app header + main padding (`Layout` inner `p-6`).
 * `position:sticky` is unreliable inside nested flex/overflow; fixed + spacer in `ClientForm` keeps the bar pinned.
 */
export const ClientFormHeader = forwardRef<
  HTMLDivElement,
  ClientFormHeaderProps
>(function ClientFormHeader(
  { isEditMode, isMobile, isSaving, onBack, onSaveAndCreate },
  ref,
) {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";

  return (
    <div
      ref={ref}
      className="fixed left-0 right-0 z-30 min-h-[64px] top-[64px] flex w-full items-center justify-center border-b border-[#E5E7EB] bg-[#EEEEEE] px-6 pt-0 [top:calc(4rem+1.5rem)]"
    >
      <div
        className={`flex min-w-0 flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-2 ${
          isMobile
            ? "w-full"
            : "w-[960px] min-w-[960px] shrink-0 grow-0 basis-[960px]"
        }`}
      >
        <div className="flex min-w-0 w-full items-center gap-2 md:w-auto md:flex-1 md:overflow-hidden">
          {isRTL ? (
            <HiMiniArrowRight
              onClick={onBack}
              className="h-5 w-5 shrink-0 cursor-pointer"
            />
          ) : (
            <HiMiniArrowLeft
              onClick={onBack}
              className="h-5 w-5 shrink-0 cursor-pointer"
            />
          )}
          <p className="text-[18px] font-semibold leading-[28px] text-[#111827] md:truncate">
            {formatMessage({
              id: isEditMode ? "editClient.title" : "addClient.title",
            })}
          </p>
        </div>

        <div className="flex w-full flex-wrap gap-2 md:w-auto md:shrink-0 md:justify-end">
          {isEditMode ? (
            <>
              <SyncfusionButton
                type="submit"
                variant="primary"
                disabled={isSaving}
                className="client-form-header-primary-accent"
              >
                {formatMessage({ id: "editClient.update" })}
              </SyncfusionButton>
              <SyncfusionButton
                variant="outline"
                onClick={() => onBack()}
                disabled={isSaving}
                className="min-w-[75px]"
              >
                {formatMessage({ id: "cancel" })}
              </SyncfusionButton>
            </>
          ) : (
            <>
              <SyncfusionButton
                type="submit"
                variant="primary"
                disabled={isSaving}
                className="client-form-header-primary-accent"
              >
                {formatMessage({ id: "addClient.saveClient" })}
              </SyncfusionButton>
              <SyncfusionButton
                type="button"
                variant="outline"
                onClick={onSaveAndCreate}
                disabled={isSaving}
                className="w-[196px]"
                style={{ height: "34px", minHeight: "34px" }}
              >
                {formatMessage({ id: "addClient.saveAndCreateAnother" })}
              </SyncfusionButton>
            </>
          )}
        </div>
      </div>
    </div>
  );
});

ClientFormHeader.displayName = "ClientFormHeader";
