import { useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { ButtonComponent } from "@syncfusion/ej2-react-buttons";
import {
  Modal,
  FieldErrorMessage,
  SyncfusionTimePicker,
  SyncfusionSwitch,
} from "@jadwalh-field/ui";
import { BusinessHoursTabSkeleton } from "./BusinessHoursTabSekelton";
import { toast } from "react-toastify";
import type { BusinessHours, DaySchedule } from "../../types";
import {
  useSetBusinessHours,
  useGetBusinessHours,
} from "@/services/settings-service";
import { dayjs } from "@/utils/date";
import { getDisplayLocale } from "@jadwalh-field/utils";
import { useMediaQuery } from "usehooks-ts";
import { useSelector } from "react-redux";
import { getPermissions } from "@/store/profile.slice";

const DAY_KEYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;
const DAY_LABEL_IDS: Record<(typeof DAY_KEYS)[number], string> = {
  sunday: "settings.sunday",
  monday: "settings.monday",
  tuesday: "settings.tuesday",
  wednesday: "settings.wednesday",
  thursday: "settings.thursday",
  friday: "settings.friday",
  saturday: "settings.saturday",
};

const defaultBusinessHours: BusinessHours = {
  sunday: { is_open: 1, start: "09:00", end: "22:00" },
  monday: { is_open: 1, start: "09:00", end: "22:00" },
  tuesday: { is_open: 1, start: "09:00", end: "22:00" },
  wednesday: { is_open: 1, start: "09:00", end: "22:00" },
  thursday: { is_open: 1, start: "09:00", end: "22:00" },
  friday: { is_open: 0, start: null, end: null },
  saturday: { is_open: 0, start: null, end: null },
};

export function BusinessHoursTab() {
  const intl = useIntl();
  const permissions = useSelector(getPermissions);
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalBusinessHours, setModalBusinessHours] =
    useState<BusinessHours>(defaultBusinessHours);
  const [dayTimeErrors, setDayTimeErrors] = useState<
    Set<(typeof DAY_KEYS)[number]>
  >(new Set());

  const { data: businessHoursData, isLoading: isBusinessHoursLoading } =
    useGetBusinessHours();

  const { mutateAsync: saveBusinessHours } = useSetBusinessHours(() => {
    toast.error(intl.formatMessage({ id: "settings.businessHoursSaveFailed" }));
  });

  useEffect(() => {
    if (businessHoursData) {
      setModalBusinessHours(businessHoursData);
    }
  }, [businessHoursData]);

  const formatBusinessHours = (day: DaySchedule): string => {
    if (!day.is_open) {
      return intl.formatMessage({ id: "settings.closed" });
    }
    if (day.start && day.end) {
      const startDate = dayjs(`1970-01-01T${day.start}`).toDate();
      const endDate = dayjs(`1970-01-01T${day.end}`).toDate();
      const timeLocale = getDisplayLocale(intl.locale);
      const start = startDate.toLocaleTimeString(timeLocale, {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
      const end = endDate.toLocaleTimeString(timeLocale, {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
      return `${start} - ${end}`;
    }
    return intl.formatMessage({ id: "settings.closed" });
  };

  const handleOpenModal = () => {
    const source = businessHoursData ?? modalBusinessHours;
    setModalBusinessHours(JSON.parse(JSON.stringify(source)));
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setDayTimeErrors(new Set());
    if (businessHoursData) {
      setModalBusinessHours(businessHoursData);
    }
    setIsModalOpen(false);
  };

  const handleSaveBusinessHours = () => {
    const errors = new Set<(typeof DAY_KEYS)[number]>();
    for (const dayKey of DAY_KEYS) {
      const day = modalBusinessHours[dayKey];
      if (day.is_open && day.start && day.end) {
        const [startH, startM] = day.start.split(":").map(Number);
        const [endH, endM] = day.end.split(":").map(Number);
        const startMinutes = startH * 60 + startM;
        const endMinutes = endH * 60 + endM;
        if (endMinutes <= startMinutes) {
          errors.add(dayKey);
        }
      }
    }
    if (errors.size > 0) {
      setDayTimeErrors(errors);
      return;
    }
    setDayTimeErrors(new Set());
    saveBusinessHours(modalBusinessHours);
    setIsModalOpen(false);
  };

  const updateDay = (
    dayKey: (typeof DAY_KEYS)[number],
    updates: Partial<DaySchedule>,
  ) => {
    setDayTimeErrors((prev) => {
      const next = new Set(prev);
      next.delete(dayKey);
      return next;
    });
    setModalBusinessHours((prev) => ({
      ...prev,
      [dayKey]: { ...prev[dayKey], ...updates },
    }));
  };

  const toggleDayOpen = (dayKey: (typeof DAY_KEYS)[number]) => {
    setDayTimeErrors((prev) => {
      const next = new Set(prev);
      next.delete(dayKey);
      return next;
    });
    setModalBusinessHours((prev) => {
      const day = prev[dayKey];
      const opening = day.is_open !== 1;
      return {
        ...prev,
        [dayKey]: {
          ...day,
          is_open: opening ? 1 : 0,
          start: opening ? (day.start ?? "09:00") : null,
          end: opening ? (day.end ?? "22:00") : null,
        },
      };
    });
  };

  useEffect(() => {
    if (dayTimeErrors.size > 0) {
      document
        .querySelector(".syncfusion-input-has-error .e-input-group")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [dayTimeErrors]);

  if (isBusinessHoursLoading) {
    return (
      Array.isArray(permissions) &&
      permissions.includes("business-hours.show") && (
        <BusinessHoursTabSkeleton />
      )
    );
  }

  return (
    Array.isArray(permissions) &&
    permissions.includes("business-hours.show") && (
      <>
        <style>{`
        .save-button {
          background-color: #000 !important;
          color: #fff !important;
          border-radius: 6px !important;
          padding: 0 12px !important;
          font-size: 14px !important;
          height: 30px !important;
          text-transform: capitalize !important;
        }
      `}</style>
        <div
          className={`${isMobile ? "w-full" : "w-[630px] max-w-[630px]"} bg-white rounded-lg ring-[0.5px] ring-[#3C3C434A]`}
        >
          <div className="flex items-center px-4 gap-4 relative rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
            <h2 className={`text-lg font-medium text-[#111827] py-[12px]`}>
              {intl.formatMessage({ id: "settings.businessHours" })}
            </h2>
          </div>
          <div className="p-4 flex flex-col gap-5">
            <p className={`text-xs text-[#374151]`}>
              {intl.formatMessage({ id: "settings.businessHoursDescription" })}
            </p>

            {/* Hours List */}
            <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
              {DAY_KEYS.map((dayKey, index) => (
                <div
                  key={dayKey}
                  className={`flex items-center h-[44px] justify-between px-3 py-[10px] ${index < DAY_KEYS.length - 1 ? "border-b border-[#E5E7EB]" : ""}`}
                >
                  <span className="text-sm text-[#374151] w-1/2">
                    {intl.formatMessage({ id: DAY_LABEL_IDS[dayKey] })}
                  </span>
                  <span className="text-sm text-[#374151] justify-center !text-center w-1/2">
                    {formatBusinessHours(
                      (businessHoursData ?? defaultBusinessHours)[dayKey],
                    )}
                  </span>
                </div>
              ))}
            </div>

            {/* Edit Hours Button */}
            <ButtonComponent
              onClick={handleOpenModal}
              type="button"
              style={{
                backgroundColor: "white",
                borderRadius: "8px",
                height: "38px",
                padding: "0 20px",
                fontSize: "14px",
                width: "100%",
                color: "#374151",
                border: "1px solid #E5E7EB",
                textTransform: "capitalize",
                boxShadow: "0px 0px 0px 2px #FFFFFF",
              }}
            >
              {intl.formatMessage({ id: "settings.editHours" })}
            </ButtonComponent>
          </div>

          {/* Business Hours Modal */}
          {isModalOpen && (
            <Modal
              isOpen={isModalOpen}
              onClose={() => handleCloseModal()}
              title={intl.formatMessage({ id: "settings.editSchedule" })}
              maxWidth="548px"
              buttons={[
                {
                  click: () => handleCloseModal(),
                  buttonModel: {
                    content: intl.formatMessage({ id: "settings.cancel" }),
                  },
                },
                ...(permissions.includes("business-hours.update")
                  ? [
                      {
                        click: () => handleSaveBusinessHours(),
                        buttonModel: {
                          isPrimary: true,
                          content: intl.formatMessage({ id: "settings.save" }),
                          cssClass: "save-button",
                        },
                      },
                    ]
                  : []),
              ]}
            >
              <div className="flex flex-col gap-4">
                {DAY_KEYS.map((dayKey) => {
                  const day = modalBusinessHours[dayKey];
                  const hasError = dayTimeErrors.has(dayKey);
                  return (
                    <div key={dayKey} className="flex flex-col gap-1">
                      <div className="flex flex-col md:flex-row  items-start md:items-center gap-4 ">
                        <div className="flex touch-manipulation items-start md:items-center gap-4  w-[152px] min-w-[152px] max-w-[152px]">
                          <SyncfusionSwitch
                            id={`switch-${dayKey}`}
                            change={() => toggleDayOpen(dayKey)}
                            checked={day.is_open === 1}
                          />
                          <label
                            htmlFor={`switch-${dayKey}`}
                            className="text-sm text-[#374151] w-[60px]"
                          >
                            {intl.formatMessage({ id: DAY_LABEL_IDS[dayKey] })}
                          </label>
                        </div>
                        <div className="flex flex-col items-start gap-1 flex-1 min-w-0 w-full">
                          <div className="flex items-center gap-4">
                            <div className="flex-1 min-w-0">
                              <SyncfusionTimePicker
                                id={`start-time-${dayKey}`}
                                value={day.start ?? ""}
                                placeholder={intl.formatMessage({
                                  id: "settings.startTime",
                                })}
                                disabled={day.is_open !== 1}
                                error={hasError}
                                change={(value) => {
                                  updateDay(dayKey, { start: value || null });
                                }}
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <SyncfusionTimePicker
                                id={`end-time-${dayKey}`}
                                value={day.end ?? ""}
                                placeholder={intl.formatMessage({
                                  id: "settings.endTime",
                                })}
                                disabled={day.is_open !== 1}
                                error={hasError}
                                change={(value) => {
                                  updateDay(dayKey, { end: value || null });
                                }}
                              />
                            </div>
                          </div>
                          {hasError && (
                            <FieldErrorMessage
                              message={intl.formatMessage({
                                id: "validation.endTimeBeforeStart",
                              })}
                              className="mt-1"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Modal>
          )}
        </div>
      </>
    )
  );
}
