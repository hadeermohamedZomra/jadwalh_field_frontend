import type { ChipRadioOption } from "@jadwalh-field/ui";

/** Fallback when `GET /system/member/enums` is not loaded yet. */
export const PAYMENT_SCHEDULE_MODE_FALLBACK = {
  DepositOnly: 1,
  PaymentSchedule: 2,
} as const;

export const VALUE_TYPE_FALLBACK = {
  Percentage: 1,
  Fixed: 2,
} as const;

export type PaymentScheduleModeValues = {
  depositOnly: number;
  paymentSchedule: number;
};

export type ValueTypeValues = {
  percentage: number;
  fixed: number;
};

type EnumRow = { label: string; value: string };

function parseEnumNumericValue(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) return Math.trunc(raw);
  if (typeof raw === "string" && raw.trim() !== "") {
    const n = Number.parseInt(raw, 10);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function readEnumObjectValue(
  obj: Record<string, unknown>,
  ...labelCandidates: string[]
): number | null {
  for (const label of labelCandidates) {
    if (Object.hasOwn(obj, label)) {
      const parsed = parseEnumNumericValue(obj[label]);
      if (parsed != null) return parsed;
    }
  }
  return null;
}

function resolveFromReduxArray(
  rows: EnumRow[] | undefined,
  labelCandidates: string[],
  fallback: number,
): number {
  if (!rows?.length) return fallback;
  for (const label of labelCandidates) {
    const match = rows.find(
      (row) => row.label.toLowerCase() === label.toLowerCase(),
    );
    if (match) {
      const parsed = parseEnumNumericValue(match.value);
      if (parsed != null) return parsed;
    }
  }
  const first = parseEnumNumericValue(rows[0]?.value);
  return first ?? fallback;
}

function resolveFromObjectEnum(
  raw: Record<string, number | string>,
  labelCandidates: string[],
  fallback: number,
): number {
  const fromLabels = readEnumObjectValue(raw, ...labelCandidates);
  if (fromLabels != null) return fromLabels;
  const values = Object.values(raw)
    .map((v) => parseEnumNumericValue(v))
    .filter((v): v is number => v != null);
  if (values.length === 2) {
    return Math.min(...values) === fallback ? fallback : Math.max(...values);
  }
  return fallback;
}

function readRawEnum(
  enums: Record<string, unknown> | undefined | null,
  key: string,
): unknown {
  if (!enums) return undefined;
  return enums[key];
}

export function resolvePaymentScheduleModeValues(
  enums: Record<string, unknown> | undefined | null,
): PaymentScheduleModeValues {
  const raw = readRawEnum(enums, "payment_schedule_mode");
  if (Array.isArray(raw)) {
    const depositOnly = resolveFromReduxArray(
      raw as EnumRow[],
      ["Deposit Only", "Deposit only"],
      PAYMENT_SCHEDULE_MODE_FALLBACK.DepositOnly,
    );
    const paymentSchedule = resolveFromReduxArray(
      raw as EnumRow[],
      ["Payment Schedule", "Payment schedule"],
      PAYMENT_SCHEDULE_MODE_FALLBACK.PaymentSchedule,
    );
    return { depositOnly, paymentSchedule };
  }
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const depositOnly =
      resolveFromObjectEnum(
        raw as Record<string, number | string>,
        ["Deposit Only", "Deposit only"],
        PAYMENT_SCHEDULE_MODE_FALLBACK.DepositOnly,
      );
    const paymentSchedule =
      resolveFromObjectEnum(
        raw as Record<string, number | string>,
        ["Payment Schedule", "Payment schedule"],
        PAYMENT_SCHEDULE_MODE_FALLBACK.PaymentSchedule,
      );
    return { depositOnly, paymentSchedule };
  }
  return {
    depositOnly: PAYMENT_SCHEDULE_MODE_FALLBACK.DepositOnly,
    paymentSchedule: PAYMENT_SCHEDULE_MODE_FALLBACK.PaymentSchedule,
  };
}

export function resolveValueTypeValues(
  enums: Record<string, unknown> | undefined | null,
): ValueTypeValues {
  const raw = readRawEnum(enums, "value_type");
  if (Array.isArray(raw)) {
    return {
      percentage: resolveFromReduxArray(
        raw as EnumRow[],
        ["Percentage"],
        VALUE_TYPE_FALLBACK.Percentage,
      ),
      fixed: resolveFromReduxArray(
        raw as EnumRow[],
        ["Fixed"],
        VALUE_TYPE_FALLBACK.Fixed,
      ),
    };
  }
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return {
      percentage: resolveFromObjectEnum(
        raw as Record<string, number | string>,
        ["Percentage"],
        VALUE_TYPE_FALLBACK.Percentage,
      ),
      fixed: resolveFromObjectEnum(
        raw as Record<string, number | string>,
        ["Fixed"],
        VALUE_TYPE_FALLBACK.Fixed,
      ),
    };
  }
  return {
    percentage: VALUE_TYPE_FALLBACK.Percentage,
    fixed: VALUE_TYPE_FALLBACK.Fixed,
  };
}

export function isDepositOnlyMode(
  mode: number | null | undefined,
  enums: Record<string, unknown> | undefined | null,
): boolean {
  if (mode == null) return false;
  return mode === resolvePaymentScheduleModeValues(enums).depositOnly;
}

export function isPaymentScheduleMode(
  mode: number | null | undefined,
  enums: Record<string, unknown> | undefined | null,
): boolean {
  if (mode == null) return false;
  return mode === resolvePaymentScheduleModeValues(enums).paymentSchedule;
}

export function isPercentageValueType(
  valueType: number | null | undefined,
  enums: Record<string, unknown> | undefined | null,
): boolean {
  if (valueType == null) return false;
  return valueType === resolveValueTypeValues(enums).percentage;
}

export function isFixedValueType(
  valueType: number | null | undefined,
  enums: Record<string, unknown> | undefined | null,
): boolean {
  if (valueType == null) return false;
  return valueType === resolveValueTypeValues(enums).fixed;
}

export interface ModeRadioOption {
  value: string;
  titleId: string;
  subtitleId: string;
}

export function buildModeRadioOptions(
  enums: Record<string, unknown> | undefined | null,
): ModeRadioOption[] {
  const modes = resolvePaymentScheduleModeValues(enums);
  return [
    {
      value: String(modes.depositOnly),
      titleId: "quotes.form.depositSchedule.depositOnly",
      subtitleId: "quotes.form.depositSchedule.depositOnlySubtitle",
    },
    {
      value: String(modes.paymentSchedule),
      titleId: "quotes.form.depositSchedule.paymentSchedule",
      subtitleId: "quotes.form.depositSchedule.paymentScheduleSubtitle",
    },
  ];
}

export function buildValueTypePillOptions(
  enums: Record<string, unknown> | undefined | null,
  currencyLabel: string,
): ChipRadioOption[] {
  const valueTypes = resolveValueTypeValues(enums);
  return [
    { value: String(valueTypes.percentage), label: "%" },
    { value: String(valueTypes.fixed), label: currencyLabel },
  ];
}

export function defaultValueType(
  enums: Record<string, unknown> | undefined | null,
): number {
  return resolveValueTypeValues(enums).percentage;
}
