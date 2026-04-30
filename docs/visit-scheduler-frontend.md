# Visit Scheduler Frontend

This document defines a frontend scheduling spec and reference implementation that mirrors backend scheduling behavior (as defined in `VisitScheduler.php`) so the React app can preview:

- `totalVisits`
- `dates[]` (ordered visit dates)
- `firstDate` and computed `endDate`

before submission, without an API roundtrip.

---

## 1) Inputs (TypeScript shape)

The input mirrors the `visit` payload from `VisitJsonDTO.php` (frontend-safe shape).

```ts
// src/lib/visit-scheduler.ts
import dayjs, { Dayjs } from "dayjs";

export interface VisitCustomScheduleWeekDaysEntry {
  week: string; // "1" | "2" | "3" | "4"
  days: string[]; // ["1".."7"]
}

export interface VisitCustomScheduleInput {
  interval?: string | number; // e.g. "1"
  unit?: string; // "1" day, "2" week, "3" month, "4" year
  month_week_type?: string; // "1" day-of-month, "2" day-of-week
  days_of_week?: Array<string | number>; // values 1..7 (Sun..Sat)
  days_of_month?: Array<string | number>; // 1..31 and/or "last"
  weeks_days?: VisitCustomScheduleWeekDaysEntry[];
}

export interface VisitInput {
  start_date: string; // yyyy-mm-dd
  end_date?: string | null; // explicit end date, if set

  // recurrence
  is_schedule_later?: boolean;
  repeat_type?: string | number;
  end_after?: string | number | null;
  end_after_unit?: string | number | null;

  custom_schedule?: VisitCustomScheduleInput | null;
}

export interface VisitSchedule {
  totalVisits: number;
  firstDate: Dayjs | null;
  endDate: Dayjs | null;
  isRecurring: boolean;
  dates: Dayjs[];
}
```

---

## 2) Enum Reference Tables

### `repeat_type`

| Value | Meaning |
|---|---|
| `1` | DoesNotRepeat |
| `2` | Daily |
| `3` | Weekly_On_Day |
| `4` | Every_2_Weeks_On_Day |
| `5` | Monthly_On_Date |
| `6` | AS_NEEDED |
| `7` | Custom |

### `end_after_unit`

| Value | Meaning |
|---|---|
| `1` | day |
| `2` | week |
| `3` | month |
| `4` | year |

### `custom_schedule.unit`

| Value | Meaning |
|---|---|
| `1` | daily |
| `2` | weekly |
| `3` | monthly |
| `4` | yearly |

### `custom_schedule.month_week_type`

| Value | Meaning |
|---|---|
| `1` | day-of-month mode |
| `2` | day-of-week mode |

### `days_of_week` to dayjs `day()`

Backend uses `1=Sunday ... 7=Saturday` while dayjs uses `0=Sunday ... 6=Saturday`.

```ts
const dayEnumToDayjs = (x: number) => x - 1;
```

| API value | Day | dayjs `day()` |
|---|---|---|
| `1` | Sunday | `0` |
| `2` | Monday | `1` |
| `3` | Tuesday | `2` |
| `4` | Wednesday | `3` |
| `5` | Thursday | `4` |
| `6` | Friday | `5` |
| `7` | Saturday | `6` |

---

## 3) Top-Level Algorithm

Two top-level functions:

- `calculateVisitSchedule(input)` — computes summary (`totalVisits`, `firstDate`, `endDate`, `isRecurring`) and the `dates` list.
- `generateVisits(input, computedEndDate)` — dispatches to non-recurring, built-in recurring, or custom-schedule generators.

Flow:

1. Parse `start_date`.
2. Resolve `endDate` with this precedence:
   - explicit `end_date` if present;
   - else derive from `end_after` + `end_after_unit`;
   - else `null`.
3. Apply non-recurring short-circuit:
   - `is_schedule_later === true` => no generated dates;
   - `repeat_type` in (`DoesNotRepeat`, `AS_NEEDED`) => exactly one visit on `start_date`.
4. For recurring:
   - built-in repeats (`Daily`, `Weekly_On_Day`, `Every_2_Weeks_On_Day`, `Monthly_On_Date`) use iterative `getNextDate`.
   - custom repeats use custom generators with `DEFAULT_MAX_OCCURRENCES = 52`.
5. Return normalized schedule object.

---

## 4) End-Date Calculation

Rules:

- `end_date` wins over `end_after`.
- If `end_after` is used, the window is inclusive:
  - `lastValidDate = start + N units - 1 day`.
- If neither `end_date` nor `end_after` is present, end date is `null`.

Reference:

```ts
function calculateEndDate(start: Dayjs, input: VisitInput): Dayjs | null {
  const explicitEnd = (input.end_date ?? "").toString().trim();
  if (explicitEnd) return dayjs(explicitEnd).startOf("day");

  const amount = Number(input.end_after ?? 0);
  const unit = String(input.end_after_unit ?? "").trim();
  if (!Number.isFinite(amount) || amount <= 0 || !unit) return null;

  const plus = Math.floor(amount);
  if (unit === "1") return start.add(plus, "day").subtract(1, "day");
  if (unit === "2") return start.add(plus, "week").subtract(1, "day");
  if (unit === "3") return start.add(plus, "month").subtract(1, "day");
  if (unit === "4") return start.add(plus, "year").subtract(1, "day");
  return null;
}
```

---

## 5) Non-Recurring Branch

Short-circuit conditions:

- `is_schedule_later === true`:
  - `dates = []`
  - `totalVisits = 0`
- `repeat_type` is `DoesNotRepeat` or `AS_NEEDED`:
  - `dates = [start_date]`
  - `totalVisits = 1`

This branch bypasses recurring logic.

---

## 6) Built-in Repeat Types

### Daily (`repeat_type = 2`)

- Add 1 day each iteration.
- Include dates while `date <= endDate` (or one date when no end date).

### Weekly_On_Day (`repeat_type = 3`)

- Add 7 days each iteration.
- Anchor to weekday of `start_date`.

### Every_2_Weeks_On_Day (`repeat_type = 4`)

- Add 14 days each iteration.
- Anchor to weekday of `start_date`.

### Monthly_On_Date (`repeat_type = 5`)

- Anchor day is `start_date.date()`.
- Move month-by-month, preserving that anchor day.
- Skip month entirely if anchor day does not exist in that month.
  - Example: anchor `30` skips February.
- Do not clamp for this branch.

Reference helper:

```ts
function getNextMonthlyDate(current: Dayjs, anchorDay: number): Dayjs | null {
  const nextMonth = current.add(1, "month").startOf("month");
  const dim = nextMonth.daysInMonth();
  if (anchorDay > dim) return null; // skip missing day (no clamp)
  return nextMonth.date(anchorDay);
}
```

---

## 7) Custom Schedule

`DEFAULT_MAX_OCCURRENCES = 52` applies to all custom generators.

### Shared custom rules

- Parse and validate `interval >= 1`.
- Normalize all dates to `startOf("day")`.
- If no explicit end:
  - daily/weekly/monthly custom default end = `firstDate + 1 year`
  - yearly custom default end = `firstDate + 10 years`

### Custom daily (`unit = 1`)

- Generate `start + k*interval days`.

### Custom weekly (`unit = 2`)

- Iterate week-by-week from `startOfWeek(SUNDAY)`.
- For each selected day in `days_of_week`, place candidate as `weekStart + mappedDay`.
- Keep only candidates `>= start_date`.
- Advance by `interval` weeks.

### Custom monthly (`unit = 3`)

#### Day-of-month mode (`month_week_type = 1`)

- `days_of_month` may contain numeric strings and `"last"`.
- Numeric day **clamps** to the month length:
  - `day = min(day, daysInMonth)`.
- `"last"` resolves to `daysInMonth`.

#### Day-of-week mode (`month_week_type = 2`)

- Each entry describes week ordinal + weekday(s), e.g. week `2` + Thursday.
- Use `getNthDayOfWeekInMonth(year, month, weekday, n)`.
- If nth occurrence overflows into the next month, skip it.

Reference helper:

```ts
function getNthDayOfWeekInMonth(
  year: number,
  month: number, // 0..11
  dayOfWeek: number, // 0..6 (Sun..Sat)
  nth: number,
): Dayjs | null {
  const first = dayjs().year(year).month(month).date(1).startOf("day");
  const offset = (dayOfWeek - first.day() + 7) % 7;
  const candidate = first.add(offset + (nth - 1) * 7, "day");
  if (candidate.month() !== month) return null; // overflow => skip
  return candidate;
}
```

### Custom yearly (`unit = 4`)

- Repeat on same month/day as `start_date` every `interval` years.
- Stop at end date (explicit or default +10y).

---

## 8) Reference TypeScript Implementation (dayjs)

```ts
// src/lib/visit-scheduler.ts
import dayjs, { Dayjs } from "dayjs";

const DEFAULT_MAX_OCCURRENCES = 52;

const RepeatType = {
  DoesNotRepeat: "1",
  Daily: "2",
  WeeklyOnDay: "3",
  Every2WeeksOnDay: "4",
  MonthlyOnDate: "5",
  AsNeeded: "6",
  Custom: "7",
} as const;

type RepeatTypeValue = (typeof RepeatType)[keyof typeof RepeatType];

const EndAfterUnit = {
  Day: "1",
  Week: "2",
  Month: "3",
  Year: "4",
} as const;

const CustomUnit = {
  Day: "1",
  Week: "2",
  Month: "3",
  Year: "4",
} as const;

const MonthWeekType = {
  DayOfMonth: "1",
  DayOfWeek: "2",
} as const;

export interface VisitCustomScheduleWeekDaysEntry {
  week: string;
  days: string[];
}

export interface VisitCustomScheduleInput {
  interval?: string | number;
  unit?: string;
  month_week_type?: string;
  days_of_week?: Array<string | number>;
  days_of_month?: Array<string | number>;
  weeks_days?: VisitCustomScheduleWeekDaysEntry[];
}

export interface VisitInput {
  start_date: string;
  end_date?: string | null;
  is_schedule_later?: boolean;
  repeat_type?: string | number;
  end_after?: string | number | null;
  end_after_unit?: string | number | null;
  custom_schedule?: VisitCustomScheduleInput | null;
}

export interface VisitSchedule {
  totalVisits: number;
  firstDate: Dayjs | null;
  endDate: Dayjs | null;
  isRecurring: boolean;
  dates: Dayjs[];
}

const toInt = (v: unknown, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
};

const asString = (v: unknown) => String(v ?? "").trim();

const toDayjsDow = (apiDow: number) => apiDow - 1; // API 1..7 => dayjs 0..6

function calculateEndDate(start: Dayjs, input: VisitInput): Dayjs | null {
  const explicitEnd = asString(input.end_date);
  if (explicitEnd) return dayjs(explicitEnd).startOf("day");

  const amount = toInt(input.end_after, 0);
  const unit = asString(input.end_after_unit);
  if (amount <= 0 || !unit) return null;

  if (unit === EndAfterUnit.Day) return start.add(amount, "day").subtract(1, "day");
  if (unit === EndAfterUnit.Week) return start.add(amount, "week").subtract(1, "day");
  if (unit === EndAfterUnit.Month) return start.add(amount, "month").subtract(1, "day");
  if (unit === EndAfterUnit.Year) return start.add(amount, "year").subtract(1, "day");
  return null;
}

function isRecurringRepeat(repeatType: RepeatTypeValue): boolean {
  return (
    repeatType === RepeatType.Daily ||
    repeatType === RepeatType.WeeklyOnDay ||
    repeatType === RepeatType.Every2WeeksOnDay ||
    repeatType === RepeatType.MonthlyOnDate ||
    repeatType === RepeatType.Custom
  );
}

function getNextMonthlyDate(current: Dayjs, anchorDay: number): Dayjs | null {
  const nextMonth = current.add(1, "month").startOf("month");
  const dim = nextMonth.daysInMonth();
  if (anchorDay > dim) return null; // skip missing day month
  return nextMonth.date(anchorDay);
}

function getNextDate(current: Dayjs, repeatType: RepeatTypeValue, anchorDay: number): Dayjs | null {
  if (repeatType === RepeatType.Daily) return current.add(1, "day");
  if (repeatType === RepeatType.WeeklyOnDay) return current.add(1, "week");
  if (repeatType === RepeatType.Every2WeeksOnDay) return current.add(2, "week");
  if (repeatType === RepeatType.MonthlyOnDate) return getNextMonthlyDate(current, anchorDay);
  return null;
}

function getNthDayOfWeekInMonth(
  year: number,
  month: number,
  dayOfWeek: number,
  nth: number,
): Dayjs | null {
  const first = dayjs().year(year).month(month).date(1).startOf("day");
  const offset = (dayOfWeek - first.day() + 7) % 7;
  const candidate = first.add(offset + (nth - 1) * 7, "day");
  return candidate.month() === month ? candidate : null;
}

function generateCustomDaily(start: Dayjs, end: Dayjs, interval: number): Dayjs[] {
  const out: Dayjs[] = [];
  let cursor = start;
  while (
    (cursor.isBefore(end) || cursor.isSame(end, "day")) &&
    out.length < DEFAULT_MAX_OCCURRENCES
  ) {
    out.push(cursor);
    cursor = cursor.add(interval, "day");
  }
  return out;
}

function generateCustomWeekly(
  start: Dayjs,
  end: Dayjs,
  interval: number,
  daysOfWeekApi: number[],
): Dayjs[] {
  const out: Dayjs[] = [];
  const dows = [...new Set(daysOfWeekApi)].map(toDayjsDow).sort((a, b) => a - b);
  if (dows.length === 0) return out;

  let weekStart = start.startOf("week"); // Sunday
  while (
    (weekStart.isBefore(end) || weekStart.isSame(end, "day")) &&
    out.length < DEFAULT_MAX_OCCURRENCES
  ) {
    for (const dow of dows) {
      const candidate = weekStart.add(dow, "day").startOf("day");
      if (candidate.isBefore(start, "day")) continue;
      if (candidate.isAfter(end, "day")) continue;
      out.push(candidate);
      if (out.length >= DEFAULT_MAX_OCCURRENCES) break;
    }
    weekStart = weekStart.add(interval, "week");
  }

  return out.sort((a, b) => a.valueOf() - b.valueOf());
}

function generateCustomMonthlyDayOfMonth(
  start: Dayjs,
  end: Dayjs,
  interval: number,
  daysOfMonthRaw: Array<string | number>,
): Dayjs[] {
  const out: Dayjs[] = [];
  let monthCursor = start.startOf("month");

  while (
    (monthCursor.isBefore(end) || monthCursor.isSame(end, "day")) &&
    out.length < DEFAULT_MAX_OCCURRENCES
  ) {
    const dim = monthCursor.daysInMonth();
    const monthDates: Dayjs[] = [];

    for (const raw of daysOfMonthRaw) {
      const s = asString(raw);
      if (!s) continue;

      if (s.toLowerCase() === "last") {
        monthDates.push(monthCursor.date(dim));
        continue;
      }

      const dayNum = toInt(s, NaN);
      if (!Number.isFinite(dayNum) || dayNum <= 0) continue;
      const clamped = Math.min(dayNum, dim);
      monthDates.push(monthCursor.date(clamped));
    }

    monthDates
      .sort((a, b) => a.valueOf() - b.valueOf())
      .forEach((d) => {
        if (d.isBefore(start, "day")) return;
        if (d.isAfter(end, "day")) return;
        if (out.length >= DEFAULT_MAX_OCCURRENCES) return;
        out.push(d.startOf("day"));
      });

    monthCursor = monthCursor.add(interval, "month");
  }

  return out;
}

function generateCustomMonthlyDayOfWeek(
  start: Dayjs,
  end: Dayjs,
  interval: number,
  weeksDays: VisitCustomScheduleWeekDaysEntry[],
): Dayjs[] {
  const out: Dayjs[] = [];
  let monthCursor = start.startOf("month");

  while (
    (monthCursor.isBefore(end) || monthCursor.isSame(end, "day")) &&
    out.length < DEFAULT_MAX_OCCURRENCES
  ) {
    for (const row of weeksDays ?? []) {
      const nth = toInt(row.week, 0);
      if (nth <= 0) continue;

      for (const dayRaw of row.days ?? []) {
        const apiDow = toInt(dayRaw, 0);
        if (apiDow < 1 || apiDow > 7) continue;
        const dow = toDayjsDow(apiDow);

        const candidate = getNthDayOfWeekInMonth(
          monthCursor.year(),
          monthCursor.month(),
          dow,
          nth,
        );
        if (!candidate) continue; // nth overflow => skip
        if (candidate.isBefore(start, "day")) continue;
        if (candidate.isAfter(end, "day")) continue;

        out.push(candidate.startOf("day"));
        if (out.length >= DEFAULT_MAX_OCCURRENCES) break;
      }
      if (out.length >= DEFAULT_MAX_OCCURRENCES) break;
    }

    monthCursor = monthCursor.add(interval, "month");
  }

  return out.sort((a, b) => a.valueOf() - b.valueOf());
}

function generateCustomYearly(start: Dayjs, end: Dayjs, interval: number): Dayjs[] {
  const out: Dayjs[] = [];
  let yearCursor = start;
  while (
    (yearCursor.isBefore(end) || yearCursor.isSame(end, "day")) &&
    out.length < DEFAULT_MAX_OCCURRENCES
  ) {
    out.push(yearCursor.startOf("day"));
    yearCursor = yearCursor.add(interval, "year");
  }
  return out;
}

function generateCustomVisits(start: Dayjs, input: VisitInput, resolvedEnd: Dayjs | null): Dayjs[] {
  const custom = input.custom_schedule ?? {};
  const interval = Math.max(1, toInt(custom.interval, 1));
  const unit = asString(custom.unit);
  const monthWeekType = asString(custom.month_week_type);

  const fallbackEnd =
    unit === CustomUnit.Year ? start.add(10, "year") : start.add(1, "year");
  const end = (resolvedEnd ?? fallbackEnd).startOf("day");

  if (unit === CustomUnit.Day) {
    return generateCustomDaily(start, end, interval);
  }
  if (unit === CustomUnit.Week) {
    const days = (custom.days_of_week ?? []).map((x) => toInt(x, 0)).filter((x) => x >= 1 && x <= 7);
    return generateCustomWeekly(start, end, interval, days);
  }
  if (unit === CustomUnit.Month) {
    if (monthWeekType === MonthWeekType.DayOfWeek) {
      return generateCustomMonthlyDayOfWeek(start, end, interval, custom.weeks_days ?? []);
    }
    return generateCustomMonthlyDayOfMonth(start, end, interval, custom.days_of_month ?? []);
  }
  if (unit === CustomUnit.Year) {
    return generateCustomYearly(start, end, interval);
  }

  return [];
}

function generateBuiltInVisits(start: Dayjs, repeatType: RepeatTypeValue, end: Dayjs | null): Dayjs[] {
  const out: Dayjs[] = [start];
  if (!end) return out;

  const anchorDay = start.date();
  let cursor = start;

  while (out.length < DEFAULT_MAX_OCCURRENCES) {
    const next = getNextDate(cursor, repeatType, anchorDay);
    if (!next) {
      // Monthly missing-day skip rule:
      // continue searching further months.
      if (repeatType === RepeatType.MonthlyOnDate) {
        cursor = cursor.add(1, "month").startOf("month");
        continue;
      }
      break;
    }

    if (next.isAfter(end, "day")) break;
    out.push(next.startOf("day"));
    cursor = next.startOf("day");
  }

  return out;
}

function generateVisits(input: VisitInput, start: Dayjs, end: Dayjs | null): Dayjs[] {
  const repeatType = asString(input.repeat_type || RepeatType.DoesNotRepeat) as RepeatTypeValue;

  if (input.is_schedule_later) return [];
  if (repeatType === RepeatType.DoesNotRepeat || repeatType === RepeatType.AsNeeded) {
    return [start];
  }
  if (repeatType === RepeatType.Custom) {
    return generateCustomVisits(start, input, end);
  }
  return generateBuiltInVisits(start, repeatType, end);
}

export function calculateVisitSchedule(input: VisitInput): VisitSchedule {
  const start = dayjs(input.start_date).startOf("day");
  const repeatType = asString(input.repeat_type || RepeatType.DoesNotRepeat) as RepeatTypeValue;
  const endDate = calculateEndDate(start, input);
  const dates = generateVisits(input, start, endDate);

  return {
    totalVisits: dates.length,
    firstDate: dates[0] ?? null,
    endDate,
    isRecurring: !input.is_schedule_later && isRecurringRepeat(repeatType),
    dates,
  };
}
```

---

## 9) Worked Examples

### A) Monthly_On_Date (anchor day skip)

- Input:
  - `repeat_type = Monthly_On_Date (5)`
  - `start_date = 2026-04-30`
  - `end_after = 1`, `end_after_unit = year`
- End window:
  - `start + 1 year - 1 day = 2027-04-29`
- Generated dates (day-30 anchor, skip missing month February):
  - 2026-04-30
  - 2026-05-30
  - 2026-06-30
  - 2026-07-30
  - 2026-08-30
  - 2026-09-30
  - 2026-10-30
  - 2026-11-30
  - 2026-12-30
  - 2027-01-30
  - 2027-03-30
- Result:
  - `totalVisits = 11`
  - last visit: `2027-03-30`

### B) Custom weekly (Mon/Wed/Fri)

- Input:
  - `custom_schedule.unit = weekly (2)`
  - `interval = 1`
  - `start_date = 2026-04-30`
  - `days_of_week = [2,4,6]` (Mon/Wed/Fri)
  - `end_after = 10`, `end_after_unit = day`
- Result:
  - `totalVisits = 5`
  - dates are generated via `startOfWeek(SUNDAY) + selected days` with interval stepping.

### C) Custom monthly day-of-week

- Input style:
  - `custom_schedule.unit = month (3)`
  - `month_week_type = day-of-week (2)`
  - entries include:
    - `1st Monday`
    - `2nd Thursday`
- Rule:
  - only Nth weekday inside that same month is valid;
  - overflow into next month is skipped.

### D) AS_NEEDED

- Input:
  - `repeat_type = AS_NEEDED (6)`
  - `start_date = yyyy-mm-dd`
- Result:
  - exactly one visit on `start_date`
  - no recurring generation branch.

---

## Out of Scope (Backend-only)

Frontend schedule preview should **not** replicate:

- server-side timezone/timestamp resolution (`ResolveVisitTimesAction`),
- backend visit `status` derivation or lifecycle transitions.

Frontend responsibility here is date-list and count preview only; API remains source of truth for timestamp hydration and status fields.

