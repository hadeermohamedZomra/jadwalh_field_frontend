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
    onActivate?: () => void;
    onResendInvitation?: () => void;
}

export function FormHeader({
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
    onActivate,
    onResendInvitation,
}: FormHeaderProps) {
    const { formatMessage, locale } = useIntl();
    const isRTL = locale === "ar";

    return (
        <div className="w-full flex items-center justify-center py-[15px]">
            <div
                className={`flex flex-col md:flex-row items-start md:items-center justify-between ${isMobile ? "w-full" : "w-[960px]"}`}
            >
                <div
                    className="flex gap-2 items-center cursor-pointer"
                    onClick={onBack}
                >
                    {isRTL ? (
                        <HiMiniArrowRight className="w-4 h-4" />
                    ) : (
                        <HiMiniArrowLeft className="w-4 h-4" />
                    )}
                    <p className="text-lg text-[#111827]">
                        {formatMessage({
                            id: isEditMode
                                ? "editMember.title"
                                : "addMember.title",
                        })}
                    </p>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    {isEditMode ? (
                        <>
                            {!isOwner && isInactive && onActivate && (
                                <SyncfusionButton
                                    variant="outline"
                                    onClick={onActivate}
                                >
                                    {formatMessage({
                                        id: "settings.activateUser",
                                    })}
                                </SyncfusionButton>
                            )}
                            {!isOwner && isPending && onResendInvitation && (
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
                                variant="outline"
                                onClick={onSaveAndCreate}
                                disabled={isScheduleModalOpen || isSaving}
                                style={{ width: "196px" }}
                            >
                                {isSaving
                                    ? formatMessage({ id: "loading" })
                                    : formatMessage({ id: "addMember.saveAndCreateAnother" })}
                            </SyncfusionButton>
                            <SyncfusionButton
                                variant="primary"
                                onClick={onSave}
                                disabled={isScheduleModalOpen || isSaving}
                                style={{ height: "34px" }}
                            >
                                {isSaving
                                    ? formatMessage({ id: "loading" })
                                    : formatMessage({ id: "addMember.saveUser" })}
                            </SyncfusionButton>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
