import { useMemo } from "react";
import {
  JOB_END_AFTER_UNIT_API,
  JOB_REPEAT_TYPE_KEYS,
  formatMonthlyOrdinalLabel,
  parseYmdToDate,
  type JobRepeatTypeKey,
} from "../jobScheduleHelpers";

type MessageFormatter = (
  descriptor: { id: string },
  values?: Record<string, string>,
) => string;

const FALLBACK_END_UNIT_VALUES: string[] = [
  JOB_END_AFTER_UNIT_API.day,
  JOB_END_AFTER_UNIT_API.week,
  JOB_END_AFTER_UNIT_API.month,
  JOB_END_AFTER_UNIT_API.year,
];

export function useScheduleOptions({
  excludeDoesNotRepeat,
  startDate,
  isRtl,
  locTag,
  formatMessage,
  visitEndAfterUnitEnum,
}: {
  excludeDoesNotRepeat: boolean;
  startDate: string;
  isRtl: boolean;
  locTag: string;
  formatMessage: MessageFormatter;
  visitEndAfterUnitEnum: { label: string; value: string }[];
}) {
  const repeatTypeDataSource = useMemo(() => {
    return JOB_REPEAT_TYPE_KEYS.filter(
      (key) => !(excludeDoesNotRepeat && key === "does_not_repeat"),
    ).map((key) => {
      let text: string;
      const d0 = parseYmdToDate(String(startDate ?? ""));
      const weekdayLong = d0
        ? d0.toLocaleDateString(locTag, { weekday: "long" })
        : "";

      switch (key) {
        case "does_not_repeat":
          text = formatMessage({ id: "jobs.form.repeat.doesNotRepeat" });
          break;
        case "daily":
          text = formatMessage({ id: "jobs.form.repeat.daily" });
          break;
        case "weekly":
          text = weekdayLong
            ? formatMessage(
                { id: "jobs.form.repeat.weeklyOnDay" },
                { day: weekdayLong },
              )
            : formatMessage({ id: "jobs.form.repeat.weekly" });
          break;
        case "biweekly":
          text = weekdayLong
            ? formatMessage(
                { id: "jobs.form.repeat.biweeklyOnDay" },
                { day: weekdayLong },
              )
            : formatMessage({ id: "jobs.form.repeat.biweekly" });
          break;
        case "monthly": {
          if (d0) {
            const dom = d0.getDate();
            const dayLabel = isRtl
              ? String(dom)
              : formatMonthlyOrdinalLabel(dom, "en");
            text = formatMessage(
              { id: "jobs.form.repeat.monthlyOnDay" },
              { day: dayLabel },
            );
          } else {
            text = formatMessage({ id: "jobs.form.repeat.monthly" });
          }
          break;
        }
        case "as_needed":
          text = formatMessage({ id: "jobs.form.repeat.asNeeded" });
          break;
        case "custom":
          text = formatMessage({ id: "jobs.form.repeat.custom" });
          break;
        default:
          text = key;
      }

      return { value: key, text };
    });
  }, [excludeDoesNotRepeat, startDate, locTag, isRtl, formatMessage]);

  const recurringRepeatOptions = useMemo(
    () => JOB_REPEAT_TYPE_KEYS.filter((key) => key !== "does_not_repeat"),
    [],
  );

  const endUnitDataSource = useMemo(() => {
    if (visitEndAfterUnitEnum.length > 0) {
      return visitEndAfterUnitEnum.map((entry) => ({
        value: String(entry.value).trim(),
        text: (entry.label ?? String(entry.value)).trim(),
      }));
    }

    return FALLBACK_END_UNIT_VALUES.map((value) => ({
      value,
      text:
        value === JOB_END_AFTER_UNIT_API.day
          ? formatMessage({ id: "jobs.form.endAfterUnit.day" })
          : value === JOB_END_AFTER_UNIT_API.week
            ? formatMessage({ id: "jobs.form.endAfterUnit.week" })
            : value === JOB_END_AFTER_UNIT_API.month
              ? formatMessage({ id: "jobs.form.endAfterUnit.month" })
              : formatMessage({ id: "jobs.form.endAfterUnit.year" }),
    }));
  }, [visitEndAfterUnitEnum, formatMessage]);

  return {
    repeatTypeDataSource,
    recurringRepeatOptions: recurringRepeatOptions as readonly JobRepeatTypeKey[],
    endUnitDataSource,
    fallbackEndUnitValues: FALLBACK_END_UNIT_VALUES,
  };
}
