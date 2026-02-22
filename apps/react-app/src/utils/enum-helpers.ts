import { store } from "@/store/store";

const ENGLISH_DAYS = [
    "sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday",
] as const;

type DayKey = (typeof ENGLISH_DAYS)[number];

/**
 * Resolves a day name (English or localized) to its English key
 * using the `day_enums` from the Redux store.
 */
export function getDayKey(day: string): DayKey | undefined {
    const lower = day.toLowerCase();
    if (ENGLISH_DAYS.includes(lower as DayKey)) {
        return lower as DayKey;
    }
    // day_enums is an array of { label, value } where label is the localized
    // name and value is the English key (e.g. { label: "الأحد", value: "sunday" })
    const dayEnums: Array<{ label: string; value: string }> | undefined =
        store.getState().enumsData.enums?.day_enums;
    if (dayEnums) {
        const match = dayEnums.find((e) => e.label === day);
        if (match && ENGLISH_DAYS.includes(match.value as DayKey)) {
            return match.value as DayKey;
        }
    }
    return undefined;
}
