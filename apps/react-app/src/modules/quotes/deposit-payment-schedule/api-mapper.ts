import { generateRowId } from "./calculations";
import {
  isPaymentScheduleMode,
  resolvePaymentScheduleModeValues,
  resolveValueTypeValues,
} from "./deposit-payment-schedule-enums";
import type {
  DepositPaymentConfig,
  DepositPaymentScheduleApiPayload,
} from "./types";

function asRecord(v: unknown): Record<string, unknown> | null {
  if (v != null && typeof v === "object" && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return null;
}

function parseNumeric(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function isTruthyFlag(v: unknown): boolean {
  return v === true || v === 1 || v === "1";
}

function readPaymentScheduleRows(
  raw: Record<string, unknown>,
): Array<{ description?: string; value: number }> {
  const direct = raw.payment_schedule_rows;
  if (Array.isArray(direct)) {
    return direct
      .map((row) => {
        const record = asRecord(row);
        if (!record) return null;
        const value = parseNumeric(record.value);
        if (value == null) return null;
        const description = String(record.description ?? "").trim();
        return {
          value,
          ...(description ? { description } : {}),
        };
      })
      .filter((row): row is { description?: string; value: number } => row != null);
  }

  const rows: Array<{ description?: string; value: number }> = [];
  let index = 0;
  while (true) {
    const descKey = `payment_schedule_rows[${index}][description]`;
    const valueKey = `payment_schedule_rows[${index}][value]`;
    const hasDesc = Object.hasOwn(raw, descKey);
    const hasValue = Object.hasOwn(raw, valueKey);
    if (!hasDesc && !hasValue) break;
    const value = parseNumeric(raw[valueKey]);
    if (value == null) break;
    const description = String(raw[descKey] ?? "").trim();
    rows.push({
      value,
      ...(description ? { description } : {}),
    });
    index += 1;
  }
  return rows;
}

/** GET quote show returns deposit fields nested under `payment_schedule`. */
export function resolvePaymentScheduleSource(
  raw: Record<string, unknown>,
): Record<string, unknown> {
  const nested = asRecord(raw.payment_schedule);
  if (nested) return nested;
  return raw;
}

export function configToApiPayload(
  config: DepositPaymentConfig,
): DepositPaymentScheduleApiPayload {
  const payload: DepositPaymentScheduleApiPayload = {
    payment_schedule_mode: config.mode,
    payment_schedule_value_type: config.valueType,
    payment_schedule_value: config.value,
  };

  if (isPaymentScheduleMode(config.mode, null)) {
    const description = (config.description ?? "").trim();
    if (description) {
      payload.payment_schedule_description = description;
    }
    payload.is_deposit_required = config.isDepositRequired ? 1 : 0;
    // Always send rows (including []) so edit can clear previously saved schedule rows.
    payload.payment_schedule_rows = config.rows.map((row) => ({
      value: row.value,
      ...((row.description ?? "").trim()
        ? { description: row.description!.trim() }
        : {}),
    }));
  }

  return payload;
}

export function readDepositConfigFromQuoteShow(
  raw: Record<string, unknown>,
  enums: Record<string, unknown> | undefined | null,
): DepositPaymentConfig | null {
  const source = resolvePaymentScheduleSource(raw);
  const mode = parseNumeric(source.payment_schedule_mode);
  if (mode == null) return null;

  const modeValues = resolvePaymentScheduleModeValues(enums);
  const valueTypeValues = resolveValueTypeValues(enums);
  const isKnownMode =
    mode === modeValues.depositOnly || mode === modeValues.paymentSchedule;
  if (!isKnownMode) return null;

  const valueType = parseNumeric(source.payment_schedule_value_type);
  if (
    valueType == null ||
    (valueType !== valueTypeValues.percentage &&
      valueType !== valueTypeValues.fixed)
  ) {
    return null;
  }

  const value = parseNumeric(source.payment_schedule_value);
  if (value == null) return null;

  const description = String(
    source.payment_schedule_description ?? "",
  ).trim();
  const isDepositRequired = isTruthyFlag(source.is_deposit_required);
  const rowRecords = readPaymentScheduleRows(source);

  return {
    mode,
    valueType,
    value,
    ...(description ? { description } : {}),
    isDepositRequired,
    rows: rowRecords.map((row) => ({
      id: generateRowId(),
      value: row.value,
      ...(row.description ? { description: row.description } : {}),
    })),
  };
}

export function hasDepositPaymentConfig(
  raw: Record<string, unknown>,
): boolean {
  const source = resolvePaymentScheduleSource(raw);
  return parseNumeric(source.payment_schedule_mode) != null;
}

export const DEPOSIT_PAYMENT_SCHEDULE_CLEAR_KEYS = [
  "payment_schedule_mode",
  "payment_schedule_value_type",
  "payment_schedule_value",
  "payment_schedule_description",
  "is_deposit_required",
] as const;
