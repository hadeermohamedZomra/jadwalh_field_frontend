import { roundMoney2 } from "@/modules/requests/components/addRequest/moneyRounding";
import {
  formatScheduleNumericDisplay,
  parseScheduleNumericInput,
} from "@/modules/quotes/deposit-payment-schedule/calculations";
import type { ReceiptVoucherAllocationRow } from "./types";

export { formatScheduleNumericDisplay, parseScheduleNumericInput, roundMoney2 };

export const VOUCHER_AMOUNT_MIN_EXCLUSIVE = 1;
export const VOUCHER_AMOUNT_MAX_EXCLUSIVE = 1_000_000;
export const VOUCHER_NUMBER_MAX = 50;
export const DESCRIPTION_MAX = 500;

export function generateAllocationRowId(): string {
  return `rv-row-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function sumDistributed(
  rows: ReceiptVoucherAllocationRow[],
  excludeRowId?: string,
): number {
  return roundMoney2(
    rows.reduce((sum, row) => {
      if (excludeRowId && row.rowId === excludeRowId) return sum;
      return sum + (Number.isFinite(row.distributedAmount) ? row.distributedAmount : 0);
    }, 0),
  );
}

/** Max allowed for a row: min(invoice balance, voucher − sum of other rows). */
export function maxDistributedForRow(
  voucherAmount: number,
  invoiceBalance: number,
  rows: ReceiptVoucherAllocationRow[],
  rowId: string,
): number {
  const otherSum = sumDistributed(rows, rowId);
  const remainingFromVoucher = roundMoney2(
    Math.max(0, voucherAmount - otherSum),
  );
  return roundMoney2(
    Math.min(
      Math.max(0, invoiceBalance),
      remainingFromVoucher,
    ),
  );
}

export function remainingUndistributed(
  voucherAmount: number,
  rows: ReceiptVoucherAllocationRow[],
): number {
  return roundMoney2(voucherAmount - sumDistributed(rows));
}

export function invoiceRemainingBalance(
  invoiceBalance: number,
  distributedAmount: number,
): number {
  return roundMoney2(Math.max(0, invoiceBalance - distributedAmount));
}

export function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatMoneyLabel(value: number): string {
  if (!Number.isFinite(value)) return "0.00";
  return roundMoney2(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Returns error key id suffix or null if valid. */
export function validateVoucherAmountValue(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "amountRequired";
  const n = parseScheduleNumericInput(trimmed);
  if (!Number.isFinite(n)) return "amountInvalid";
  const decimals = trimmed.replace(",", ".").split(".")[1];
  if (decimals && decimals.length > 2) return "amountDecimals";
  if (!(n > VOUCHER_AMOUNT_MIN_EXCLUSIVE)) return "amountMin";
  if (!(n < VOUCHER_AMOUNT_MAX_EXCLUSIVE)) return "amountMax";
  return null;
}
