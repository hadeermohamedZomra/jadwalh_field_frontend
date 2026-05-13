import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import {
  FieldErrorMessage,
  Modal,
  SyncfusionButton,
  SyncfusionFieldRadio,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import { useAppSelector } from "@/store/hooks";
import type { VisitCustomSchedule } from "./constants";
import {
  CUSTOM_SCHEDULE_MONTH_WEEK_TYPE,
  CUSTOM_SCHEDULE_UNIT_API,
  normalizeCustomSchedule,
} from "./customScheduleHelpers";

interface CustomRepeatScheduleModalProps {
  isOpen: boolean;
  value: VisitCustomSchedule;
  onClose: () => void;
  onSave: (value: VisitCustomSchedule) => void;
}

interface DayOption {
  value: string;
  label: string;
  shortLabel: string;
}

const MONTH_WEEK_ROWS = ["1", "2", "3", "4"];

function getInputChangeValue(args: unknown): string {
  if (args && typeof args === "object" && "value" in args) {
    return String((args as { value?: string | number | null }).value ?? "");
  }
  return String(args ?? "");
}

function getDayShortLabel(_value: string, label: string, locale: string): string {
  if (locale === "ar") {
    return label;
  }
  return label.slice(0, 1) || label;
}

export function CustomRepeatScheduleModal({
  isOpen,
  value,
  onClose,
  onSave,
}: CustomRepeatScheduleModalProps) {
  const { formatMessage, locale } = useIntl();
  const enums = useAppSelector((state) => state.enumsData.enums);
  const [localValue, setLocalValue] = useState<VisitCustomSchedule>(
    normalizeCustomSchedule(value),
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [isUnitDropdownOpen, setIsUnitDropdownOpen] = useState(false);
  const [unitDropdownStyle, setUnitDropdownStyle] = useState<CSSProperties>({});
  const unitDropdownRef = useRef<HTMLDivElement>(null);
  const unitDropdownButtonRef = useRef<HTMLButtonElement>(null);
  const unitDropdownPortalRef = useRef<HTMLDivElement>(null);

  const unitOptions = useMemo(() => {
    const raw = (enums?.custom_schedule_unit_enum ??
      []) as Array<{ label: string; value: string }>;
    if (raw.length > 0) {
      return raw.map((entry) => ({
        value: String(entry.value).trim(),
        text: entry.label,
      }));
    }
    return [
      {
        value: CUSTOM_SCHEDULE_UNIT_API.day,
        text: formatMessage({ id: "jobs.form.endAfterUnit.day" }),
      },
      {
        value: CUSTOM_SCHEDULE_UNIT_API.week,
        text: formatMessage({ id: "jobs.form.endAfterUnit.week" }),
      },
      {
        value: CUSTOM_SCHEDULE_UNIT_API.month,
        text: formatMessage({ id: "jobs.form.endAfterUnit.month" }),
      },
      {
        value: CUSTOM_SCHEDULE_UNIT_API.year,
        text: formatMessage({ id: "jobs.form.endAfterUnit.year" }),
      },
    ];
  }, [enums?.custom_schedule_unit_enum, formatMessage]);

  const dayOptions = useMemo<DayOption[]>(() => {
    const raw = (enums?.day_of_week_enums ??
      []) as Array<{ label: string; value: string }>;
    if (raw.length > 0) {
      return raw.map((entry) => {
        const label = (entry.label ?? "").trim();
        const value = String(entry.value).trim();
        return {
          value,
          label,
          shortLabel: getDayShortLabel(value, label, locale),
        };
      });
    }
    return [
      { value: "1", label: "Sun", shortLabel: "S" },
      { value: "2", label: "Mon", shortLabel: "M" },
      { value: "3", label: "Tue", shortLabel: "T" },
      { value: "4", label: "Wed", shortLabel: "W" },
      { value: "5", label: "Thu", shortLabel: "T" },
      { value: "6", label: "Fri", shortLabel: "F" },
      { value: "7", label: "Sat", shortLabel: "S" },
    ];
  }, [enums?.day_of_week_enums, locale]);

  useEffect(() => {
    if (!isOpen) return;
    const normalized = normalizeCustomSchedule(value);
    const fallbackUnit = unitOptions[0]?.value ?? CUSTOM_SCHEDULE_UNIT_API.day;
    setLocalValue({
      ...normalized,
      interval: normalized.interval || "1",
      unit: normalized.unit || fallbackUnit,
      month_week_type:
        normalized.month_week_type || CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_month,
    });
    setErrorMessage("");
  }, [isOpen, unitOptions, value]);

  const isWeekly = localValue.unit === CUSTOM_SCHEDULE_UNIT_API.week;
  const isMonthly = localValue.unit === CUSTOM_SCHEDULE_UNIT_API.month;
  const isMonthlyByWeek =
    localValue.month_week_type === CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_week;
  const weekDayTextClass = locale === "ar" ? "text-[10px]" : "text-base";
  const selectedUnitLabel =
    unitOptions.find((option) => option.value === localValue.unit)?.text ?? "";

  useEffect(() => {
    if (!isUnitDropdownOpen) return;

    const onDocumentMouseDown = (event: MouseEvent) => {
      if (
        unitDropdownRef.current?.contains(event.target as Node) ||
        unitDropdownPortalRef.current?.contains(event.target as Node)
      ) {
        return;
      }
      setIsUnitDropdownOpen(false);
    };

    document.addEventListener("mousedown", onDocumentMouseDown, true);
    return () => {
      document.removeEventListener("mousedown", onDocumentMouseDown, true);
    };
  }, [isUnitDropdownOpen]);

  useEffect(() => {
    if (!isUnitDropdownOpen) return;

    const updateDropdownPosition = () => {
      const button = unitDropdownButtonRef.current;
      if (!button) return;

      const rect = button.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const left = Math.max(8, Math.min(rect.left, viewportWidth - rect.width - 8));

      setUnitDropdownStyle({
        position: "fixed",
        top: rect.bottom + 4,
        left,
        width: rect.width,
        zIndex: 2147483001,
      });
    };

    updateDropdownPosition();
    window.addEventListener("resize", updateDropdownPosition);
    window.addEventListener("scroll", updateDropdownPosition, true);

    return () => {
      window.removeEventListener("resize", updateDropdownPosition);
      window.removeEventListener("scroll", updateDropdownPosition, true);
    };
  }, [isUnitDropdownOpen]);

  const setScheduleUnit = (unit: string) => {
    setErrorMessage("");
    setLocalValue((prev) => ({
      ...prev,
      unit,
      days_of_week:
        unit === CUSTOM_SCHEDULE_UNIT_API.week ? prev.days_of_week : [],
      days_of_month:
        unit === CUSTOM_SCHEDULE_UNIT_API.month ? prev.days_of_month : [],
      weeks_days:
        unit === CUSTOM_SCHEDULE_UNIT_API.month ? prev.weeks_days : [],
      month_week_type:
        unit === CUSTOM_SCHEDULE_UNIT_API.month
          ? prev.month_week_type || CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_month
          : CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_month,
    }));
    setIsUnitDropdownOpen(false);
  };

  const toggleSimpleDay = (day: string) => {
    setLocalValue((prev) => ({
      ...prev,
      days_of_week: prev.days_of_week.includes(day)
        ? prev.days_of_week.filter((x) => x !== day)
        : [...prev.days_of_week, day],
    }));
  };

  const toggleDayOfMonth = (day: string) => {
    setLocalValue((prev) => ({
      ...prev,
      days_of_month: prev.days_of_month.includes(day)
        ? prev.days_of_month.filter((x) => x !== day)
        : [...prev.days_of_month, day],
    }));
  };

  const toggleWeekDay = (week: string, day: string) => {
    setLocalValue((prev) => {
      const current = prev.weeks_days.find((entry) => entry.week === week);
      const remaining = prev.weeks_days.filter((entry) => entry.week !== week);
      const existingDays = current?.days ?? [];
      const updatedDays = existingDays.includes(day)
        ? existingDays.filter((x) => x !== day)
        : [...existingDays, day];
      if (updatedDays.length === 0) {
        return { ...prev, weeks_days: remaining };
      }
      return {
        ...prev,
        weeks_days: [...remaining, { week, days: updatedDays }],
      };
    });
  };

  const clearSelection = () => {
    setErrorMessage("");
    setLocalValue((prev) => ({
      ...prev,
      interval: "1",
      days_of_week: [],
      days_of_month: [],
      weeks_days: [],
      month_week_type: CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_month,
    }));
  };

  const validate = () => {
    const interval = Number.parseInt(String(localValue.interval ?? "").trim(), 10);
    if (!Number.isFinite(interval) || interval < 1 || interval > 999) {
      return formatMessage({ id: "jobs.form.customSchedule.validation.interval" });
    }
    if (String(localValue.unit ?? "").trim() === "") {
      return formatMessage({ id: "jobs.form.customSchedule.validation.unit" });
    }
    if (isWeekly && localValue.days_of_week.length === 0) {
      return formatMessage({
        id: "jobs.form.customSchedule.validation.daysOfWeek",
      });
    }
    if (isMonthly) {
      if (
        localValue.month_week_type === CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_week
      ) {
        const hasWeekDay = localValue.weeks_days.some((entry) => entry.days.length);
        if (!hasWeekDay) {
          return formatMessage({
            id: "jobs.form.customSchedule.validation.weeksDays",
          });
        }
      } else if (localValue.days_of_month.length === 0) {
        return formatMessage({
          id: "jobs.form.customSchedule.validation.daysOfMonth",
        });
      }
    }
    return "";
  };

  const save = () => {
    const message = validate();
    if (message) {
      setErrorMessage(message);
      return;
    }
    setErrorMessage("");
    onSave(normalizeCustomSchedule(localValue));
  };

  const monthDays = Array.from({ length: 31 }, (_, i) => String(i + 1));
  const formatWeekOrdinal = (week: string) => {
    if (locale === "ar") return week;
    if (week === "1") return "1st";
    if (week === "2") return "2nd";
    if (week === "3") return "3rd";
    return `${week}th`;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({ id: "jobs.form.customSchedule.title" })}
      maxWidth="451px"
      className="custom-repeat-schedule-modal"
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SyncfusionInput
            id="custom-schedule-interval"
            className="w-full"
            label={formatMessage({ id: "jobs.form.customSchedule.every" })}
            value={localValue.interval}
            type="number"
            min={1}
            change={(event) => {
              setErrorMessage("");
              setLocalValue((prev) => ({
                ...prev,
                interval: getInputChangeValue(event),
              }));
            }}
          />
          <div className="relative flex w-full flex-col" ref={unitDropdownRef}>
            <label
              htmlFor="custom-schedule-unit"
              className="mb-1 block text-sm font-medium text-[#374151]"
            >
              {formatMessage({ id: "jobs.form.timeScale" })}
            </label>
            <button
              id="custom-schedule-unit"
              ref={unitDropdownButtonRef}
              type="button"
              aria-haspopup="listbox"
              aria-expanded={isUnitDropdownOpen}
              className="flex h-[38px] w-full items-center justify-between rounded border border-[#D1D5DB] bg-[#F9FAFB] px-3 text-start text-sm text-[var(--color-text-primary)] shadow-sm outline-none focus:border-[#060606]"
              onClick={() => setIsUnitDropdownOpen((open) => !open)}
            >
              <span>{selectedUnitLabel}</span>
              <span
                className={`text-[#6B7280] transition-transform ${
                  isUnitDropdownOpen ? "rotate-180" : ""
                }`}
                aria-hidden
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M5 7.5L10 12.5L15 7.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </button>
            {isUnitDropdownOpen &&
              typeof document !== "undefined" &&
              createPortal(
              <div
                ref={unitDropdownPortalRef}
                role="listbox"
                style={unitDropdownStyle}
                className="max-h-[220px] overflow-y-auto rounded-md border border-[#D1D5DB] bg-white py-1 text-sm shadow-lg"
              >
                {unitOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={option.value === localValue.unit}
                    className={`flex h-8 w-full items-center px-3 text-start hover:bg-[#F3F4F6] ${
                      option.value === localValue.unit
                        ? "bg-[#F9FAFB] text-[var(--color-text-primary)]"
                        : "text-[var(--color-text-primary)]"
                    }`}
                    onClick={() => setScheduleUnit(option.value)}
                  >
                    {option.text}
                  </button>
                ))}
              </div>,
                document.body,
              )}
          </div>
        </div>

        {isWeekly && (
          <div className="h-14 rounded-md border border-[#E5E7EB] p-[10px]">
            <div className="grid grid-cols-7 place-items-center">
              {dayOptions.map((day) => {
                const selected = localValue.days_of_week.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleSimpleDay(day.value)}
                    className={`flex h-9 w-9 items-center justify-center whitespace-nowrap rounded-[7px] border ${weekDayTextClass} font-light ${
                      selected
                        ? "border-black bg-black text-white"
                        : "border-transparent bg-transparent text-[#374151] hover:border-black"
                    }`}
                  >
                    {day.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {isMonthly && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-6">
              <SyncfusionFieldRadio
                id="custom-month-day-of-month"
                name="custom_month_week_type"
                value={CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_month}
                className="custom-month-week-type-radio"
                label={formatMessage({
                  id: "jobs.form.customSchedule.dayOfMonth",
                })}
                checked={
                  localValue.month_week_type ===
                  CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_month
                }
                change={() =>
                  setLocalValue((prev) => ({
                    ...prev,
                    month_week_type: CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_month,
                    weeks_days: [],
                  }))
                }
              />
              <SyncfusionFieldRadio
                id="custom-month-day-of-week"
                name="custom_month_week_type"
                value={CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_week}
                className="custom-month-week-type-radio"
                label={formatMessage({
                  id: "jobs.form.customSchedule.dayOfWeek",
                })}
                checked={
                  localValue.month_week_type ===
                  CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_week
                }
                change={() =>
                  setLocalValue((prev) => ({
                    ...prev,
                    month_week_type: CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_week,
                    days_of_month: [],
                  }))
                }
              />
            </div>

            {!isMonthlyByWeek && (
              <div className="rounded-md border border-[#E5E7EB] p-[10px]">
                <div className="grid grid-cols-7 place-items-center gap-1.5">
                  {monthDays.map((day) => {
                    const selected = localValue.days_of_month.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDayOfMonth(day)}
                        className={`flex h-9 w-9 items-center justify-center rounded-[7px] border text-base font-light ${
                          selected
                            ? "border-black bg-black text-white"
                            : "border-transparent bg-transparent text-[#374151] hover:border-black"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => toggleDayOfMonth("last")}
                    className={`col-span-4 flex h-9 w-full items-center justify-center rounded-[7px] border text-base font-light ${
                      localValue.days_of_month.includes("last")
                        ? "border-black bg-black text-white"
                        : "border-transparent bg-transparent text-[#374151] hover:border-black"
                    }`}
                  >
                    {formatMessage({ id: "jobs.form.customSchedule.lastDay" })}
                  </button>
                </div>
              </div>
            )}

            {isMonthlyByWeek && (
              <div className="rounded-md border border-[#E5E7EB]">
                {MONTH_WEEK_ROWS.map((week) => (
                  <div
                    key={week}
                    className="grid grid-cols-[56px_1fr] items-center border-b border-[#E5E7EB] p-[10px] last:border-b-0"
                  >
                    <span className="text-base font-medium text-[#374151]">
                      {formatWeekOrdinal(week)}
                    </span>
                    <div className="grid grid-cols-7 place-items-center gap-1.5">
                      {dayOptions.map((day) => {
                        const weekEntry = localValue.weeks_days.find(
                          (entry) => entry.week === week,
                        );
                        const selected = weekEntry?.days.includes(day.value);
                        return (
                          <button
                            key={`${week}-${day.value}`}
                            type="button"
                            onClick={() => toggleWeekDay(week, day.value)}
                            className={`flex h-9 w-9 items-center justify-center whitespace-nowrap rounded-[7px] border ${weekDayTextClass} font-light ${
                              selected
                                ? "border-black bg-black text-white"
                                : "border-transparent bg-transparent text-[#374151] hover:border-black"
                            }`}
                          >
                            {day.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {errorMessage !== "" && <FieldErrorMessage message={errorMessage} />}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <SyncfusionButton type="button" variant="outline" onClick={clearSelection}>
            {formatMessage({ id: "jobs.form.customSchedule.clear" })}
          </SyncfusionButton>
          <div className="flex items-center gap-2">
            <SyncfusionButton type="button" variant="outline" onClick={onClose}>
              {formatMessage({ id: "settings.cancel" })}
            </SyncfusionButton>
            <SyncfusionButton type="button" variant="primary" onClick={save}>
              {formatMessage({ id: "settings.save" })}
            </SyncfusionButton>
          </div>
        </div>
      </div>
    </Modal>
  );
}
