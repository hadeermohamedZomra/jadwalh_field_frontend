import { useState, useEffect } from "react";
import { useIntl } from "react-intl";
import { SwitchComponent } from "@syncfusion/ej2-react-buttons";
import { TimePickerComponent } from "@syncfusion/ej2-react-calendars";
import { Modal } from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import type { MemberSchedule, DaySchedule } from "../../types";
import { DAY_KEYS, getDayLabels } from "../../constants";
import { useAppSelector } from "@/store/hooks";
import { dayjs } from "@/utils/date";
import "./editScheduleModal.css";

interface EditScheduleModalProps {
    isOpen: boolean;
    schedule: MemberSchedule;
    onSave: (schedule: MemberSchedule) => void;
    onClose: () => void;
}

export function EditScheduleModal({
    isOpen,
    schedule,
    onSave,
    onClose,
}: EditScheduleModalProps) {
    const { formatMessage } = useIntl();
    const enums = useAppSelector((state) => state.enumsData.enums);
    const dayLabels = getDayLabels(enums?.day_enums ?? []);
    const [localSchedule, setLocalSchedule] = useState<MemberSchedule>(
        JSON.parse(JSON.stringify(schedule)),
    );

    useEffect(() => {
        if (!isOpen) return;
        const timer = setTimeout(() => {
            const saveBtn = document.querySelector<HTMLElement>("button.schedule-save-button");
            const cancelBtn = document.querySelector<HTMLElement>("button.schedule-cancel-button");
            if (saveBtn) {
                saveBtn.style.setProperty("width", "57px", "important");
                saveBtn.style.setProperty("min-width", "57px", "important");
                saveBtn.style.setProperty("height", "30px", "important");
                saveBtn.style.setProperty("padding", "0", "important");
                saveBtn.style.setProperty("background-color", "#000000", "important");
                saveBtn.style.setProperty("color", "#ffffff", "important");
                saveBtn.style.setProperty("border-color", "#000000", "important");
            }
            if (cancelBtn) {
                cancelBtn.style.setProperty("width", "71px", "important");
                cancelBtn.style.setProperty("min-width", "71px", "important");
                cancelBtn.style.setProperty("height", "30px", "important");
                cancelBtn.style.setProperty("padding", "0", "important");
            }
        }, 50);
        return () => clearTimeout(timer);
    }, [isOpen]);

    const updateDay = (
        dayKey: (typeof DAY_KEYS)[number],
        updates: Partial<DaySchedule>,
    ) => {
        setLocalSchedule((prev) => ({
            ...prev,
            [dayKey]: { ...prev[dayKey], ...updates },
        }));
    };

    const timeToDate = (time: string | null) => {
        if (!time) return undefined;
        return dayjs(`1970-01-01T${time}`).toDate();
    };

    const dateToTime = (date: Date) => dayjs(date).format("HH:mm");

    const handleSave = () => {
        const hasAtLeastOneDay = DAY_KEYS.some(
            (key) => localSchedule[key].is_open === 1,
        );
        if (!hasAtLeastOneDay) {
            toast.error(
                formatMessage({ id: "addMember.validation.atLeastOneDay" }),
            );
            return;
        }

        for (const dayKey of DAY_KEYS) {
            const day = localSchedule[dayKey];
            if (day.is_open && day.start && day.end) {
                const [startH, startM] = day.start.split(":").map(Number);
                const [endH, endM] = day.end.split(":").map(Number);
                const startMinutes = startH * 60 + startM;
                const endMinutes = endH * 60 + endM;
                if (endMinutes <= startMinutes) {
                    toast.error(
                        formatMessage({
                            id: "addMember.validation.startBeforeEnd",
                        }),
                    );
                    return;
                }
            }
        }

        onSave(localSchedule);
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={formatMessage({ id: "addMember.editSchedule" })}
            maxWidth="564px"
            height="694px"
            className="schedule-modal"
            buttons={[
                {
                    click: onClose,
                    buttonModel: {
                        content: formatMessage({ id: "settings.cancel" }),
                        cssClass: "schedule-cancel-button",
                    },
                },
                {
                    click: handleSave,
                    buttonModel: {
                        isPrimary: true,
                        content: formatMessage({ id: "settings.save" }),
                        cssClass: "schedule-save-button",
                    },
                },
            ]}
        >
            <div className="flex flex-col gap-4 px-2">
                {DAY_KEYS.map((dayKey) => {
                    const day = localSchedule[dayKey];
                    return (
                        <div
                            key={dayKey}
                            className="flex-col md:flex-row items-end justify-between w-full min-h-[64px]"
                        >
                            <div className="flex items-center gap-4 pb-[10px]">
                                <SwitchComponent
                                    id={`schedule-switch-${dayKey}`}
                                    onChange={(e: any) => {
                                        updateDay(dayKey, {
                                            is_open: e.target.checked ? 1 : 0,
                                            start: e.target.checked
                                                ? (day.start ?? "09:00")
                                                : null,
                                            end: e.target.checked
                                                ? (day.end ?? "17:00")
                                                : null,
                                        });
                                    }}
                                    checked={day.is_open === 1}
                                />
                                <label
                                    htmlFor={`schedule-switch-${dayKey}`}
                                    className="text-sm text-label w-[60px]"
                                >
                                    {dayLabels[dayKey] ?? dayKey}
                                </label>
                            </div>
                            <div className="flex gap-[14px] md:w-[333px] w-full">
                                <div className="flex flex-col gap-1 md:w-[159.5px] w-full">
                                    <span className="h-[20px] text-sm text-label font-medium">
                                        {formatMessage({
                                            id: "addMember.startTime",
                                        })}
                                    </span>
                                    <div className="relative">
                                        <TimePickerComponent
                                            value={timeToDate(day.start)}
                                            format="HH:mm"
                                            step={30}
                                            enabled={day.is_open === 1}
                                            allowEdit={false}
                                            showClearButton={false}
                                            placeholder={formatMessage({
                                                id: "addMember.startTime",
                                            })}
                                            
                                            change={(e: any) => {
                                                updateDay(dayKey, {
                                                    start: e.value
                                                        ? dateToTime(e.value)
                                                        : null,
                                                });
                                            }}
                                            cssClass={`time-picker-schedule ${day.is_open === 1 ? "" : "e-disabled"}`}
                                        />
                                    </div>
                                </div>
                                <div className="flex flex-col gap-1 md:w-[159.5px] w-full">
                                    <span className="h-[20px] text-sm text-label font-medium">
                                        {formatMessage({ id: "addMember.endTime" })}
                                    </span>
                                    <div className="relative">
                                        <TimePickerComponent
                                            value={timeToDate(day.end)}
                                            format="HH:mm"
                                            step={30}
                                            enabled={day.is_open === 1}
                                            placeholder={formatMessage({
                                                id: "addMember.endTime",
                                            })}
                                            showClearButton={false}
                                            allowEdit={false}
                                            change={(e: any) => {
                                                updateDay(dayKey, {
                                                    end: e.value
                                                        ? dateToTime(e.value)
                                                        : null,
                                                });
                                            }}
                                            cssClass={`time-picker-schedule ${day.is_open === 1 ? "" : "e-disabled"}`}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </Modal>
    );
}
