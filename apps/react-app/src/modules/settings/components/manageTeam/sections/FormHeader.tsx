import { forwardRef } from "react";
import { useIntl } from "react-intl";
import { HiMiniArrowRight, HiMiniArrowLeft } from "react-icons/hi2";
import { SyncfusionButton } from "@jadwalh-field/ui";

interface FormHeaderProps {
  isEditMode: boolean;
  isOwner: boolean;
  isInactive: boolean;
  isPending: boolean;
  isMobile: boolean;
  isSaving: boolean;
  isScheduleModalOpen: boolean;
  onBack: () => void;
  onSave: () => void;
  onSaveAndCreate?: () => void;
  onDeactivate: () => void;
  onResendInvitation?: () => void;
}

/**
 * Fixed below app header + main padding (`Layout` inner `p-6`).
 * Same pattern as `ClientFormHeader` / `AddRequestFormHeader`: fixed + spacer in parent.
 */
export const FormHeader = forwardRef<HTMLDivElement, FormHeaderProps>(
  function FormHeader(
    {
      isEditMode,
      isOwner,
      isInactive,
      isPending,
      isMobile,
      isSaving,
      isScheduleModalOpen,
      onBack,
      onSave,
      onSaveAndCreate,
      onDeactivate,
      onResendInvitation,
    },
    ref,
  ) {
    const { formatMessage, locale } = useIntl();
    const isRTL = locale === "ar";

    return (
      <div
        ref={ref}
        className="fixed left-0 right-0 top-[64px] mb-[15px] z-30 flex w-full min-h-0 items-center justify-center border-b border-[#E5E7EB] bg-[#f5f5f5] px-6 py-3"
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
                id: isEditMode ? "editMember.title" : "addMember.title",
              })}
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 md:w-auto md:shrink-0 md:justify-end">
            {isEditMode ? (
              <>
                {!isOwner && (isPending || isInactive) && onResendInvitation && (
                  <SyncfusionButton
                    variant="outline"
                    onClick={onResendInvitation}
                  >
                    {formatMessage({
                      id: "settings.resendInvitation",
                    })}
                  </SyncfusionButton>
                )}
                {!isOwner && !isInactive && !isPending && (
                  <SyncfusionButton
                    variant="outline"
                    onClick={onDeactivate}
                    style={{
                      color: "#EF4444",
                      borderColor: "#EF4444",
                    }}
                  >
                    {formatMessage({
                      id: "editMember.deactivate",
                    })}
                  </SyncfusionButton>
                )}
                <SyncfusionButton
                  variant="primary"
                  onClick={onSave}
                  disabled={isScheduleModalOpen || isSaving}
                >
                  {isSaving
                    ? formatMessage({ id: "loading" })
                    : formatMessage({ id: "editMember.update" })}
                </SyncfusionButton>
              </>
            ) : (
              <>
                <SyncfusionButton
                  variant="primary"
                  onClick={onSave}
                  disabled={isScheduleModalOpen || isSaving}
                  style={{ height: "34px" }}
                  className="client-form-header-primary-accent"
                >
                  {isSaving
                    ? formatMessage({ id: "loading" })
                    : formatMessage({ id: "addMember.saveUser" })}
                </SyncfusionButton>
                <SyncfusionButton
                  variant="outline"
                  onClick={onSaveAndCreate}
                  disabled={isScheduleModalOpen || isSaving}
                  style={{ width: "196px" }}
                >
                  {isSaving
                    ? formatMessage({ id: "loading" })
                    : formatMessage({
                        id: "addMember.saveAndCreateAnother",
                      })}
                </SyncfusionButton>
              </>
            )}
          </div>
        </div>
      </div>
    );
  },
);

FormHeader.displayName = "FormHeader";
