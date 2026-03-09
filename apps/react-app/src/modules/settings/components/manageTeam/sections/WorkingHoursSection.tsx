import { useIntl } from "react-intl";
import { formatScheduleDisplay } from "../utils/form";
import { DAY_KEYS, getDayLabels } from "../../../constants";
import { useAppSelector } from "@/store/hooks";
import type { MemberSchedule } from "../../../types";

interface WorkingHoursSectionProps {
    schedule: MemberSchedule;
    onEditSchedule: () => void;
}

export function WorkingHoursSection({
    schedule,
    onEditSchedule,
}: WorkingHoursSectionProps) {
    const intl = useIntl();
    const { formatMessage } = intl;
    const enums = useAppSelector((state) => state.enumsData.enums);
    const dayLabels = getDayLabels(enums?.day_enums ?? []);

    return (
        <>
            <div className="flex items-start justify-between pt-6 px-6 border-t-[0.5px] border-[#3C3C434A]/29 gap-6">
                <div className="flex flex-col gap-4">
                    <h2 className="text-sm font-medium text-foreground">
                        {formatMessage({ id: "addMember.workingHours" })}
                    </h2>
                    <p className="text-xs text-label">
                        {formatMessage({ id: "addMember.workingHoursDesc" })}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onEditSchedule}
                    className="text-sm text-label bg-white border border-[#E5E7EB] rounded-md cursor-pointer hover:bg-[#F9FAFB] transition-colors shrink-0 flex items-center justify-center w-[50px] h-[32px]"
                >
                    {formatMessage({ id: "addMember.editSchedule" })}
                </button>
            </div>

            <div className="px-6 py-2 flex flex-col gap-4">
                <div>
                    {DAY_KEYS.map((dayKey, index) => (
                        <div
                            key={dayKey}
                            className={`flex items-center justify-between h-[41px] ${index < DAY_KEYS.length - 1 ? "border-b border-[#F3F4F6]" : ""}`}
                        >
                            <span className="text-sm text-foreground">
                                {dayLabels[dayKey] ?? dayKey}
                            </span>
                            <span className="text-xs text-[#6B7280]">
                                {formatScheduleDisplay(schedule[dayKey], intl)}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
}
