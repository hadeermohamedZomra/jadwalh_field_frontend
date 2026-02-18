import { useIntl } from "react-intl";
import { Modal } from "@jadwalh-field/ui";

interface ConfirmationModalsProps {
    isDiscardOpen: boolean;
    isDeactivateOpen: boolean;
    isDeactivating: boolean;
    onDiscardClose: () => void;
    onDiscardConfirm: () => void;
    onDeactivateClose: () => void;
    onDeactivateConfirm: () => void;
}

export function ConfirmationModals({
    isDiscardOpen,
    isDeactivateOpen,
    isDeactivating,
    onDiscardClose,
    onDiscardConfirm,
    onDeactivateClose,
    onDeactivateConfirm,
}: ConfirmationModalsProps) {
    const { formatMessage } = useIntl();

    return (
        <>
            {isDiscardOpen && (
                <Modal
                    isOpen={isDiscardOpen}
                    onClose={onDiscardClose}
                    title={formatMessage({ id: "addMember.discardChanges" })}
                    maxWidth="400px"
                    buttons={[
                        {
                            click: onDiscardClose,
                            buttonModel: {
                                content: formatMessage({
                                    id: "addMember.keepEditing",
                                }),
                            },
                        },
                        {
                            click: onDiscardConfirm,
                            buttonModel: {
                                isPrimary: true,
                                content: formatMessage({
                                    id: "addMember.discard",
                                }),
                                cssClass: "discard-button",
                            },
                        },
                    ]}
                >
                    <p className="text-sm text-[#374151]">
                        {formatMessage({
                            id: "addMember.discardChangesDesc",
                        })}
                    </p>
                </Modal>
            )}

            {isDeactivateOpen && (
                <Modal
                    isOpen={isDeactivateOpen}
                    onClose={onDeactivateClose}
                    title={formatMessage({
                        id: "editMember.deactivateConfirm",
                    })}
                    maxWidth="400px"
                    buttons={[
                        {
                            click: onDeactivateClose,
                            buttonModel: {
                                content: formatMessage({
                                    id: "settings.cancel",
                                }),
                            },
                        },
                        {
                            click: onDeactivateConfirm,
                            buttonModel: {
                                isPrimary: true,
                                content: formatMessage({
                                    id: "editMember.deactivate",
                                }),
                                cssClass: "deactivate-button",
                            },
                        },
                    ]}
                >
                    <p className="text-sm text-[#374151]">
                        {formatMessage({
                            id: "editMember.deactivateConfirmDesc",
                        })}
                    </p>
                </Modal>
            )}
        </>
    );
}
