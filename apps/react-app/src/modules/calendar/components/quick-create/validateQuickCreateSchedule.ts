import type { IntlShape } from "react-intl";
import { isSameScheduleDate, parseTimeToMinutes } from "@/utils/date";
import type { QuickCreateSchedule } from "./types";

export interface QuickCreateScheduleErrors {
  startDate?: string;
  startTime?: string;
  endTime?: string;
}

export function validateQuickCreateSchedule(
  schedule: QuickCreateSchedule,
  formatMessage: IntlShape["formatMessage"],
): QuickCreateScheduleErrors {
  if (schedule.isUnscheduled) {
    return {};
  }

  const errors: QuickCreateScheduleErrors = {};
  const startD = schedule.startDate?.trim() ?? "";
  const endD = schedule.endDate?.trim() ?? "";

  if (!startD) {
    errors.startDate = formatMessage({
      id: "addRequest.validation.scheduleStartDateRequired",
    });
  }

  if (!schedule.isAnytime) {
    const startT = schedule.startTime?.trim() ?? "";
    const endT = schedule.endTime?.trim() ?? "";

    if (!startT) {
      errors.startTime = formatMessage({
        id: "addRequest.validation.scheduleStartTimeRequired",
      });
    }

    if (!endT) {
      errors.endTime = formatMessage({
        id: "addRequest.validation.scheduleEndTimeRequired",
      });
    } else if (startT) {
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
          id: "addRequest.validation.endTimeMustBeAfterStartTime",
        });
      }
    }
  }

  return errors;
}

export function hasScheduleErrors(errors: QuickCreateScheduleErrors): boolean {
  return Boolean(errors.startDate || errors.startTime || errors.endTime);
}
