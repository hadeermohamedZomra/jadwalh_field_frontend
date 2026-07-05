import type { ProductServiceItem } from "@/modules/requests/components/types";

/** Quote line item — extends shared product line with quote-only fields. */
export interface QuoteProductServiceItem extends ProductServiceItem {
  /** Text-only line (no catalog / pricing). */
  is_text_only?: boolean;
  /** Optional upsell line the client can accept or decline. */
  is_optional?: boolean;
  /**
   * Whether the line is selected. Defaults to true; non-optional lines are always selected.
   * Marking a line optional resets it to false until the client selects it.
   */
  is_selected?: boolean;
}

export type QuoteSaveMenuAction =
  | "save"
  | "send_email"
  | "convert_to_job"
  | "mark_awaiting";
