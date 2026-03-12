import { useIntl } from "react-intl";
import { FiMoreHorizontal } from "react-icons/fi";
import { DropdownMenu } from "@jadwalh-field/ui";
import { useDeactivateUser, useResendInvitation } from "@/services/team-service";
import type { TeamMember } from "../../types";

interface ActionMenuProps {
    member: TeamMember;
}

export default function ActionMenu({ member }: ActionMenuProps) {
    const { formatMessage, locale } = useIntl();
    const isRTL = locale === "ar";

    const isOwner = member.role_key === 1;

    const deactivateMutation = useDeactivateUser();
    const resendMutation = useResendInvitation();

    // user_status_enums: Pending=1, Active=2, Deactivated=3, Banned=4
    const isPending = member.status_key === 1;
    const isActive = member.status_key === 2;
    const isDeactivated = member.status_key === 3;

    const handleDeactivate = (close: () => void) => {
        deactivateMutation.mutate(member.id, { onSettled: close });
    };

    const handleResendInvitation = (close: () => void) => {
        resendMutation.mutate(member.id, { onSettled: close });
    };

    // No actions for account owner row (Deactivate is hidden for owner)
    if (isOwner) return null;

    // Active → Deactivate. Pending or Deactivated → Re-send invitation. Banned (4) → no action.
    const hasAction = isActive || isPending || isDeactivated;

    return (
        <DropdownMenu
            width={180}
            isRTL={isRTL}
            trigger={
                <button
                    className={`hover:bg-gray-100 rounded ${hasAction ? "cursor-pointer" : "opacity-50 cursor-not-allowed"}`}
                    aria-label="More actions"
                    disabled={!hasAction}
                    style={{
                        width: "18px",
                        minWidth: "18px",
                        maxWidth: "18px",
                        height: "18px",
                        minHeight: "18px",
                        maxHeight: "18px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "0",
                    }}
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
                    {(isPending || isDeactivated) && (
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
