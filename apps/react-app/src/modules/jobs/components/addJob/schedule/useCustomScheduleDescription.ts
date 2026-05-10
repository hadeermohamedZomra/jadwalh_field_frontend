import { useMemo } from "react";
import {
  formatCustomScheduleDescription,
  hasConfiguredCustomSchedule,
  normalizeCustomSchedule,
} from "../customScheduleHelpers";
import { JOB_END_AFTER_UNIT_API } from "../jobScheduleHelpers";

type MessageFormatter = (
  descriptor: { id: string },
  values?: Record<string, string>,
) => string;

type LabelMode = "full" | "compact";

function getCompactDayLabelMap(locale: string): Record<string, string> {
  if (locale === "ar") {
    return {
      "1": "أحد",
      "2": "إثن",
      "3": "ثلا",
      "4": "أرب",
      "5": "خمي",
      "6": "جمع",
      "7": "سبت",
    };
  }
  return {
    "1": "Sun",
    "2": "Mon",
    "3": "Tue",
    "4": "Wed",
    "5": "Thu",
    "6": "Fri",
    "7": "Sat",
  };
}

export function useCustomScheduleDescription({
  repeatType,
  customSchedule,
  dayOfWeekEnums,
  locale,
  formatMessage,
  labelMode = "full",
}: {
  repeatType: string;
  customSchedule: unknown;
  dayOfWeekEnums: Array<{ label: string; value: string }>;
  locale: string;
  formatMessage: MessageFormatter;
  labelMode?: LabelMode;
}) {
  return useMemo(() => {
    if (repeatType !== "custom") return "";
    const normalized = normalizeCustomSchedule(customSchedule);
    if (!hasConfiguredCustomSchedule(normalized)) return "";

    const compactLabelByValue = getCompactDayLabelMap(locale);
    const dayLabels = dayOfWeekEnums.reduce<Record<string, string>>(
      (acc, entry) => {
        const value = String(entry.value ?? "").trim();
        if (!value) return acc;
        const label = String(entry.label ?? "").trim();
        acc[value] =
          labelMode === "compact" ? compactLabelByValue[value] ?? label : label;
        return acc;
      },
      {},
    );

    return formatCustomScheduleDescription(normalized, {
      locale,
      dayLabels,
      getUnitLabel: (unit, interval) => {
        if (unit === JOB_END_AFTER_UNIT_API.day) {
          return formatMessage({
            id:
              interval === 1
                ? "jobs.form.customSchedule.unit.day"
                : "jobs.form.customSchedule.unit.days",
          });
        }
        if (unit === JOB_END_AFTER_UNIT_API.week) {
          return formatMessage({
            id:
              interval === 1
                ? "jobs.form.customSchedule.unit.week"
                : "jobs.form.customSchedule.unit.weeks",
          });
        }
        if (unit === JOB_END_AFTER_UNIT_API.month) {
          return formatMessage({
            id:
              interval === 1
                ? "jobs.form.customSchedule.unit.month"
                : "jobs.form.customSchedule.unit.months",
          });
        }
        return formatMessage({
          id:
            interval === 1
              ? "jobs.form.customSchedule.unit.year"
              : "jobs.form.customSchedule.unit.years",
        });
      },
      words: {
        repeatsEvery: formatMessage({ id: "jobs.form.customSchedule.repeatsEvery" }),
        on: formatMessage({ id: "jobs.form.customSchedule.on" }),
        dayOfMonth: formatMessage({ id: "jobs.form.customSchedule.dayWord" }),
        lastDay: formatMessage({ id: "jobs.form.customSchedule.lastDay" }),
      },
    });
  }, [repeatType, customSchedule, dayOfWeekEnums, locale, formatMessage, labelMode]);
}
