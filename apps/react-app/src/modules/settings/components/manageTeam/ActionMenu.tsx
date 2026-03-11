import { useIntl } from "react-intl";
import { FiMoreHorizontal } from "react-icons/fi";
import { DropdownMenu } from "@jadwalh-field/ui";
import { useDeactivateUser, useActivateUser, useResendInvitation } from "@/services/team-service";
import type { TeamMember } from "../../types";

interface ActionMenuProps {
    member: TeamMember;
}

export default function ActionMenu({ member }: ActionMenuProps) {
    const { formatMessage, locale } = useIntl();
    const isRTL = locale === "ar";

    const isOwner = member.role_key === 1;

    const deactivateMutation = useDeactivateUser();
    const activateMutation = useActivateUser();
    const resendMutation = useResendInvitation();

    const isActive = member.status_key === 1;
    const isInactive = member.status_key === 0;
    const isPending = member.status_key === 2;

    const handleDeactivate = (close: () => void) => {
        deactivateMutation.mutate(member.id, { onSettled: close });
    };

    const handleActivate = (close: () => void) => {
        activateMutation.mutate(member.id, { onSettled: close });
    };

    const handleResendInvitation = (close: () => void) => {
        resendMutation.mutate(member.id, { onSettled: close });
    };

    if (isOwner) return null;

    const hasAction = isActive || isInactive || isPending;

    return (
        <DropdownMenu
            width={180}
            isRTL={isRTL}
            trigger={
                <button
                    className={`p-1 hover:bg-gray-100 rounded ${hasAction ? "cursor-pointer" : "opacity-50 cursor-not-allowed"}`}
                    aria-label="More actions"
                    disabled={!hasAction}
                >
                    <FiMoreHorizontal size={16} className="text-gray-600" />
                </button>
            }
        >
            {(close) => (
                <div className="py-1">
                    {isActive && (
                        <button
                            onClick={() => handleDeactivate(close)}
                            disabled={deactivateMutation.isPending}
                            className="w-full text-start px-4 py-2 text-sm text-red-600 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
                        >
                            {formatMessage({ id: "settings.deactivateUser" })}
                        </button>
                    )}
                    {isInactive && (
                        <button
                            onClick={() => handleActivate(close)}
                            disabled={activateMutation.isPending}
                            className="w-full text-start px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
                        >
                            {formatMessage({ id: "settings.activateUser" })}
                        </button>
                    )}
                    {isPending && (
                        <button
                            onClick={() => handleResendInvitation(close)}
                            disabled={resendMutation.isPending}
                            className="w-full text-start px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
                        >
                            {formatMessage({ id: "settings.resendInvitation" })}
                        </button>
                    )}
                </div>
            )}
        </DropdownMenu>
    );
}
