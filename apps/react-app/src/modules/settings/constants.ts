import type { MemberSchedule } from "./types";

export const DAY_KEYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

export type DayKey = (typeof DAY_KEYS)[number];

/** Build a value→label map from day_enums for localized day names */
export function getDayLabels(
  dayEnums: Array<{ label: string; value: string }>,
): Record<DayKey, string> {
  const map = {} as Record<DayKey, string>;
  for (const { label, value } of dayEnums) {
    if (DAY_KEYS.includes(value as DayKey)) {
      map[value as DayKey] = label;
    }
  }
  return map;
}

export const DEFAULT_MEMBER_SCHEDULE: MemberSchedule = {
  sunday: { is_open: 1, start: "09:00", end: "17:00" },
  monday: { is_open: 1, start: "09:00", end: "17:00" },
  tuesday: { is_open: 1, start: "09:00", end: "17:00" },
  wednesday: { is_open: 1, start: "09:00", end: "17:00" },
  thursday: { is_open: 1, start: "09:00", end: "17:00" },
  friday: { is_open: 0, start: null, end: null },
  saturday: { is_open: 0, start: null, end: null },
};
