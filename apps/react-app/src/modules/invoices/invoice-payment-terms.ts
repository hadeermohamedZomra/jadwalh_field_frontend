import type { WorkApiPaymentTerm } from "@/modules/settings/components/workSettings/paymentTermModel";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Local calendar date as `yyyy-MM-dd`. */
export function isoDateToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function parseIsoDate(iso: string): Date | null {
  const v = iso.trim();
  if (!/^\d{4}-\d{2}-\d{2}/.test(v)) return null;
  const [y, m, d] = v.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function addCalendarDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

function endOfCalendarMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}

function normalizeTermName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Computes invoice due date from issued/sent date and a payment term.
 * Supports built-in labels (Net 7, end of month, etc.) and `number_of_days` from API.
 */
export function computeDueDateFromPaymentTerm(
  issueDateIso: string,
  term: WorkApiPaymentTerm | undefined,
): string {
  const issue =
    parseIsoDate(issueDateIso) ?? parseIsoDate(isoDateToday()) ?? new Date();
  if (!term) return toIsoDate(issue);

  const name = normalizeTermName(term.name);

  if (
    name.includes("due upon receipt") ||
    name.includes("due on receipt") ||
    term.number_of_days === 0
  ) {
    return toIsoDate(issue);
  }

  if (name.includes("end of next month")) {
    const nextMonth = new Date(issue.getFullYear(), issue.getMonth() + 1, 1);
    return toIsoDate(endOfCalendarMonth(nextMonth));
  }

  if (name.includes("end of the month") || name.includes("end of month")) {
    return toIsoDate(endOfCalendarMonth(issue));
  }

  const netMatch = name.match(/^net\s*(\d+)$/);
  const days =
    netMatch != null
      ? Number.parseInt(netMatch[1]!, 10)
      : Number.isFinite(term.number_of_days)
        ? term.number_of_days
        : 0;

  if (days > 0) {
    return toIsoDate(addCalendarDays(issue, days));
  }

  return toIsoDate(issue);
}
