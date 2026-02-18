import { useIntl } from "react-intl";
import { Controller, useFormContext } from "react-hook-form";
import { SyncfusionInput } from "@jadwalh-field/ui";
import { MAX_ADDRESS_LENGTH, maxLengthChangeHandler } from "../utils/form";
import type { AddMemberFormData } from "../../../types";

export function AddressSection() {
    const { formatMessage } = useIntl();
    const { control, formState: { errors } } = useFormContext<AddMemberFormData>();

    const renderField = (
        name: "street_1" | "city" | "province" | "short_address",
        labelId: string,
        placeholderId: string,
    ) => (
        <Controller
            name={name}
            control={control}
            rules={{ maxLength: MAX_ADDRESS_LENGTH }}
            render={({ field }) => (
                <SyncfusionInput
                    label={formatMessage({ id: labelId })}
                    placeholder={formatMessage({ id: placeholderId })}
                    value={field.value}
                    change={maxLengthChangeHandler(field.onChange, MAX_ADDRESS_LENGTH)}
                    error={!!errors[name]}
                />
            )}
        />
    );

    return (
        <>
            <div className="flex items-center px-4 gap-4">
                <h2 className="text-lg text-[#111827]">
                    {formatMessage({ id: "addMember.address" })}
                </h2>
            </div>

            <div className="p-4 flex flex-col gap-5">
                {/* Street 1 */}
                <div>
                    {renderField("street_1", "addMember.street1", "addMember.street1Placeholder")}
                </div>

                {/* City + Province side by side */}
                <div className="flex gap-2 w-full">
                    <div className="w-1/2">
                        {renderField("city", "addMember.city", "addMember.cityPlaceholder")}
                    </div>
                    <div className="w-1/2">
                        {renderField("province", "addMember.province", "addMember.provincePlaceholder")}
                    </div>
                </div>

                {/* Short Address */}
                <div>
                    {renderField("short_address", "addMember.shortAddress", "addMember.shortAddressPlaceholder")}
                </div>
            </div>
        </>
    );
}
