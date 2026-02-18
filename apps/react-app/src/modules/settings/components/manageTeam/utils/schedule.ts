import type { MemberSchedule, DaySchedule } from "../../../types";
import type { ApiScheduleResponse, ApiScheduleWrite } from "@/services/types";
import { getDayKey } from "@/utils/enum-helpers";

export const DEFAULT_DAY_CLOSED: DaySchedule = {
    is_open: 0,
    start: null,
    end: null,
};

const stripSeconds = (t: string | null): string | null =>
    t ? t.slice(0, 5) : null;

export function apiScheduleToLocal(api: ApiScheduleResponse): MemberSchedule {
    const base: MemberSchedule = {
        sunday: { ...DEFAULT_DAY_CLOSED },
        monday: { ...DEFAULT_DAY_CLOSED },
        tuesday: { ...DEFAULT_DAY_CLOSED },
        wednesday: { ...DEFAULT_DAY_CLOSED },
        thursday: { ...DEFAULT_DAY_CLOSED },
        friday: { ...DEFAULT_DAY_CLOSED },
        saturday: { ...DEFAULT_DAY_CLOSED },
    };
    for (const entry of api) {
        const key = getDayKey(entry.day);
        if (key) {
            base[key] = {
                is_open: entry.is_open ? 1 : 0,
                start: stripSeconds(entry.start),
                end: stripSeconds(entry.end),
            };
        }
    }
    return base;
}

export function isValidApiSchedule(
    data: unknown,
): data is ApiScheduleResponse {
    return Array.isArray(data) && data.length > 0 && "day" in data[0];
}

export function localScheduleToApi(local: MemberSchedule): ApiScheduleWrite {
    const convert = (day: DaySchedule) => ({
        is_open: day.is_open === 1,
        start: day.start,
        end: day.end,
    });
    return {
        sunday: convert(local.sunday),
        monday: convert(local.monday),
        tuesday: convert(local.tuesday),
        wednesday: convert(local.wednesday),
        thursday: convert(local.thursday),
        friday: convert(local.friday),
        saturday: convert(local.saturday),
    };
}
