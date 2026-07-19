import { roundMoney2 } from "@/modules/requests/components/addRequest/moneyRounding";
import {
  isDepositOnlyMode,
  isPaymentScheduleMode,
  isPercentageValueType,
} from "./deposit-payment-schedule-enums";
import type { DepositPaymentConfig } from "./types";

export function generateRowId(): string {
  return `payment-row-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createDefaultScheduleRow(value = 0): {
  id: string;
  description: string;
  value: number;
} {
  return {
    id: generateRowId(),
    description: "",
    value: roundMoney2(value),
  };
}

/** Display label when description is empty — pass a localized fallback (e.g. "Payment 1" / "دفعة 1"). */
export function resolveRowDescription(
  description: string | undefined,
  fallbackLabel: string,
): string {
  const trimmed = (description ?? "").trim();
  return trimmed || fallbackLabel;
}

/** Parse schedule amount/percentage input; empty → 0; keep at most 2 decimal places. */
export function parseScheduleNumericInput(raw: string | undefined | null): number {
  if (raw == null || raw.trim() === "") return 0;
  const normalized = raw.replace(",", ".").trim();
  const next = Number.parseFloat(normalized);
  if (!Number.isFinite(next)) return 0;
  return roundMoney2(Math.max(0, next));
}

/**
 * Format a schedule number for controlled inputs.
 * Always shows 2 decimals so users can enter values like 0.01 / 10.25.
 */
export function formatScheduleNumericDisplay(value: number): string {
  if (!Number.isFinite(value)) return "0.00";
  return roundMoney2(value).toFixed(2);
}

export function computeRowMonetaryTotal(
  value: number,
  valueType: number,
  jobTotal: number,
  enums: Record<string, unknown> | undefined | null,
): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (isPercentageValueType(valueType, enums)) {
    return roundMoney2((jobTotal * value) / 100);
  }
  return roundMoney2(value);
}

export function computePercentageFromMonetaryAmount(
  amount: number,
  jobTotal: number,
): number {
  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !Number.isFinite(jobTotal) ||
    jobTotal <= 0
  ) {
    return 0;
  }
  return roundMoney2((amount / jobTotal) * 100);
}

export function computeRequiredDepositAmount(
  config: DepositPaymentConfig,
  jobTotal: number,
  enums: Record<string, unknown> | undefined | null,
): number {
  if (isDepositOnlyMode(config.mode, enums)) {
    if (isPercentageValueType(config.valueType, enums)) {
      return computeRowMonetaryTotal(
        config.value,
        config.valueType,
        jobTotal,
        enums,
      );
    }
    return roundMoney2(config.value);
  }

  if (
    isPaymentScheduleMode(config.mode, enums) &&
    config.isDepositRequired
  ) {
    return computeRowMonetaryTotal(
      config.value,
      config.valueType,
      jobTotal,
      enums,
    );
  }

  return 0;
}

export function getScheduleRowValues(
  config: DepositPaymentConfig,
): number[] {
  return [config.value, ...config.rows.map((row) => row.value)];
}

export interface ScheduleAllocationResult {
  allocated: number;
  remaining: number;
  excess: number;
  isBalanced: boolean;
  isPercentage: boolean;
}

export function computeScheduleAllocation(
  config: DepositPaymentConfig,
  jobTotal: number,
  enums: Record<string, unknown> | undefined | null,
): ScheduleAllocationResult {
  const isPercentage = isPercentageValueType(config.valueType, enums);
  const values = getScheduleRowValues(config);
  const allocated = values.reduce(
    (sum, value) => sum + (Number.isFinite(value) ? value : 0),
    0,
  );

  if (isPercentage) {
    const target = 100;
    const diff = roundMoney2(allocated - target);
    return {
      allocated: roundMoney2(allocated),
      remaining: diff < 0 ? roundMoney2(Math.abs(diff)) : 0,
      excess: diff > 0 ? diff : 0,
      isBalanced: diff === 0,
      isPercentage: true,
    };
  }

  const target = roundMoney2(jobTotal);
  const monetaryAllocated = roundMoney2(
    values.reduce(
      (sum, value) =>
        sum + computeRowMonetaryTotal(value, config.valueType, jobTotal, enums),
      0,
    ),
  );
  const diff = roundMoney2(monetaryAllocated - target);

  return {
    allocated: monetaryAllocated,
    remaining: diff < 0 ? roundMoney2(Math.abs(diff)) : 0,
    excess: diff > 0 ? diff : 0,
    isBalanced: diff === 0,
    isPercentage: false,
  };
}

export function getAllScheduleRowsForDisplay(
  config: DepositPaymentConfig,
): Array<{ description?: string; value: number; isFirst: boolean }> {
  return [
    {
      description: config.description,
      value: config.value,
      isFirst: true,
    },
    ...config.rows.map((row) => ({
      description: row.description,
      value: row.value,
      isFirst: false,
    })),
  ];
}
