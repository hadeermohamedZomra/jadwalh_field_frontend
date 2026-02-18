import { useIntl } from "react-intl";
import { HiMiniArrowRight, HiMiniArrowLeft } from "react-icons/hi2";
import { SyncfusionButton } from "@jadwalh-field/ui";

interface FormHeaderProps {
    isEditMode: boolean;
    isOwner: boolean;
    isMobile: boolean;
    isSaving: boolean;
    isScheduleModalOpen: boolean;
    onBack: () => void;
    onSave: () => void;
    onSaveAndCreate?: () => void;
    onDeactivate: () => void;
}

export function FormHeader({
    isEditMode,
    isOwner,
    isMobile,
    isSaving,
    isScheduleModalOpen,
    onBack,
    onSave,
    onSaveAndCreate,
    onDeactivate,
}: FormHeaderProps) {
    const { formatMessage, locale } = useIntl();
    const isRTL = locale === "ar";

    return (
        <div className="w-full flex items-center justify-center py-[15px]">
            <div
                className={`flex items-center justify-between ${isMobile ? "w-full" : "w-[960px]"}`}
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
                <div className="flex gap-2">
                    {isEditMode ? (
                        <>
                            {!isOwner && (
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
                                {formatMessage({ id: "editMember.update" })}
                            </SyncfusionButton>
                        </>
                    ) : (
                        <>
                            <SyncfusionButton
                                variant="outline"
                                onClick={onSaveAndCreate}
                                disabled={isScheduleModalOpen || isSaving}
                            >
                                {formatMessage({
                                    id: "addMember.saveAndCreateAnother",
                                })}
                            </SyncfusionButton>
                            <SyncfusionButton
                                variant="primary"
                                onClick={onSave}
                                disabled={isScheduleModalOpen || isSaving}
                            >
                                {formatMessage({ id: "addMember.saveUser" })}
                            </SyncfusionButton>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
