import { useIntl } from "react-intl";
import { FiMoreHorizontal } from "react-icons/fi";
import { toast } from "react-toastify";
import { DropdownMenu } from "@jadwalh-field/ui";
import type { TeamMember } from "../../types";

interface ActionMenuProps {
    member: TeamMember;
}

export default function ActionMenu({ member }: ActionMenuProps) {
    const { formatMessage, locale } = useIntl();
    const isRTL = locale === "ar";

    const isOwner = member.role === "Account owner";
    const showDeactivate = member.status === "active" && !isOwner;
    const showResend = member.status === "inactive";

    if (!showDeactivate && !showResend) return null;

    const handleDeactivate = (close: () => void) => {
        // TODO: Call API to deactivate user
        close();
        toast.success(formatMessage({ id: "settings.userDeactivated" }));
    };

    const handleResendInvitation = (close: () => void) => {
        // TODO: Call API to resend invitation
        close();
        toast.success(formatMessage({ id: "settings.invitationSent" }));
    };

    return (
        <DropdownMenu
            width={180}
            isRTL={isRTL}
            trigger={
                <button
                    className="p-1 hover:bg-gray-100 rounded cursor-pointer"
                    aria-label="More actions"
                >
                    <FiMoreHorizontal size={18} className="text-gray-600" />
                </button>
            }
        >
            {(close) => (
                <div className="py-1">
                    {showDeactivate && (
                        <button
                            onClick={() => handleDeactivate(close)}
                            className="w-full text-start px-4 py-2 text-sm text-red-600 hover:bg-gray-50 cursor-pointer"
                        >
                            {formatMessage({ id: "settings.deactivateUser" })}
                        </button>
                    )}
                    {showResend && (
                        <button
                            onClick={() => handleResendInvitation(close)}
                            className="w-full text-start px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                        >
                            {formatMessage({ id: "settings.resendInvitation" })}
                        </button>
                    )}
                </div>
            )}
        </DropdownMenu>
    );
}
