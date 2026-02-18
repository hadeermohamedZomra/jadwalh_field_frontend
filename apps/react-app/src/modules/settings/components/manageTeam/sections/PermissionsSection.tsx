import { useEffect } from "react";
import { useIntl } from "react-intl";
import { useFormContext } from "react-hook-form";
import { RadioButtonComponent } from "@syncfusion/ej2-react-buttons";
import { SyncfusionCheckbox } from "@jadwalh-field/ui";
import { useAppSelector } from "@/store/hooks";
import type { AddMemberFormData, PermissionLevel } from "../../../types";

/** Map role enum *values* (numeric IDs) to description i18n keys */
const ROLE_DESC_IDS: Record<string, string> = {
    "2": "addMember.limitedWorkerDesc",
    "3": "addMember.workerDesc",
    "4": "addMember.dispatcherDesc",
    "5": "addMember.managerDesc",
};

export function PermissionsSection() {
    const { formatMessage, locale } = useIntl();
    const isRTL = locale === "ar";
    const { setValue, watch } = useFormContext<AddMemberFormData>();

    const enums = useAppSelector((state) => state.enumsData.enums);
    const roleOptions: Array<{ label: string; value: string }> = (
        enums?.user_role_enums ?? []
    ).filter(
        (opt: { label: string; value: string }) => opt.value !== "1",
    );

    const permissionLevel = watch("permission_level");
    const reassignInvoice = watch("reassign_invoice_reminders");

    useEffect(() => {
        if (!permissionLevel && roleOptions.length > 0) {
            setPermission(roleOptions[0].value as PermissionLevel);
        }
    }, [roleOptions.length]);

    const setPermission = (value: PermissionLevel) =>
        setValue("permission_level", value, { shouldDirty: true });

    return (
        <div className="p-4 flex flex-col gap-4">
            {/* Reassign Invoice Reminders */}
            <div>
                <SyncfusionCheckbox
                    checked={reassignInvoice}
                    change={(checked) =>
                        setValue("reassign_invoice_reminders", checked, {
                            shouldDirty: true,
                        })
                    }
                    label={formatMessage({
                        id: "addMember.reassignInvoiceReminders",
                    })}
                    enableRtl={isRTL}
                />
                <p className="text-sm text-[#374151] mt-1 ms-6">
                    {formatMessage({ id: "addMember.permissionsDesc" })}
                </p>
            </div>

            {/* Preset Permission Levels */}
            <div className="border-t border-[#E5E7EB] pt-4">
                <h3 className="text-sm text-[#111827] mb-1">
                    {formatMessage({
                        id: "addMember.presetPermissionLevels",
                    })}
                </h3>
                <p className="text-xs text-[#6B7280] mb-4">
                    {formatMessage({
                        id: "addMember.presetPermissionHint",
                    })}
                </p>

                <div className="flex flex-col gap-1">
                    {roleOptions.map((option) => (
                        <label
                            key={option.value}
                            className="flex items-start gap-3 py-2 cursor-pointer"
                            onClick={() =>
                                setPermission(option.value as PermissionLevel)
                            }
                        >
                            <div className="add-member-radio mt-0.5">
                                <RadioButtonComponent
                                    name="permission_level"
                                    value={option.value}
                                    checked={permissionLevel === option.value}
                                    change={() =>
                                        setPermission(
                                            option.value as PermissionLevel,
                                        )
                                    }
                                />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-sm text-[#111827]">
                                    {option.label}
                                </span>
                                {ROLE_DESC_IDS[option.value] && (
                                    <span className="text-xs text-[#6B7280] mt-0.5">
                                        {formatMessage({
                                            id: ROLE_DESC_IDS[option.value],
                                        })}
                                    </span>
                                )}
                            </div>
                        </label>
                    ))}
                </div>
            </div>
        </div>
    );
}
