const DAY_NAME_TO_INDEX: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

export function firstDayOfWeekToIndex(value: unknown): number {
  if (typeof value === "number" && value >= 0 && value <= 6) {
    return value;
  }

  return DAY_NAME_TO_INDEX[String(value).trim().toLowerCase()] ?? 0;
}
