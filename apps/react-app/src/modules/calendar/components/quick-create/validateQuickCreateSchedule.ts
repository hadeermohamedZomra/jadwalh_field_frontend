import type { IntlShape } from "react-intl";
import { isSameScheduleDate, parseTimeToMinutes } from "@/utils/date";
import type { QuickCreateSchedule } from "./types";

export interface QuickCreateScheduleErrors {
  startTime?: string;
  endTime?: string;
}

export function validateQuickCreateSchedule(
  schedule: QuickCreateSchedule,
  formatMessage: IntlShape["formatMessage"],
): QuickCreateScheduleErrors {
  if (schedule.isUnscheduled || schedule.isAnytime) {
    return {};
  }

  const errors: QuickCreateScheduleErrors = {};
  const startT = schedule.startTime?.trim() ?? "";
  const endT = schedule.endTime?.trim() ?? "";

  if (!startT) {
    errors.startTime = formatMessage({
      id: "calendar.quickCreate.startTimeRequired",
    });
  }

  if (!endT) {
    errors.endTime = formatMessage({
      id: "calendar.quickCreate.endTimeRequired",
    });
  } else if (startT) {
    const startD = schedule.startDate?.trim() ?? "";
    const endD = schedule.endDate?.trim() ?? "";
    const startM = parseTimeToMinutes(startT);
    const endM = parseTimeToMinutes(endT);
    const sameDay = !startD || !endD || isSameScheduleDate(startD, endD);

    if (
      sameDay &&
      startM != null &&
      endM != null &&
      endM <= startM
    ) {
      errors.endTime = formatMessage({
        id: "calendar.quickCreate.endTimeAfterStart",
      });
    }
  }

  return errors;
}

export function hasScheduleErrors(errors: QuickCreateScheduleErrors): boolean {
  return Boolean(errors.startTime || errors.endTime);
}
