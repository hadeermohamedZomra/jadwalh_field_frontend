import type { ProductServiceItem } from "@/modules/requests/components/types";

/** Quote line item — extends shared product line with quote-only fields. */
export interface QuoteProductServiceItem extends ProductServiceItem {
  /** Text-only line (no catalog / pricing). */
  is_text_only?: boolean;
  /** Optional upsell line the client can accept or decline. */
  is_optional?: boolean;
  /** Default selected state for optional lines (display only; still counts toward total). */
  is_selected?: boolean;
}

export type QuoteSaveMenuAction =
  | "save"
  | "send_email"
  | "convert_to_job"
  | "mark_awaiting";
