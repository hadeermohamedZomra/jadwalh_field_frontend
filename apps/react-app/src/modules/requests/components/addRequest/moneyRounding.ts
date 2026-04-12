/** Round a money amount to 2 decimal places (half-up via `Math.round`). */
export function roundMoney2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Product line total: qty × unit price, rounded to 2 decimals. */
export function productLineTotal(qty: number, unitPrice: number): number {
  return roundMoney2(qty * unitPrice);
}
