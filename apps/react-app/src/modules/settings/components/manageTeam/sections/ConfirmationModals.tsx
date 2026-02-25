import { useIntl } from "react-intl";
import { Modal } from "@jadwalh-field/ui";

interface ConfirmationModalsProps {
    isDeactivateOpen: boolean;
    isDeactivating: boolean;
    onDeactivateClose: () => void;
    onDeactivateConfirm: () => void;
}

export function ConfirmationModals({
    isDeactivateOpen,
    isDeactivating,
    onDeactivateClose,
    onDeactivateConfirm,
}: ConfirmationModalsProps) {
    const { formatMessage } = useIntl();

    return (
        <>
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
