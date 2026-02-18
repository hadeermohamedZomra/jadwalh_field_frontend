import { useIntl } from "react-intl";
import { useFormContext } from "react-hook-form";
import { RadioButtonComponent } from "@syncfusion/ej2-react-buttons";
import { SyncfusionCheckbox } from "@jadwalh-field/ui";
import type { AddMemberFormData } from "../../../types";

const LANGUAGE_OPTIONS = [
    { value: "en", labelId: "addMember.english" },
    { value: "ar", labelId: "addMember.arabic" },
] as const;

export function CommunicationsSection() {
    const { formatMessage, locale } = useIntl();
    const isRTL = locale === "ar";
    const { setValue, watch } = useFormContext<AddMemberFormData>();

    const surveysOptIn = watch("surveys_opt_in");
    const invitationLanguage = watch("invitation_language");

    const setLanguage = (value: string) =>
        setValue("invitation_language", value, { shouldDirty: true });

    return (
        <div className="p-4 flex flex-col gap-5">
            {/* Email Subscriptions */}
            <div>
                <h3 className="text-sm text-[#111827] mb-3">
                    {formatMessage({ id: "addMember.emailSubscriptions" })}
                </h3>
                <div>
                    <SyncfusionCheckbox
                        checked={surveysOptIn}
                        change={(checked) =>
                            setValue("surveys_opt_in", checked, {
                                shouldDirty: true,
                            })
                        }
                        label={formatMessage({ id: "addMember.surveys" })}
                        enableRtl={isRTL}
                    />
                    <p className="text-xs text-[#6B7280] mt-1 ms-6">
                        {formatMessage({ id: "addMember.surveysDesc" })}
                    </p>
                </div>
            </div>

            {/* Invitation Language */}
            <div className="border-t border-[#E5E7EB] pt-4">
                <h3 className="text-sm text-[#111827] mb-1">
                    {formatMessage({ id: "addMember.invitationLanguage" })}
                </h3>
                <p className="text-xs text-[#6B7280] mb-3">
                    {formatMessage({
                        id: "addMember.invitationLanguageDesc",
                    })}
                </p>
                <div className="flex flex-col gap-2">
                    {LANGUAGE_OPTIONS.map((option) => (
                        <label
                            key={option.value}
                            className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                                invitationLanguage === option.value
                                    ? "border-[#060606] bg-[#F9FAFB]"
                                    : "border-[#E5E7EB] hover:bg-[#F9FAFB]"
                            }`}
                            onClick={() => setLanguage(option.value)}
                        >
                            <div className="add-member-radio">
                                <RadioButtonComponent
                                    name="invitation_language"
                                    value={option.value}
                                    checked={
                                        invitationLanguage === option.value
                                    }
                                    change={() => setLanguage(option.value)}
                                />
                            </div>
                            <span className="text-sm text-[#111827]">
                                {formatMessage({ id: option.labelId })}
                            </span>
                        </label>
                    ))}
                </div>
            </div>
        </div>
    );
}
