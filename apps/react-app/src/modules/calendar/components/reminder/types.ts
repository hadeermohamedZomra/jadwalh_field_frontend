import type { CalendarReminder } from "../../types";

export interface InvoiceReminderPopoverState {
  isOpen: boolean;
  reminder: CalendarReminder | null;
  anchorLeft: number;
  anchorTop: number;
}

export const CLOSED_INVOICE_REMINDER_POPOVER: InvoiceReminderPopoverState = {
  isOpen: false,
  reminder: null,
  anchorLeft: 0,
  anchorTop: 0,
};
