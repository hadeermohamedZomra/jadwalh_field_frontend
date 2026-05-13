/** Payment term row as returned by work settings + payment-terms API. */
export interface WorkApiPaymentTerm {
  id: number;
  name: string;
  number_of_days: number;
  /** 1 = system / locked in UI */
  is_system: number;
}

export function sortWorkPaymentTermsByDays(
  rows: WorkApiPaymentTerm[],
): WorkApiPaymentTerm[] {
  return [...rows].sort((a, b) => {
    if (a.number_of_days !== b.number_of_days) {
      return a.number_of_days - b.number_of_days;
    }
    return a.id - b.id;
  });
}
