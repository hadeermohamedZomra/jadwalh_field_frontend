export interface PaymentTermRow {
  id: string;
  name: string;
  /** `null` = special term (e.g. end of month); shown as em dash in the table */
  days: number | null;
  locked: boolean;
}

/** Numeric days ascending; `null` sorts after all numbers. Stable tie-break on `id`. */
export function sortPaymentTermsByDaysAscending(
  rows: PaymentTermRow[],
): PaymentTermRow[] {
  const sortKey = (days: number | null) =>
    days === null ? Number.POSITIVE_INFINITY : days;
  return [...rows].sort((a, b) => {
    const da = sortKey(a.days);
    const db = sortKey(b.days);
    if (da !== db) return da - db;
    return a.id.localeCompare(b.id);
  });
}

export const DEFAULT_PAYMENT_TERMS: PaymentTermRow[] =
  sortPaymentTermsByDaysAscending([
    { id: "pt-due", name: "Due upon receipt", days: 0, locked: true },
    { id: "pt-net-7", name: "Net 7", days: 7, locked: false },
    { id: "pt-net-15", name: "Net 15", days: 15, locked: false },
    { id: "pt-net-30", name: "Net 30", days: 30, locked: false },
    { id: "pt-net-45", name: "Net 45", days: 45, locked: false },
    { id: "pt-net-60", name: "Net 60", days: 60, locked: false },
    { id: "pt-eom", name: "End of the month", days: null, locked: true },
    { id: "pt-eonm", name: "End of next month", days: null, locked: true },
  ]);

export function newPaymentTermId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `pt-${Date.now()}`;
}
