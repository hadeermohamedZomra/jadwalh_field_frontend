import { useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { Modal, SyncfusionSwitch, SyncfusionTimePicker } from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import type { MemberSchedule, DaySchedule } from "../../types";
import { DAY_KEYS, getDayLabels } from "../../constants";
import { useAppSelector } from "@/store/hooks";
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
        if (isOpen) {
            setLocalSchedule(JSON.parse(JSON.stringify(schedule)));
        }
    }, [isOpen, schedule]);

    const updateDay = (
        dayKey: (typeof DAY_KEYS)[number],
        updates: Partial<DaySchedule>,
    ) => {
        setLocalSchedule((prev) => ({
            ...prev,
            [dayKey]: { ...prev[dayKey], ...updates },
        }));
    };

    const toggleDayOpen = (dayKey: (typeof DAY_KEYS)[number]) => {
        setLocalSchedule((prev) => {
            const day = prev[dayKey];
            const opening = day.is_open !== 1;
            return {
                ...prev,
                [dayKey]: {
                    ...day,
                    is_open: opening ? 1 : 0,
                    start: opening ? day.start ?? "09:00" : null,
                    end: opening ? day.end ?? "17:00" : null,
                },
            };
        });
    };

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
            title={formatMessage({ id: "addMember.editScheduleTitle" })}
            maxWidth="548px"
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
            <div className="flex flex-col gap-4">
                {DAY_KEYS.map((dayKey) => {
                    const day = localSchedule[dayKey];
                    return (
                        <div key={dayKey} className="flex flex-col gap-1">
                            <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                                <div className="flex touch-manipulation items-start md:items-center gap-4 w-[152px] min-w-[152px] max-w-[152px]">
                                    <SyncfusionSwitch
                                        id={`schedule-switch-${dayKey}`}
                                        change={() => toggleDayOpen(dayKey)}
                                        checked={day.is_open === 1}
                                    />
                                    <label
                                        htmlFor={`schedule-switch-${dayKey}`}
                                        className="text-sm text-label min-w-0 flex-1"
                                    >
                                        {dayLabels[dayKey] ?? dayKey}
                                    </label>
                                </div>
                                <div className="flex items-center gap-4 flex-1 min-w-0 w-full">
                                    <div className="flex-1 min-w-0">
                                        <SyncfusionTimePicker
                                            id={`${dayKey}-start`}
                                            label={formatMessage({
                                                id: "addMember.startTime",
                                            })}
                                            value={day.start ?? ""}
                                            placeholder={formatMessage({
                                                id: "addMember.startTime",
                                            })}
                                            disabled={day.is_open !== 1}
                                            step={30}
                                            change={(value) =>
                                                updateDay(dayKey, {
                                                    start: value || null,
                                                })
                                            }
                                        />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <SyncfusionTimePicker
                                            id={`${dayKey}-end`}
                                            label={formatMessage({
                                                id: "addMember.endTime",
                                            })}
                                            value={day.end ?? ""}
                                            placeholder={formatMessage({
                                                id: "addMember.endTime",
                                            })}
                                            disabled={day.is_open !== 1}
                                            step={30}
                                            change={(value) =>
                                                updateDay(dayKey, {
                                                    end: value || null,
                                                })
                                            }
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
