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

export function createDefaultScheduleRow(index: number): {
  id: string;
  description: string;
  value: number;
} {
  return {
    id: generateRowId(),
    description: "",
    value: 0,
  };
}

export function paymentPlaceholder(index: number): string {
  return `Payment ${index + 1}`;
}

export function resolveRowDescription(
  description: string | undefined,
  index: number,
): string {
  const trimmed = (description ?? "").trim();
  return trimmed || paymentPlaceholder(index);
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
