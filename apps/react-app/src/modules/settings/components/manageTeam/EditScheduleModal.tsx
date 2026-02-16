import { useState } from "react";
import { useIntl } from "react-intl";
import { SwitchComponent } from "@syncfusion/ej2-react-buttons";
import { TimePickerComponent } from "@syncfusion/ej2-react-calendars";
import { Modal } from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import type { MemberSchedule, DaySchedule } from "../../types";
import { DAY_KEYS, DAY_LABEL_IDS } from "../../constants";
import { dayjs } from "@/utils/date";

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
  const [localSchedule, setLocalSchedule] = useState<MemberSchedule>(
    JSON.parse(JSON.stringify(schedule))
  );

  const updateDay = (
    dayKey: (typeof DAY_KEYS)[number],
    updates: Partial<DaySchedule>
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
      (key) => localSchedule[key].is_open === 1
    );
    if (!hasAtLeastOneDay) {
      toast.error(formatMessage({ id: "addMember.validation.atLeastOneDay" }));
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
            formatMessage({ id: "addMember.validation.startBeforeEnd" })
          );
          return;
        }
      }
    }

    onSave(localSchedule);
  };

  return (
    <>
      <style>{`
        .schedule-modal .e-input-group {
          background: #F9FAFB !important;
          border: 1px solid #E5E7EB !important;
          border-radius: 8px !important;
          height: 40px !important;
          min-height: 40px !important;
          max-height: 40px !important;
          width: 100% !important;
          padding: 0 !important;
          margin: 0 !important;
          box-shadow: none !important;
        }
        .schedule-modal .e-input-group.e-input-focus,
        .schedule-modal .e-input-group:focus,
        .schedule-modal .e-input-group.e-input-focus:focus {
          border: 1px solid #E5E7EB !important;
          box-shadow: none !important;
          outline: none !important;
          padding: 0 !important;
          margin: 0 !important;
        }
        .schedule-modal .e-input-group .e-input {
          background: transparent !important;
          border: none !important;
          border-radius: 8px !important;
          height: 40px !important;
          padding-left: 12px !important;
          padding-right: 12px !important;
          color: #111827 !important;
          font-size: 14px !important;
          line-height: 40px !important;
        }
        .schedule-modal .e-input-group .e-input:focus {
          outline: none !important;
          border: none !important;
          box-shadow: none !important;
        }
        .schedule-modal .e-disabled .e-input-group {
          background: #F3F4F6 !important;
          opacity: 0.6 !important;
        }
        .schedule-modal .time-picker-schedule.e-disabled.e-input-group .e-input {
          color: #9CA3AF !important;
          cursor: not-allowed !important;
        }
        .schedule-save-button {
          background-color: #000 !important;
          color: #fff !important;
          border-radius: 6px !important;
          padding: 0 12px !important;
          font-size: 14px !important;
          height: 30px !important;
          text-transform: capitalize !important;
        }
      `}</style>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={formatMessage({ id: "addMember.editSchedule" })}
        maxWidth="600px"
        className="schedule-modal"
        buttons={[
          {
            click: onClose,
            buttonModel: {
              content: formatMessage({ id: "settings.cancel" }),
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
              <div key={dayKey} className="flex items-center gap-4">
                <div className="flex items-center gap-4">
                  <SwitchComponent
                    id={`schedule-switch-${dayKey}`}
                    onChange={(e: any) => {
                      updateDay(dayKey, {
                        is_open: e.target.checked ? 1 : 0,
                        start: e.target.checked
                          ? day.start ?? "09:00"
                          : null,
                        end: e.target.checked ? day.end ?? "17:00" : null,
                      });
                    }}
                    checked={day.is_open === 1}
                  />
                  <label
                    htmlFor={`schedule-switch-${dayKey}`}
                    className="text-sm text-[#374151] w-[60px]"
                  >
                    {formatMessage({ id: DAY_LABEL_IDS[dayKey] })}
                  </label>
                </div>
                <div className="relative flex-1 min-w-0">
                  <TimePickerComponent
                    value={timeToDate(day.start)}
                    format="HH:mm"
                    step={30}
                    enabled={day.is_open === 1}
                    placeholder={formatMessage({ id: "addMember.startTime" })}
                    change={(e: any) => {
                      updateDay(dayKey, {
                        start: e.value ? dateToTime(e.value) : null,
                      });
                    }}
                    cssClass={`time-picker-schedule ${day.is_open === 1 ? "" : "e-disabled"}`}
                  />
                </div>
                <div className="relative flex-1 min-w-0">
                  <TimePickerComponent
                    value={timeToDate(day.end)}
                    format="HH:mm"
                    step={30}
                    enabled={day.is_open === 1}
                    placeholder={formatMessage({ id: "addMember.endTime" })}
                    change={(e: any) => {
                      updateDay(dayKey, {
                        end: e.value ? dateToTime(e.value) : null,
                      });
                    }}
                    cssClass={`time-picker-schedule ${day.is_open === 1 ? "" : "e-disabled"}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Modal>
    </>
  );
}
